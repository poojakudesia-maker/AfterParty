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

    /** Morning reminder to hosts about to-dos due in the next 24 hours. */
    public function reminders(PushService $push): int
    {
        $tasks = Task::with('event.host')->where('done', false)->whereBetween('due_at', [now(), now()->addDay()])->get()->groupBy('event_id');
        foreach ($tasks as $eventId => $list) {
            $e = $list->first()->event;
            $push->send([$e->host], $e->name, $list->count() === 1 ? 'Due soon: '.$list->first()->title : $list->count().' to-dos due in the next 24 hours', ['event_id' => $e->id, 'screen' => 'prep'], 'reminders', 'todo:'.$eventId.':'.now()->toDateString());
        }
        return $tasks->count();
    }
}
