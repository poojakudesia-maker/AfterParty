<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Event extends Model
{
    protected $guarded = ['id', 'host_id', 'invite_token', 'plan', 'invites_sent'];

    protected $attributes = ['plan' => 'free', 'archived' => false, 'is_client' => false, 'invites_sent' => 0, 'plan_seeded' => false];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'reveal_at' => 'datetime',
            'reveal_changed_at' => 'datetime',
            'cover' => 'array',
            'invite_design' => 'array',
            'archived' => 'boolean',
            'is_client' => 'boolean',
            'plan_seeded' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Event $e) {
            $e->invite_token ??= Str::lower(Str::random(12));
        });
    }

    public function host(): BelongsTo { return $this->belongsTo(User::class, 'host_id'); }
    public function guests(): HasMany { return $this->hasMany(EventGuest::class); }
    public function photos(): HasMany { return $this->hasMany(Photo::class); }
    public function scheduleItems(): HasMany { return $this->hasMany(ScheduleItem::class)->orderBy('at'); }
    public function menuItems(): HasMany { return $this->hasMany(MenuItem::class)->orderBy('position')->orderBy('id'); }
    public function tasks(): HasMany { return $this->hasMany(Task::class)->orderBy('due_at'); }
    public function gifts(): HasMany { return $this->hasMany(Gift::class); }
    public function reels(): HasMany { return $this->hasMany(Reel::class); }

    public function isHost(?User $u): bool { return $u && $u->id === $this->host_id; }

    public function guestRow(?User $u): ?EventGuest
    {
        return $u ? $this->guests()->where('user_id', $u->id)->first() : null;
    }

    /** Host, or a guest who has RSVPd / joined the album. */
    public function isMember(?User $u): bool
    {
        if ($this->isHost($u)) return true;
        $g = $this->guestRow($u);
        return $g && ($g->rsvp || $g->joined_at);
    }

    public function status(): string
    {
        if ($this->archived) return 'past';
        $now = now();
        if ($this->starts_at->lt($now->copy()->subHours(10))) return 'past';
        if ($this->starts_at->lte($now->copy()->addMinutes(30))) return 'live';
        return 'upcoming';
    }

    public function isPaid(): bool { return $this->plan !== 'free' || ($this->is_client && $this->host?->hasPlanner()); }

    public function revealLocked(): bool { return $this->reveal_at && $this->reveal_at->isFuture(); }

    /** Share invite is open from when a design is chosen until the event starts. */
    public function inviteSharingOpen(): bool
    {
        return ! $this->archived && $this->invite_design && $this->status() === 'upcoming';
    }

    public function guestLimit(): ?int
    {
        if ($this->is_client && $this->host?->hasPlanner()) return null;
        return match ($this->plan) { 'wedding' => null, 'party' => 150, default => config('afterparty.limits.guests') };
    }

    public function uploadLimitPerGuest(): ?int
    {
        return $this->isPaid() ? null : config('afterparty.limits.uploads_per_guest');
    }
}
