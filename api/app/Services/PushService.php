<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** Sends through Expo's push service. Synchronous: fine at POC scale, no queue needed on shared hosting. */
class PushService
{
    /** @param iterable<User> $users */
    public function send(iterable $users, string $title, string $body, array $data = [], ?string $pref = null, ?string $onceKey = null): void
    {
        if ($onceKey) {
            if (DB::table('notifications_sent')->where('key', $onceKey)->exists()) return;
            DB::table('notifications_sent')->insert(['key' => $onceKey, 'created_at' => now(), 'updated_at' => now()]);
        }
        $messages = [];
        foreach ($users as $u) {
            if ($pref && ! ($u->notifyPrefs()[$pref] ?? true)) continue;
            foreach ($u->pushTokens as $t) {
                $messages[] = ['to' => $t->token, 'title' => $title, 'body' => $body, 'data' => $data, 'sound' => 'default'];
            }
        }
        if (! $messages || app()->environment('testing')) return;
        foreach (array_chunk($messages, 100) as $chunk) {
            try {
                Http::timeout(8)->acceptJson()->post(config('afterparty.expo_push_url'), $chunk);
            } catch (\Throwable $e) {
                Log::warning('Expo push failed: '.$e->getMessage());
            }
        }
    }
}
