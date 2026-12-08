<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\Reel;
use App\Services\Catalog;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Reels are saved as a recipe (layout, track, hashtags, photos). The app plays them as an animated
 * 9:16 slideshow and shares the photos + caption. Rendering an MP4 needs ffmpeg, which shared hosting
 * doesn't have; add a render worker on a VPS later and keep this API as is.
 */
class ReelController extends ApiController
{
    public function index(Request $r, Event $event)
    {
        $this->memberOnly($r, $event);
        return ['data' => $event->reels()->where('user_id', $r->user()->id)->latest()->get()->map(fn ($x) => $this->present($x, $r))];
    }

    public function store(Request $r, Event $event)
    {
        $this->memberOnly($r, $event);
        if ($event->revealLocked() && ! $event->isHost($r->user())) {
            return response()->json(['message' => 'Reels open after the reveal.'], 409);
        }
        $d = $r->validate([
            'layout' => ['required', Rule::in(collect(Catalog::get('layouts'))->pluck('id'))],
            'track' => ['required', Rule::in(collect(Catalog::get('tracks'))->pluck('id'))],
            'hashtags' => ['nullable', 'array', 'max:12'],
            'hashtags.*' => ['string', 'max:40', 'regex:/^#?[\pL\pN_]+$/u'],
            'photo_ids' => ['required', 'array', 'min:1', 'max:60'],
            'photo_ids.*' => ['integer'],
        ], ['photo_ids.required' => 'Add at least one photo.', 'photo_ids.min' => 'Add at least one photo.']);
        $me = $r->user();
        $ids = $event->photos()->whereIn('id', $d['photo_ids'])->where(fn ($w) => $w->where('privacy', 'everyone')->orWhere('user_id', $me->id))->pluck('id')->all();
        abort_if(! $ids, 422, 'None of those photos are available.');
        $reel = $event->reels()->create([
            'user_id' => $me->id, 'layout' => $d['layout'], 'track' => $d['track'], 'photo_ids' => array_values(array_intersect($d['photo_ids'], $ids)),
            'hashtags' => collect($d['hashtags'] ?? [])->map(fn ($h) => '#'.ltrim($h, '#'))->unique()->values()->all(),
            'watermark' => ! $event->isPaid(),
        ]);
        return response()->json($this->present($reel, $r), 201);
    }

    public function destroy(Request $r, Event $event, Reel $reel)
    {
        abort_unless($reel->event_id === $event->id && $reel->user_id === $r->user()->id, 404);
        $reel->delete();
        return response()->noContent();
    }

    private function present(Reel $x, Request $r): array
    {
        $photos = $x->event->photos()->whereIn('id', $x->photo_ids)->get()->sortBy(fn ($p) => array_search($p->id, $x->photo_ids))->values();
        return [
            'id' => $x->id, 'layout' => $x->layout, 'track' => collect(Catalog::get('tracks'))->firstWhere('id', $x->track),
            'hashtags' => $x->hashtags ?? [], 'watermark' => $x->watermark && ! $x->event->isPaid(),
            'photos' => $photos->map(fn ($p) => Present::photo($p, $r->user()))->values(), 'created_at' => $x->created_at->toIso8601String(),
        ];
    }
}
