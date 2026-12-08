<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\EventGuest;
use App\Services\PushService;
use App\Support\Present;
use Illuminate\Http\Request;

/** What a guest sees from an invite link. Preview works logged out; RSVP and joining need an account. */
class JoinController extends ApiController
{
    private function find(string $token): Event
    {
        $e = Event::with('host')->where('invite_token', $token)->first();
        abort_unless($e, 404, 'We couldn\'t find this event. The link may be wrong.');
        return $e;
    }

    public function show(Request $r, string $token)
    {
        $e = $this->find($token);
        $me = auth('sanctum')->user();
        if ($e->archived) return response()->json(['message' => 'This invite link has expired.', 'expired' => true, 'name' => $e->name, 'host' => Present::user($e->host)], 410);
        $mine = $me ? $e->guests()->where('user_id', $me->id)->first() : null;
        return [
            'id' => $e->id,
            'name' => $e->name,
            'type' => $e->type,
            'starts_at' => $e->starts_at->toIso8601String(),
            'ends_at' => $e->ends_at?->toIso8601String(),
            'venue' => $e->venue_name ? ['name' => $e->venue_name, 'area' => $e->venue_area] : null,
            'cover' => Present::cover($e),
            'status' => $e->status(),
            'host' => Present::user($e->host),
            'invite' => ['title' => $e->invite_title ?? $e->name, 'message' => $e->invite_message, 'design' => Present::design($e)],
            'going_count' => $e->guests()->where('rsvp', 'going')->count(),
            'is_host' => $me && $e->isHost($me),
            'my_rsvp' => $mine?->rsvp,
            'joined' => (bool) $mine?->joined_at,
        ];
    }

    public function rsvp(Request $r, string $token, PushService $push)
    {
        $e = $this->find($token);
        abort_if($e->archived, 410, 'This invite link has expired.');
        $r->validate(['rsvp' => ['required', 'in:going,maybe,no']]);
        $g = $this->guestRow($e, $r);
        if ($g instanceof \Illuminate\Http\JsonResponse) return $g;
        $first = $g->rsvp === null;
        $g->rsvp = $r->rsvp;
        $g->save();
        if ($first && ! $e->isHost($r->user())) {
            $push->send([$e->host], $e->name, $r->user()->name.' '.['going' => 'is going 🎉', 'maybe' => 'said maybe', 'no' => 'can\'t make it'][$r->rsvp], ['event_id' => $e->id, 'screen' => 'guests'], 'rsvps');
        }
        return ['rsvp' => $g->rsvp, 'joined' => (bool) $g->joined_at, 'event_id' => $e->id];
    }

    public function joinAlbum(Request $r, string $token)
    {
        $e = $this->find($token);
        abort_if($e->archived, 410, 'This invite link has expired.');
        if ($e->isHost($r->user())) return ['event_id' => $e->id, 'joined' => true];
        $g = $this->guestRow($e, $r);
        if ($g instanceof \Illuminate\Http\JsonResponse) return $g;
        $g->rsvp ??= 'going';
        $g->joined_at ??= now();
        $g->save();
        return ['event_id' => $e->id, 'joined' => true, 'rsvp' => $g->rsvp];
    }

    /** Link the account to a row the host made for their email, or add a new row (within the guest limit). */
    private function guestRow(Event $e, Request $r)
    {
        $me = $r->user();
        $g = $e->guests()->where('user_id', $me->id)->first()
            ?? $e->guests()->whereNull('user_id')->where('contact', strtolower($me->email))->first();
        if ($g) { $g->user_id = $me->id; return $g; }
        $limit = $e->guestLimit();
        if ($limit !== null && $e->guests()->count() >= $limit) {
            return response()->json(['message' => 'This event\'s guest list is full. Ask the host to upgrade.'], 409);
        }
        return new EventGuest(['event_id' => $e->id, 'user_id' => $me->id, 'contact' => strtolower($me->email)]);
    }
}
