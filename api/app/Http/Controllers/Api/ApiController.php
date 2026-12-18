<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\User;
use Illuminate\Http\Request;

abstract class ApiController extends Controller
{
    protected function me(Request $r): User { return $r->user(); }

    /** Guests who RSVP'd with just a name and number can look around; adding photos or hosting needs a full account. */
    protected function fullAccountOnly(Request $r, string $why): void
    {
        if ($r->user()?->is_guest) {
            abort(response()->json(['message' => 'Create a free account to '.$why.'. It keeps your RSVP.', 'needs_account' => true], 403));
        }
    }

    protected function hostOnly(Request $r, Event $e): void
    {
        abort_unless($e->isHost($r->user()), 403, 'Only the host can do this.');
        // An expired Planner Pro subscription leaves client events readable but not editable.
        if ($e->is_client && ! $r->isMethodSafe() && ! $r->user()->hasPlanner()) {
            abort(response()->json(['message' => 'Your Planner Pro plan has ended. Renew to edit client events.', 'paywall' => 'planner'], 402));
        }
    }

    protected function memberOnly(Request $r, Event $e): void
    {
        abort_unless($e->isMember($r->user()), 403, 'Join this event first.');
    }

    /** 402 with a machine-readable reason the app turns into the paywall. */
    protected function paywall(string $reason, string $message, array $extra = [])
    {
        return response()->json(['message' => $message, 'paywall' => $reason] + $extra, 402);
    }
}
