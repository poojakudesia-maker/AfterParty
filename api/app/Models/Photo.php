<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Photo extends Model
{
    use SoftDeletes;

    protected $guarded = ['id'];

    protected function casts(): array { return ['taken_at' => 'datetime']; }

    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function reactions(): HasMany { return $this->hasMany(PhotoReaction::class); }
    public function favourites(): HasMany { return $this->hasMany(PhotoFavourite::class); }

    /** Can this user see this photo at all? Private photos are only for their uploader; a locked reveal hides others' photos from guests. */
    public function visibleTo(User $u): bool
    {
        if ($this->user_id === $u->id) return true;
        if ($this->privacy === 'only_me') return false;
        $evt = $this->event;
        if (! $evt->isMember($u)) return false;
        if ($evt->revealLocked() && ! $evt->isHost($u)) return false;
        return true;
    }
}
