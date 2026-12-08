<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {

        RateLimiter::for('auth', fn (Request $r) => Limit::perMinute(10)->by($r->ip().'|'.strtolower((string) $r->input('email'))));
        RateLimiter::for('uploads', fn (Request $r) => Limit::perMinute(120)->by($r->user()?->id ?: $r->ip()));
        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(240)->by($r->user()?->id ?: $r->ip()));

        // Reset emails carry a code the app asks for, since there's no web page to land on.
        ResetPassword::toMailUsing(function ($user, string $token) {
            return (new \Illuminate\Notifications\Messages\MailMessage)
                ->subject('Reset your AfterParty password')
                ->line('Use this code in the app to set a new password. It expires in 60 minutes.')
                ->line($token)
                ->line('If you didn\'t ask for this, you can ignore this email.');
        });
    }
}
