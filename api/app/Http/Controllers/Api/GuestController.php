<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\EventGuest;
use App\Support\Present;
use Illuminate\Http\Request;

class GuestController extends ApiController
{
    public function index(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $q = $event->guests()->with('user')->latest('id');
        if ($rsvp = $r->query('rsvp')) $rsvp === 'none' ? $q->whereNull('rsvp') : $q->where('rsvp', $rsvp);
        if ($s = trim((string) $r->query('q'))) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('contact', 'like', "%$s%")->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%$s%")));
        }
        return ['data' => $q->get()->map(fn ($g) => Present::guest($g))->values(), 'limit' => $event->guestLimit(), 'total' => $event->guests()->count()];
    }

    /**
     * Add guests by hand or from contacts. Duplicates (same phone/email) are skipped and reported.
     * Over the free limit: 402 with how many still fit, unless add_first_n is set.
     */
    public function store(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $r->validate([
            'guests' => ['required', 'array', 'min:1', 'max:500'],
            'guests.*.name' => ['nullable', 'string', 'max:80'],
            'guests.*.contact' => ['required', 'string', 'max:120'],
            'add_first_n' => ['sometimes', 'boolean'],
        ], ['guests.*.contact.required' => 'Each guest needs a phone number or email.']);

        $norm = fn ($c) => str_contains($c, '@') ? strtolower(trim($c)) : preg_replace('/\D+/', '', preg_replace('/^\+?91/', '', trim($c)));
        $existing = $event->guests()->pluck('contact')->filter()->map($norm)->flip();
        $fresh = []; $dupes = [];
        foreach ($r->guests as $g) {
            $c = $norm($g['contact']);
            if ($c === '' || isset($existing[$c]) || isset($fresh[$c])) { $dupes[] = $g['contact']; continue; }
            $fresh[$c] = ['name' => isset($g['name']) ? trim($g['name']) ?: null : null, 'contact' => $c];
        }

        $limit = $event->guestLimit();
        $room = $limit === null ? PHP_INT_MAX : max(0, $limit - $event->guests()->count());
        if (count($fresh) > $room && ! $r->boolean('add_first_n')) {
            return $this->paywall('guests', 'Free events can have up to '.$limit.' guests.', ['room' => $room, 'requested' => count($fresh)]);
        }
        $added = collect(array_slice(array_values($fresh), 0, $room))->map(fn ($g) => $event->guests()->create($g));
        return response()->json(['added' => $added->map(fn ($g) => Present::guest($g))->values(), 'duplicates' => $dupes, 'skipped_over_limit' => max(0, count($fresh) - $room)], 201);
    }

    public function update(Request $r, Event $event, EventGuest $guest)
    {
        $this->hostOnly($r, $event);
        abort_unless($guest->event_id === $event->id, 404);
        $guest->update($r->validate(['name' => ['nullable', 'string', 'max:80'], 'rsvp' => ['nullable', 'in:going,maybe,no']]));
        return Present::guest($guest->fresh('user'));
    }

    public function destroy(Request $r, Event $event, EventGuest $guest)
    {
        $this->hostOnly($r, $event);
        abort_unless($guest->event_id === $event->id, 404);
        $guest->delete();
        return response()->noContent();
    }
}
