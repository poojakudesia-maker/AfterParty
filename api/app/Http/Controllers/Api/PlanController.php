<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\Gift;
use App\Models\MenuItem;
use App\Models\ScheduleItem;
use App\Models\Task;
use App\Services\Catalog;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/** Host-only planning space: run of show, food & drinks, games, gifts, to-dos. Nothing photo-related lives here. */
class PlanController extends ApiController
{
    public function show(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $this->seed($event);
        return $this->payload($event->fresh());
    }

    /* ---- Run of show ---- */
    public function addSchedule(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate([
            'title' => ['required_without:game_id', 'nullable', 'string', 'max:120'],
            'at' => ['required_without:game_id', 'nullable', 'date'],
            'minutes' => ['nullable', 'integer', 'between:0,600'],
            'game_id' => ['nullable', 'string', 'max:16'],
        ], ['title.required_without' => 'Say what happens at that time.']);
        if (! empty($d['game_id'])) {
            $g = Catalog::game($d['game_id']);
            abort_unless($g, 422, 'Unknown game.');
            abort_if($event->scheduleItems()->where('game_id', $g['id'])->exists(), 409, 'That game is already on the schedule.');
            // After the last game, or 30 minutes in.
            $last = $event->scheduleItems()->whereNotNull('game_id')->get()->map(fn ($s) => $s->at->copy()->addMinutes($s->minutes))->max();
            $d = ['title' => $g['name'], 'minutes' => $g['mins'], 'game_id' => $g['id'], 'at' => $d['at'] ?? ($last ?? $event->starts_at->copy()->addMinutes(30))];
        }
        $item = $event->scheduleItems()->create(['at' => Carbon::parse($d['at']), 'title' => trim($d['title']), 'minutes' => $d['minutes'] ?? 0, 'game_id' => $d['game_id'] ?? null]);
        return response()->json($this->schedule($item), 201);
    }

    public function deleteSchedule(Request $r, Event $event, ScheduleItem $item)
    {
        $this->owns($r, $event, $item);
        $item->delete();
        return response()->noContent();
    }

    /* ---- Food & drinks ---- */
    public function addMenu(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate([
            'section' => ['required', 'in:snacks,mains,desserts,mocktails,bar,hot'],
            'name' => ['required', 'string', 'max:80'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['in:veg,jain,vegan,nuts,na,alc'],
        ], ['name.required' => 'Type a name first.']);
        $item = $event->menuItems()->create($d + ['position' => (int) $event->menuItems()->where('section', $d['section'])->max('position') + 1]);
        return response()->json($this->menu($item), 201);
    }

    public function deleteMenu(Request $r, Event $event, MenuItem $item)
    {
        $this->owns($r, $event, $item);
        $item->delete();
        return response()->noContent();
    }

    /* ---- To-dos ---- */
    public function addTask(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate([
            'title' => ['required', 'string', 'max:120'],
            'phase' => ['required', 'in:before,during,after'],
            'assignee' => ['nullable', 'string', 'max:60'],
            'due_at' => ['nullable', 'date'],
        ], ['title.required' => 'Give the to-do a name.']);
        return response()->json($this->task($event->tasks()->create($d)), 201);
    }

    public function updateTask(Request $r, Event $event, Task $item)
    {
        $this->owns($r, $event, $item);
        $item->update($r->validate(['done' => ['sometimes', 'boolean'], 'title' => ['sometimes', 'string', 'max:120'], 'assignee' => ['sometimes', 'nullable', 'string', 'max:60'], 'due_at' => ['sometimes', 'nullable', 'date'], 'phase' => ['sometimes', 'in:before,during,after']]));
        return $this->task($item);
    }

    public function deleteTask(Request $r, Event $event, Task $item)
    {
        $this->owns($r, $event, $item);
        $item->delete();
        return response()->noContent();
    }

    /* ---- Gifts ---- */
    public function addGift(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $kind = $r->validate(['kind' => ['required', 'in:return,received']])['kind'];
        $d = $kind === 'return'
            ? $r->validate(['name' => ['required', 'string', 'max:80'], 'qty' => ['required', 'integer', 'min:1', 'max:100000'], 'cost' => ['required', 'integer', 'min:0', 'max:10000000']], ['name.required' => 'Add a name, quantity and cost.'])
            : $r->validate(['name' => ['required', 'string', 'max:80'], 'from_name' => ['required', 'string', 'max:80']], ['from_name.required' => 'Add who it\'s from and what it is.']);
        return response()->json($this->gift($event->gifts()->create($d + ['kind' => $kind])), 201);
    }

    public function updateGift(Request $r, Event $event, Gift $item)
    {
        $this->owns($r, $event, $item);
        $item->update($r->validate(['thanked' => ['sometimes', 'boolean'], 'qty' => ['sometimes', 'integer', 'min:1'], 'cost' => ['sometimes', 'integer', 'min:0']]));
        return $this->gift($item);
    }

    public function deleteGift(Request $r, Event $event, Gift $item)
    {
        $this->owns($r, $event, $item);
        $item->delete();
        return response()->noContent();
    }

    /* ---- Decor: theme is on the event; "add to to-dos" uses addTask ---- */

    private function owns(Request $r, Event $event, $item): void
    {
        $this->hostOnly($r, $event);
        abort_unless($item->event_id === $event->id, 404);
    }

    /** First open of the planning space fills it with starters for the event type. The host edits from there. */
    private function seed(Event $e): void
    {
        if ($e->plan_seeded) return;
        foreach (Catalog::get('schedule_starter.'.$e->type, Catalog::get('schedule_starter.other')) as [$mins, $title]) {
            $e->scheduleItems()->create(['at' => $e->starts_at->copy()->addMinutes($mins), 'title' => $title]);
        }
        foreach (Catalog::get('menu_starter') as $section => $items) {
            foreach ($items as $i => $it) $e->menuItems()->create(['section' => $section, 'name' => $it['name'], 'tags' => $it['tags'], 'position' => $i]);
        }
        foreach (Catalog::get('checklist_starter') as $t) {
            $e->tasks()->create(['phase' => $t['phase'], 'title' => $t['title'], 'assignee' => strtok($e->host->name, ' '), 'due_at' => $e->starts_at->copy()->addHours($t['due_offset_hours'])]);
        }
        foreach (Catalog::get('gift_starter.returns') as $g) {
            $e->gifts()->create(['kind' => 'return', 'name' => $g['name'], 'qty' => max(10, $e->guests()->count()), 'cost' => $g['cost']]);
        }
        $e->plan_seeded = true;
        $e->save();
    }

    private function payload(Event $e): array
    {
        $gifts = $e->gifts()->get();
        $returns = $gifts->where('kind', 'return');
        return [
            'place_time' => [
                'starts_at' => $e->starts_at->toIso8601String(),
                'ends_at' => $e->ends_at?->toIso8601String(),
                'venue' => $e->venue_name ? ['name' => $e->venue_name, 'area' => $e->venue_area] : null,
                'theme' => $e->theme,
            ],
            'schedule' => $e->scheduleItems()->get()->map(fn ($s) => $this->schedule($s))->values(),
            'menu' => $e->menuItems()->get()->groupBy('section')->map(fn ($g) => $g->map(fn ($m) => $this->menu($m))->values()),
            'tasks' => $e->tasks()->get()->map(fn ($t) => $this->task($t))->values(),
            'gifts' => [
                'returns' => $returns->map(fn ($g) => $this->gift($g))->values(),
                'received' => $gifts->where('kind', 'received')->map(fn ($g) => $this->gift($g))->values(),
                'budget' => $returns->sum(fn ($g) => $g->qty * $g->cost),
            ],
        ];
    }

    private function schedule(ScheduleItem $s): array { return ['id' => $s->id, 'at' => $s->at->toIso8601String(), 'title' => $s->title, 'minutes' => $s->minutes, 'game_id' => $s->game_id]; }
    private function menu(MenuItem $m): array { return ['id' => $m->id, 'section' => $m->section, 'name' => $m->name, 'tags' => $m->tags ?? []]; }
    private function task(Task $t): array { return ['id' => $t->id, 'phase' => $t->phase, 'title' => $t->title, 'assignee' => $t->assignee, 'due_at' => $t->due_at?->toIso8601String(), 'done' => $t->done, 'overdue' => ! $t->done && $t->due_at && $t->due_at->isPast()]; }
    private function gift(Gift $g): array { return ['id' => $g->id, 'kind' => $g->kind, 'name' => $g->name, 'qty' => $g->qty, 'cost' => $g->cost, 'from_name' => $g->from_name, 'thanked' => $g->thanked]; }
}
