<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\Photo;
use App\Models\PhotoFavourite;
use App\Models\PhotoReaction;
use App\Models\PhotoReport;
use App\Services\Catalog;
use App\Services\ImageService;
use App\Services\PushService;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PhotoController extends ApiController
{
    /**
     * Album. Private photos only reach their uploader. While a reveal is locked, guests get only
     * their own photos plus the count of everyone else's, so the app can show the blurred countdown.
     */
    public function index(Request $r, Event $event)
    {
        $this->memberOnly($r, $event);
        $me = $r->user();
        $filter = $r->query('filter', 'all');
        $locked = $event->revealLocked() && ! $event->isHost($me);
        $q = $event->photos()->with(['user', 'favourites'])->latest('id')
            ->where(fn ($w) => $w->where('privacy', 'everyone')->orWhere('user_id', $me->id));
        if ($locked || $filter === 'mine') $q->where('user_id', $me->id);
        if ($filter === 'favourites') $q->whereHas('favourites', fn ($f) => $f->where('user_id', $me->id));
        $photos = $q->limit(500)->get();
        return [
            'data' => $photos->map(fn ($p) => Present::photo($p, $me))->values(),
            'reveal' => [
                'at' => $event->reveal_at?->toIso8601String(),
                'locked' => $event->revealLocked(),
                'changed_at' => $event->reveal_changed_at?->toIso8601String(),
                'hidden_count' => $locked ? $event->photos()->where('privacy', 'everyone')->where('user_id', '!=', $me->id)->count() : 0,
            ],
            'my_upload_count' => $event->photos()->where('user_id', $me->id)->count(),
            'upload_limit' => $event->isHost($me) ? null : $event->uploadLimitPerGuest(),
        ];
    }

    public function store(Request $r, Event $event, ImageService $img, PushService $push)
    {
        $this->memberOnly($r, $event);
        $this->fullAccountOnly($r, 'add photos');
        $me = $r->user();
        $r->validate([
            'file' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp,video/mp4,video/quicktime'],
            'privacy' => ['nullable', 'in:everyone,only_me'],
            'taken_at' => ['nullable', 'date'],
        ], ['file.mimetypes' => 'We take JPG, PNG, WebP, MP4 and MOV. HEIC photos are converted to JPG by the app before upload.']);
        $file = $r->file('file');
        $isVideo = str_starts_with((string) $file->getMimeType(), 'video/');
        $maxKb = config('afterparty.uploads.'.($isVideo ? 'max_video_kb' : 'max_photo_kb'));
        if ($file->getSize() > $maxKb * 1024) {
            return response()->json(['message' => ($isVideo ? 'Videos' : 'Photos').' can be up to '.round($maxKb / 1024).' MB.', 'errors' => ['file' => ['Too large']]], 422);
        }
        $limit = $event->isHost($me) ? null : $event->uploadLimitPerGuest();
        if ($limit !== null && $event->photos()->where('user_id', $me->id)->count() >= $limit) {
            return $this->paywall('uploads', 'Free events take up to '.$limit.' photos per guest.', ['limit' => $limit]);
        }
        try {
            $stored = $img->store($file, 'events/'.$event->id);
        } catch (RuntimeException $e) {
            return response()->json(['message' => 'We couldn\'t read that image. Try another one.'], 422);
        }
        $photo = $event->photos()->create($stored + [
            'user_id' => $me->id,
            'privacy' => $r->input('privacy', $me->default_privacy),
            'taken_at' => $r->input('taken_at'),
        ]);
        // One "new photos" push per uploader per 10 minutes, to the host.
        if (! $event->isHost($me)) {
            $push->send([$event->host], $event->name, $me->name.' added photos 📸', ['event_id' => $event->id, 'screen' => 'album'], 'uploads', 'upload:'.$event->id.':'.$me->id.':'.now()->format('YmdH').intdiv((int) now()->format('i'), 10));
        }
        return response()->json(Present::photo($photo->load('user'), $me), 201);
    }

    public function show(Request $r, Photo $photo)
    {
        abort_unless($photo->visibleTo($r->user()), 404, 'This photo is private or was removed.');
        $event = $photo->event;
        // Neighbours for swipe, in album order, among photos this user can see.
        $ids = $this->visibleIds($r, $event);
        $i = array_search($photo->id, $ids, true);
        return Present::photo($photo->load('user'), $r->user(), true) + [
            'prev_id' => $i !== false && $i > 0 ? $ids[$i - 1] : null,
            'next_id' => $i !== false && $i < count($ids) - 1 ? $ids[$i + 1] : null,
            'event_paid' => $event->isPaid(),
        ];
    }

    public function update(Request $r, Photo $photo)
    {
        abort_unless($photo->user_id === $r->user()->id, 403, 'Only the person who posted it can change this.');
        $photo->update($r->validate(['privacy' => ['required', 'in:everyone,only_me']]));
        return Present::photo($photo, $r->user(), true);
    }

    public function destroy(Request $r, Photo $photo, ImageService $img)
    {
        $me = $r->user();
        abort_unless($photo->user_id === $me->id || $photo->event->isHost($me), 403);
        $img->delete($photo->original_path, $photo->web_path, $photo->thumb_path);
        $photo->delete();
        return response()->noContent();
    }

    public function favourite(Request $r, Photo $photo)
    {
        abort_unless($photo->visibleTo($r->user()), 404);
        $q = PhotoFavourite::where(['photo_id' => $photo->id, 'user_id' => $r->user()->id]);
        $on = $r->has('on') ? $r->boolean('on') : ! $q->exists();
        $on ? PhotoFavourite::firstOrCreate(['photo_id' => $photo->id, 'user_id' => $r->user()->id]) : $q->delete();
        return ['favourite' => $on, 'fav_count' => $photo->favourites()->count()];
    }

    public function react(Request $r, Photo $photo)
    {
        abort_unless($photo->visibleTo($r->user()), 404);
        $r->validate(['emoji' => ['nullable', 'string', 'max:16']]);
        $key = ['photo_id' => $photo->id, 'user_id' => $r->user()->id];
        $r->emoji ? PhotoReaction::updateOrCreate($key, ['emoji' => $r->emoji]) : PhotoReaction::where($key)->delete();
        return ['reactions' => $photo->reactions()->get()->groupBy('emoji')->map->count(), 'my_reaction' => $r->emoji];
    }

    public function report(Request $r, Photo $photo)
    {
        abort_unless($photo->visibleTo($r->user()), 404);
        $r->validate(['reason' => ['required', \Illuminate\Validation\Rule::in(Catalog::get('report_reasons'))]]);
        PhotoReport::create(['photo_id' => $photo->id, 'user_id' => $r->user()->id, 'reason' => $r->reason]);
        return response()->json(['message' => 'Thanks. The host will review it.'], 201);
    }

    /** Download link. Compressed copy for everyone; the original needs a paid event. */
    public function download(Request $r, Photo $photo)
    {
        abort_unless($photo->visibleTo($r->user()), 404);
        $quality = $r->query('quality', 'web');
        if ($photo->kind === 'video') $quality = 'original';
        if ($quality === 'original' && $photo->kind === 'photo' && ! $photo->event->isPaid()) {
            return $this->paywall('originals', 'Original-quality downloads come with a Party or Wedding Pass.', ['event_id' => $photo->event_id]);
        }
        return ['url' => Present::media('photo', $photo->id, $quality === 'original' ? 'original' : 'web').'&download=1', 'quality' => $quality];
    }

    /** Host sets, moves or clears the reveal. `now` unlocks straight away. */
    public function reveal(Request $r, Event $event, PushService $push)
    {
        $this->hostOnly($r, $event);
        $r->validate(['at' => ['nullable', 'string']]);
        $at = $r->input('at');
        $had = $event->reveal_at;
        if ($at === 'now') $event->reveal_at = now()->subSecond();
        elseif ($at === null) $event->reveal_at = null;
        else {
            $r->validate(['at' => ['date', 'after:now']], ['at.after' => 'Pick a time in the future.']);
            $event->reveal_at = $at;
        }
        if ($had && $had->isFuture() && $event->reveal_at && $event->reveal_at->isFuture() && ! $had->equalTo($event->reveal_at)) {
            $event->reveal_changed_at = now(); // guests get the "host moved the reveal" banner
        }
        $event->save();
        if ($at === 'now') app(\App\Console\RevealNotifier::class)->notify($event, $push);
        return ['at' => $event->reveal_at?->toIso8601String(), 'locked' => $event->revealLocked(), 'changed_at' => $event->reveal_changed_at?->toIso8601String()];
    }

    public function recap(Request $r, Event $event)
    {
        $this->memberOnly($r, $event);
        $me = $r->user();
        $locked = $event->revealLocked() && ! $event->isHost($me);
        $public = $event->photos()->where('privacy', 'everyone');
        $top = (clone $public)->select('user_id', DB::raw('count(*) as n'))->groupBy('user_id')->orderByDesc('n')->limit(5)->with('user')->get();
        return [
            'locked' => $locked,
            'reveal_at' => $event->reveal_at?->toIso8601String(),
            'stats' => [
                'photos' => (clone $public)->where('kind', 'photo')->count(),
                'videos' => (clone $public)->where('kind', 'video')->count(),
                'contributors' => (clone $public)->distinct('user_id')->count('user_id'),
                'guests_going' => $event->guests()->where('rsvp', 'going')->count(),
                'favourites' => PhotoFavourite::whereIn('photo_id', (clone $public)->select('id'))->count(),
            ],
            'top_photographers' => $locked ? [] : $top->map(fn ($t) => ['user' => Present::user($t->user), 'count' => (int) $t->n])->values(),
            'my_photos' => $event->photos()->where('user_id', $me->id)->count(),
            'highlights' => $locked ? [] : (clone $public)->withCount('favourites')->orderByDesc('favourites_count')->latest('id')->limit(12)->get()->map(fn ($p) => Present::photo($p, $me))->values(),
            'paid' => $event->isPaid(),
        ];
    }

    private function visibleIds(Request $r, Event $event): array
    {
        $me = $r->user();
        $q = $event->photos()->latest('id')->where(fn ($w) => $w->where('privacy', 'everyone')->orWhere('user_id', $me->id));
        if ($event->revealLocked() && ! $event->isHost($me)) $q->where('user_id', $me->id);
        return $q->pluck('id')->all();
    }
}
