<?php

namespace App\Support;

use App\Models\Event;
use App\Models\EventGuest;
use App\Models\Photo;
use App\Models\User;
use Illuminate\Support\Facades\URL;

/** Turns models into the JSON shapes the app reads. One place, so every endpoint stays consistent. */
class Present
{
    public static function media(string $kind, int $id, string $variant = 'file'): string
    {
        return URL::temporarySignedRoute('media', now()->addMinutes(config('afterparty.media_url_ttl')), ['kind' => $kind, 'id' => $id, 'variant' => $variant]);
    }

    public static function user(?User $u, bool $self = false): ?array
    {
        if (! $u) return null;
        $out = ['id' => $u->id, 'name' => $u->name, 'avatar_url' => $u->avatar_path ? self::media('avatar', $u->id) : null];
        if ($self) {
            $out += [
                'email' => $u->email,
                'is_guest' => (bool) $u->is_guest,
                'phone' => $u->phone,
                'default_privacy' => $u->default_privacy,
                'theme' => $u->theme,
                'notify' => $u->notifyPrefs(),
                'planner' => self::planner($u),
            ];
        }
        return $out;
    }

    public static function planner(User $u): array
    {
        $status = $u->plannerStatus();
        return [
            'status' => $status,
            'ends_at' => $u->planner_ends_at?->toIso8601String(),
            'days_left' => $u->planner_ends_at && $u->planner_ends_at->isFuture() ? (int) ceil(now()->diffInHours($u->planner_ends_at) / 24) : 0,
        ];
    }

    public static function design(Event $e): ?array
    {
        $d = $e->invite_design;
        if (! $d) return null;
        if (($d['source'] ?? null) === 'upload') {
            return ['source' => 'upload', 'image_url' => self::media('invite', $e->id)];
        }
        return $d;
    }

    public static function cover(Event $e): array
    {
        $c = $e->cover ?? ['h1' => 18, 'h2' => 330, 'emoji' => '🎉'];
        if (! empty($c['path'])) {
            $c['image_url'] = self::media('cover', $e->id);
            unset($c['path']);
        }
        return $c;
    }

    /** Card shape for lists. */
    public static function eventCard(Event $e, User $me): array
    {
        $host = $e->isHost($me);
        $mine = $host ? null : $e->guests->firstWhere('user_id', $me->id);
        return [
            'id' => $e->id,
            'type' => $e->type,
            'name' => $e->name,
            'starts_at' => $e->starts_at->toIso8601String(),
            'ends_at' => $e->ends_at?->toIso8601String(),
            'venue' => $e->venue_name ? ['name' => $e->venue_name, 'area' => $e->venue_area] : null,
            'cover' => self::cover($e),
            'status' => $e->status(),
            'role' => $host ? 'host' : 'guest',
            'is_client' => $e->is_client,
            'client_name' => $e->client_name,
            'archived' => $e->archived,
            'plan' => $e->plan,
            'my_rsvp' => $mine?->rsvp,
            'joined' => (bool) $mine?->joined_at,
            'going_count' => $e->guests->where('rsvp', 'going')->count(),
            'going_preview' => $e->guests->where('rsvp', 'going')->take(4)->map(fn ($g) => ['name' => $g->user?->name ?? $g->name ?? 'Guest'])->values(),
            'photo_count' => $e->photos_count ?? $e->photos()->count(),
            'reveal_at' => $e->reveal_at?->toIso8601String(),
            'reveal_locked' => $e->revealLocked(),
        ];
    }

    public static function event(Event $e, User $me): array
    {
        $host = $e->isHost($me);
        $out = self::eventCard($e, $me) + [
            'theme' => $e->theme,
            'host' => self::user($e->host),
            'paid' => $e->isPaid(),
            'limits' => ['guests' => $e->guestLimit(), 'uploads_per_guest' => $e->uploadLimitPerGuest()],
            'reveal_changed_at' => $e->reveal_changed_at?->toIso8601String(),
            'invite' => [
                'title' => $e->invite_title ?? $e->name,
                // A message saved as the old stock line counts as unedited and gets the new one.
                'message' => in_array($e->invite_message, [null, '', "You're invited! RSVP and add your photos to our shared album."], true)
                    ? "I'm planning the party with PhotoDump, so you can RSVP and add your photos to our shared album:"
                    : $e->invite_message,
                'design' => self::design($e),
                'sharing_open' => $e->inviteSharingOpen(),
                'url' => rtrim(config('afterparty.invite_base_url'), '/').'/'.$e->invite_token,
                'token' => $e->invite_token,
                'sent' => $e->invites_sent,
            ],
        ];
        if ($host) {
            $counts = ['going' => 0, 'maybe' => 0, 'no' => 0, 'none' => 0];
            foreach ($e->guests as $g) $counts[$g->rsvp ?? 'none']++;
            $out['rsvp_counts'] = $counts;
            $out['guest_count'] = $e->guests->count();
        }
        return $out;
    }

    public static function guest(EventGuest $g): array
    {
        return [
            'id' => $g->id,
            'name' => $g->user?->name ?? $g->name,
            'contact' => $g->contact,
            'rsvp' => $g->rsvp,
            'joined' => (bool) $g->joined_at,
            'on_app' => (bool) $g->user_id,
            'avatar_url' => $g->user?->avatar_path ? self::media('avatar', $g->user_id) : null,
        ];
    }

    public static function photo(Photo $p, User $me, bool $detail = false): array
    {
        $out = [
            'id' => $p->id,
            'event_id' => $p->event_id,
            'kind' => $p->kind,
            'thumb_url' => self::media('photo', $p->id, $p->kind === 'video' ? 'original' : 'thumb'),
            'url' => self::media('photo', $p->id, $p->kind === 'video' ? 'original' : 'web'),
            'width' => $p->width,
            'height' => $p->height,
            'privacy' => $p->privacy,
            'mine' => $p->user_id === $me->id,
            'by' => self::user($p->user),
            'created_at' => $p->created_at->toIso8601String(),
            'favourite' => $p->relationLoaded('favourites') ? $p->favourites->contains('user_id', $me->id) : $p->favourites()->where('user_id', $me->id)->exists(),
            'fav_count' => $p->relationLoaded('favourites') ? $p->favourites->count() : $p->favourites()->count(),
        ];
        if ($detail) {
            $out['reactions'] = $p->reactions()->get()->groupBy('emoji')->map->count();
            $out['my_reaction'] = $p->reactions()->where('user_id', $me->id)->value('emoji');
            $out['bytes'] = $p->bytes;
            $out['can_delete'] = $p->user_id === $me->id || $p->event->isHost($me);
        }
        return $out;
    }
}
