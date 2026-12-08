<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Support\Present;
use Illuminate\Http\Request;

class PlannerController extends ApiController
{
    public function show(Request $r)
    {
        $me = $r->user();
        $events = Event::where('host_id', $me->id)->where('is_client', true)->withCount(['tasks', 'tasks as tasks_done_count' => fn ($q) => $q->where('done', true)])->with(['guests', 'host'])->orderBy('starts_at')->get();
        $upcoming = $events->filter(fn ($e) => $e->status() !== 'past');
        return [
            'planner' => Present::planner($me),
            'read_only' => $me->plannerStatus() === 'expired',
            'stats' => ['events' => $events->count(), 'upcoming' => $upcoming->count(), 'guests' => $events->sum(fn ($e) => $e->guests->count())],
            'next' => ($n = $upcoming->first()) ? Present::eventCard($n, $me) : null,
            'events' => $events->map(fn ($e) => Present::eventCard($e, $me) + ['tasks' => $e->tasks_count, 'tasks_done' => $e->tasks_done_count])->values(),
        ];
    }

    public function trial(Request $r)
    {
        $me = $r->user();
        abort_if($me->planner_status !== 'none', 409, 'You\'ve already used your free trial.');
        $me->forceFill(['planner_status' => 'trial', 'planner_ends_at' => now()->addDays(config('afterparty.planner_trial_days'))])->save();
        return Present::planner($me);
    }
}
