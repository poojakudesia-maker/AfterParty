<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\EventGuest;
use App\Services\PushService;
use App\Models\User;
use App\Support\Phone;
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

    /**
     * RSVP without an account: a name and the phone number the invite came to. Makes (or finds) a guest login on
     * this device. If the host added that number to the guest list, the guest takes over that row.
     */
    public function guest(Request $r, string $token)
    {
        $e = $this->find($token);
        abort_if($e->archived, 410, 'This invite link has expired.');
        $d = $r->validate([
            'name' => ['required', 'string', 'min:2', 'max:60'],
            'phone' => ['required', 'string', 'max:20'],
        ], ['name.required' => 'Tell us your name.', 'name.min' => 'Tell us your name.', 'phone.required' => 'Add your phone number.']);
        $phone = Phone::norm($d['phone']);
        if (strlen($phone) < 8 || strlen($phone) > 15) {
            throw \Illuminate\Validation\ValidationException::withMessages(['phone' => 'That number doesn\'t look right. Use the one the invite came to.']);
        }
        if (User::where('phone', $phone)->where('is_guest', false)->exists()) {
            return response()->json(['message' => 'This number already has an account. Log in instead.', 'login' => true, 'errors' => ['phone' => ['This number already has an account. Log in instead.']]], 422);
        }
        $user = User::where('phone', $phone)->where('is_guest', true)->first()
            ?? User::create(['name' => trim($d['name']), 'phone' => $phone, 'is_guest' => true]);
        if ($user->name !== trim($d['name'])) { $user->name = trim($d['name']); $user->save(); }
        $r->setUserResolver(fn () => $user);
        if (! $e->isHost($user)) {
            $g = $this->guestRow($e, $r);
            if ($g instanceof \Illuminate\Http\JsonResponse) return $g;
            $g->name ??= $user->name;
            $g->save();
        }
        return response()->json(['token' => $user->createToken(substr($r->input('device', 'guest'), 0, 60))->plainTextToken, 'user' => Present::user($user, true)], 201);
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
        $contacts = array_values(array_filter([$me->email ? strtolower($me->email) : null, $me->phone]));
        $g = $e->guests()->where('user_id', $me->id)->first()
            ?? ($contacts ? $e->guests()->whereNull('user_id')->whereIn('contact', $contacts)->first() : null);
        if ($g) { $g->user_id = $me->id; return $g; }
        $limit = $e->guestLimit();
        if ($limit !== null && $e->guests()->count() >= $limit) {
            return response()->json(['message' => 'This event\'s guest list is full. Ask the host to upgrade.'], 409);
        }
        return new EventGuest(['event_id' => $e->id, 'user_id' => $me->id, 'contact' => $contacts[0] ?? null, 'name' => $me->is_guest ? $me->name : null]);
    }
}
