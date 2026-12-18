<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\EventGuest;
use App\Services\ImageService;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class EventController extends ApiController
{
    /** Only events I host or was invited to / joined. No discovery feed. */
    public function index(Request $r)
    {
        $me = $r->user();
        $guestOf = EventGuest::where('user_id', $me->id)->pluck('event_id');
        $events = Event::with(['guests.user', 'host'])->withCount('photos')
            ->where(fn ($q) => $q->where('host_id', $me->id)->orWhereIn('id', $guestOf))
            ->orderBy('starts_at')->get();
        return ['data' => $events->map(fn ($e) => Present::eventCard($e, $me))->values()];
    }

    public function store(Request $r)
    {
        $this->fullAccountOnly($r, 'host an event');
        $data = $this->validated($r, true);
        $me = $r->user();
        if (! empty($data['is_client'])) {
            abort_unless($me->hasPlanner(), 402, 'Client events need Planner Pro.');
        }
        $e = new Event($data);
        $e->host_id = $me->id;
        $e->cover ??= ['h1' => random_int(0, 359), 'h2' => random_int(0, 359), 'emoji' => ['wedding' => '💍', 'birthday' => '🎂', 'party' => '🎉', 'other' => '✨'][$data['type']]];
        $e->invite_title = $data['name'];
        $e->save();
        return response()->json(Present::event($e->fresh(['guests', 'host']), $me), 201);
    }

    public function show(Request $r, Event $event)
    {
        $me = $r->user();
        $invited = $event->guests()->where('user_id', $me->id)->exists();
        abort_unless($event->isHost($me) || $invited, 403, 'You\'re not on this event\'s guest list.');
        return Present::event($event->load(['guests.user', 'host'])->loadCount('photos'), $me);
    }

    /** Edit details, place & time. Moving the start time shifts the run of show with it. */
    public function update(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $data = $this->validated($r, false);
        if (isset($data['starts_at'])) {
            $shift = Carbon::parse($event->starts_at)->diffInSeconds(Carbon::parse($data['starts_at']), false);
            if ($shift) {
                foreach ($event->scheduleItems as $s) { $s->at = $s->at->addSeconds((int) $shift); $s->save(); }
            }
        }
        if (array_key_exists('venue_name', $data) && ! $data['venue_name']) $data['venue_area'] = null;
        $event->update($data);
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }

    public function destroy(Request $r, Event $event, ImageService $img)
    {
        $this->hostOnly($r, $event);
        $event->photos()->withTrashed()->get()->each(fn ($p) => $img->delete($p->original_path, $p->web_path, $p->thumb_path));
        $img->delete($event->cover['path'] ?? null, $event->invite_design['path'] ?? null);
        $event->delete();
        return response()->noContent();
    }

    public function archive(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $event->archived = (bool) $r->boolean('archived', true);
        $event->save();
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }

    public function cover(Request $r, Event $event, ImageService $img)
    {
        $this->hostOnly($r, $event);
        $r->validate(['file' => ['required', 'image', 'max:10240']]);
        $stored = $img->store($r->file('file'), 'covers/'.$event->id);
        $img->delete($stored['original_path'], $stored['thumb_path'], $event->cover['path'] ?? null);
        $event->cover = ['path' => $stored['web_path']] + array_diff_key($event->cover ?? [], ['path' => 1]);
        $event->save();
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }

    private function validated(Request $r, bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';
        $data = $r->validate([
            'type' => [$req, 'in:wedding,birthday,party,other'],
            'name' => [$req, 'string', 'min:3', 'max:80'],
            'starts_at' => [$req, 'date'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
            'venue_name' => ['nullable', 'string', 'max:120'],
            'venue_area' => ['nullable', 'string', 'max:120'],
            'theme' => ['nullable', 'string', 'max:24'],
            'cover' => ['nullable', 'array'],
            'cover.h1' => ['integer', 'between:0,360'],
            'cover.h2' => ['integer', 'between:0,360'],
            'cover.emoji' => ['string', 'max:16'],
            'is_client' => ['sometimes', 'boolean'],
            'client_name' => ['nullable', 'required_if:is_client,true', 'string', 'max:80'],
        ], [
            'type.required' => 'Pick what kind of event this is.',
            'name.required' => 'Give your event a name.',
            'name.min' => 'That name is a bit short. Use at least 3 characters.',
            'starts_at.required' => 'Pick a date and time.',
            'ends_at.after' => 'The end time has to be after the start.',
        ]);
        if (isset($data['cover'])) $data['cover'] = array_intersect_key($data['cover'], array_flip(['h1', 'h2', 'emoji']));
        return $data;
    }
}
