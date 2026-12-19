<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'default_privacy', 'theme', 'notify', 'phone', 'is_guest'])]
#[Hidden(['password', 'remember_token', 'failed_logins', 'locked_until'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /** Mirrors the column defaults so freshly created users read the same as loaded ones. */
    protected $attributes = ['default_privacy' => 'everyone', 'theme' => 'system', 'planner_status' => 'none', 'failed_logins' => 0];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_guest' => 'boolean',
            'notify' => 'array',
            'planner_ends_at' => 'datetime',
            'locked_until' => 'datetime',
        ];
    }

    public function hostedEvents(): HasMany { return $this->hasMany(Event::class, 'host_id'); }
    public function pushTokens(): HasMany { return $this->hasMany(PushToken::class); }

    /** Planner Pro status, with trial / subscription expiry applied on read. */
    public function plannerStatus(): string
    {
        if (in_array($this->planner_status, ['trial', 'active']) && $this->planner_ends_at && $this->planner_ends_at->isPast()) {
            return 'expired';
        }
        return $this->planner_status;
    }

    public function hasPlanner(): bool { return in_array($this->plannerStatus(), ['trial', 'active']); }

    public function notifyPrefs(): array
    {
        return array_merge(['uploads' => true, 'reveal' => true, 'rsvps' => true, 'reminders' => true], $this->notify ?? []);
    }
}
