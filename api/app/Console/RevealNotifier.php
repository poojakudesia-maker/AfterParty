<?php

namespace App\Console;

use App\Models\Event;
use App\Models\Task;
use App\Models\User;
use App\Services\PushService;

/** Run by the scheduler (cron: `php artisan schedule:run` every minute). Every push is sent once. */
class RevealNotifier
{
    public function run(PushService $push): int
    {
        $n = 0;
        Event::whereNotNull('reveal_at')->whereBetween('reveal_at', [now()->subMinutes(30), now()])->get()
            ->each(function (Event $e) use ($push, &$n) { $this->notify($e, $push); $n++; });
        return $n;
    }

    public function notify(Event $e, PushService $push): void
    {
        $members = User::whereIn('id', $e->guests()->whereNotNull('user_id')->where(fn ($q) => $q->whereNotNull('rsvp')->orWhereNotNull('joined_at'))->pluck('user_id'))->get();
        $push->send($members->push($e->host), $e->name, 'The album is open! See everyone\'s photos ✨', ['event_id' => $e->id, 'screen' => 'album'], 'reveal', 'reveal:'.$e->id.':'.$e->reveal_at->timestamp);
    }

    /**
     * To-do reminders for hosts. Runs hourly: a morning digest of what's due in the next 24 hours, and a nudge
     * about two hours before each to-do is due. Hosts with no phone app (web only) get the same reminders by email.
     */
    public function reminders(PushService $push): int
    {
        $sent = 0;
        $morning = now('Asia/Kolkata')->hour === 9;
        $tasks = Task::with('event.host.pushTokens')->where('done', false)->whereBetween('due_at', [now(), now()->addDay()])->get()->groupBy('event_id');
        foreach ($tasks as $eventId => $list) {
            $e = $list->first()->event;
            if (! $e || $e->archived) continue;
            $soon = $list->filter(fn ($t) => $t->due_at->lte(now()->addHours(2)));
            foreach ($soon as $t) {
                $sent += (int) $this->remind($push, $e, 'Due soon: '.$t->title, 'Due at '.$t->due_at->timezone('Asia/Kolkata')->format('g:i A').'. Tick it off in '.$e->name.' → To-dos.', 'todo:'.$t->id.':soon');
            }
            if ($morning) {
                $body = $list->count() === 1 ? 'Due in the next 24 hours: '.$list->first()->title : $list->count().' to-dos due in the next 24 hours: '.$list->take(3)->pluck('title')->implode(', ').($list->count() > 3 ? '…' : '');
                $sent += (int) $this->remind($push, $e, $e->name, $body, 'todo:'.$eventId.':'.now('Asia/Kolkata')->toDateString());
            }
        }
        return $sent;
    }

    /** Sends once per key. Returns whether it went out. */
    private function remind(PushService $push, Event $e, string $title, string $body, string $onceKey): bool
    {
        $host = $e->host;
        if (! ($host->notifyPrefs()['reminders'] ?? true)) return false;
        if (\Illuminate\Support\Facades\DB::table('notifications_sent')->where('key', $onceKey)->exists()) return false;
        $push->send([$host], $title, $body, ['event_id' => $e->id, 'screen' => 'prep'], 'reminders', $onceKey);
        if ($host->pushTokens->isEmpty() && $host->email) {
            $link = config('afterparty.web_app_url') ? rtrim(config('afterparty.web_app_url'), '/').'/event/'.$e->id.'?tab=prep' : null;
            try {
                \Illuminate\Support\Facades\Mail::raw($body.($link ? "\n\nOpen your to-dos: ".$link : ''), fn ($m) => $m->to($host->email)->subject($title));
            } catch (\Throwable $x) {
                \Illuminate\Support\Facades\Log::warning('Reminder email failed: '.$x->getMessage());
            }
        }
        return true;
    }
}
