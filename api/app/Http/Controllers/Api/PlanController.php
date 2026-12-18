<?php

namespace App\Http\Controllers\Api;

use App\Models\DecorPhoto;
use App\Models\Event;
use App\Models\EventGame;
use App\Models\Gift;
use App\Models\MenuItem;
use App\Models\ScheduleItem;
use App\Models\Task;
use App\Services\Catalog;
use App\Services\ImageService;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

/** Host-only planning space: run of show, food & drinks, games, gifts, to-dos. Nothing photo-related lives here. */
class PlanController extends ApiController
{
    public function show(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $this->seed($event);
        return $this->payload($event->fresh());
    }

    /** Who the games and gifts are for, and the return-gift budget. */
    public function settings(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate([
            'audience' => ['sometimes', 'nullable', 'in:kids,teens,adults,family'],
            'gift_budget' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:10000000'],
            'currency' => ['sometimes', Rule::in(array_column(Catalog::get('currencies', []), 'code'))],
        ], ['gift_budget.min' => 'Budget should be more than zero.']);
        $event->update($d);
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
            $g = str_starts_with($d['game_id'], 'c')
                ? (($c = $event->customGames()->find((int) substr($d['game_id'], 1))) ? ['id' => 'c'.$c->id, 'name' => $c->name, 'mins' => $c->mins] : null)
                : Catalog::game($d['game_id']);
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

    /* ---- The host's own games ---- */
    public function addGame(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $g = $event->customGames()->create($this->gameRules($r));
        return response()->json($this->customGame($g), 201);
    }

    public function updateGame(Request $r, Event $event, EventGame $item)
    {
        $this->owns($r, $event, $item);
        $item->update($this->gameRules($r));
        $event->scheduleItems()->where('game_id', 'c'.$item->id)->update(['title' => $item->name]);
        return $this->customGame($item);
    }

    public function deleteGame(Request $r, Event $event, EventGame $item)
    {
        $this->owns($r, $event, $item);
        $event->scheduleItems()->where('game_id', 'c'.$item->id)->delete();
        $item->delete();
        return response()->noContent();
    }

    private function gameRules(Request $r): array
    {
        $d = $r->validate([
            'name' => ['required', 'string', 'max:80'],
            'details' => ['nullable', 'string', 'max:4000'],
            'link' => ['nullable', 'string', 'max:500'],
            'mins' => ['nullable', 'integer', 'between:1,240'],
        ], ['name.required' => 'Give the game a name.']);
        $link = trim((string) ($d['link'] ?? ''));
        if ($link !== '' && ! preg_match('#^https?://#i', $link)) $link = 'https://'.$link;
        if ($link !== '' && ! filter_var($link, FILTER_VALIDATE_URL)) {
            throw \Illuminate\Validation\ValidationException::withMessages(['link' => 'That link doesn\'t look right. Paste the full web address.']);
        }
        return ['name' => trim($d['name']), 'details' => trim((string) ($d['details'] ?? '')) ?: null, 'link' => $link ?: null, 'mins' => $d['mins'] ?? 15];
    }

    /* ---- Decor: the host's own photos and the decor they settled on ---- */
    public function addDecorPhoto(Request $r, Event $event, ImageService $img)
    {
        $this->hostOnly($r, $event);
        $r->validate(['file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp'], 'caption' => ['nullable', 'string', 'max:120']],
            ['file.mimes' => 'That file isn\'t a JPG, PNG or WebP picture.', 'file.max' => 'That picture is over 10 MB.', 'file.required' => 'Pick a picture first.']);
        $s = $img->store($r->file('file'), 'decor/'.$event->id);
        $p = $event->decorPhotos()->create(['original_path' => $s['original_path'], 'web_path' => $s['web_path'], 'thumb_path' => $s['thumb_path'], 'caption' => $r->input('caption')]);
        return response()->json($this->decorPhoto($p), 201);
    }

    public function deleteDecorPhoto(Request $r, Event $event, DecorPhoto $item, ImageService $img)
    {
        $this->owns($r, $event, $item);
        if (($event->decor_final['kind'] ?? null) === 'photo' && (int) ($event->decor_final['id'] ?? 0) === $item->id) $event->update(['decor_final' => null]);
        $img->delete($item->original_path, $item->web_path, $item->thumb_path);
        $item->delete();
        return response()->noContent();
    }

    /** Optional: mark one idea or photo as the decor that's been decided. Ticks "Decor finalised" on the basics list. */
    public function finalDecor(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate(['kind' => ['nullable', 'in:idea,photo'], 'id' => ['required_with:kind', 'nullable']]);
        if (empty($d['kind'])) {
            $event->update(['decor_final' => null]);
        } else {
            $ok = $d['kind'] === 'idea'
                ? collect(Catalog::get('decor', []))->contains('id', (string) $d['id'])
                : $event->decorPhotos()->whereKey((int) $d['id'])->exists();
            abort_unless($ok, 422, 'That decor isn\'t available.');
            $event->update(['decor_final' => ['kind' => $d['kind'], 'id' => $d['kind'] === 'idea' ? (string) $d['id'] : (int) $d['id']]]);
            $event->tasks()->where('key', 'decor')->update(['done' => true]);
        }
        return $this->payload($event->fresh());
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
            'key' => ['nullable', Rule::in(array_column(Catalog::get('basics', []), 'key'))],
        ], ['title.required' => 'Give the to-do a name.']);
        $d['title'] = trim($d['title']);
        abort_if($event->tasks()->where('done', false)->where('title', $d['title'])->exists(), 409, 'That\'s already on your to-dos.');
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
        // Events made before the basics list existed get it once. If the host deletes items, they stay deleted.
        if (! $e->basics_seeded) {
            foreach (Catalog::get('basics', []) as $b) {
                $e->tasks()->create(['phase' => 'before', 'key' => $b['key'], 'title' => $b['title'], 'assignee' => strtok($e->host->name, ' '), 'due_at' => $this->due($e, $b['due_offset_hours'])]);
            }
            $e->basics_seeded = true;
            $e->save();
        }
        if ($e->plan_seeded) return;
        foreach (Catalog::get('schedule_starter.'.$e->type, Catalog::get('schedule_starter.other')) as [$mins, $title]) {
            $e->scheduleItems()->create(['at' => $e->starts_at->copy()->addMinutes($mins), 'title' => $title]);
        }
        foreach (Catalog::get('menu_starter') as $section => $items) {
            foreach ($items as $i => $it) $e->menuItems()->create(['section' => $section, 'name' => $it['name'], 'tags' => $it['tags'], 'position' => $i]);
        }
        foreach (Catalog::get('checklist_starter') as $t) {
            if (isset($t['types']) && ! in_array($e->type, $t['types'], true)) continue;
            $e->tasks()->create(['phase' => $t['phase'], 'title' => $t['title'], 'assignee' => strtok($e->host->name, ' '), 'due_at' => $this->due($e, $t['due_offset_hours'])]);
        }
        // No return gifts are added for the host: the Gifts tab suggests ideas that fit the event and budget instead.
        $e->plan_seeded = true;
        $e->save();
    }

    /** A due date before the event, but never in the past for an event made at short notice. */
    private function due(Event $e, int $offsetHours): Carbon
    {
        $at = $e->starts_at->copy()->addHours($offsetHours);
        return $offsetHours < 0 && $at->isPast() && $e->starts_at->isFuture() ? now()->addHours(2)->min($e->starts_at) : $at;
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
            'settings' => ['audience' => $e->audience(), 'audience_picked' => (bool) $e->audience, 'type' => $e->type, 'gift_budget' => $e->gift_budget, 'currency' => $e->currency ?: 'INR'],
            'custom_games' => $e->customGames()->get()->map(fn ($g) => $this->customGame($g))->values(),
            'decor_photos' => $e->decorPhotos()->get()->map(fn ($p) => $this->decorPhoto($p))->values(),
            'decor_final' => $e->decor_final,
        ];
    }

    private function schedule(ScheduleItem $s): array { return ['id' => $s->id, 'at' => $s->at->toIso8601String(), 'title' => $s->title, 'minutes' => $s->minutes, 'game_id' => $s->game_id]; }
    private function menu(MenuItem $m): array { return ['id' => $m->id, 'section' => $m->section, 'name' => $m->name, 'tags' => $m->tags ?? []]; }
    private function task(Task $t): array { return ['id' => $t->id, 'phase' => $t->phase, 'title' => $t->title, 'assignee' => $t->assignee, 'due_at' => $t->due_at?->toIso8601String(), 'done' => $t->done, 'key' => $t->key, 'overdue' => ! $t->done && $t->due_at && $t->due_at->isPast()]; }
    private function customGame(EventGame $g): array { return ['id' => $g->id, 'game_id' => 'c'.$g->id, 'name' => $g->name, 'details' => $g->details, 'link' => $g->link, 'mins' => $g->mins]; }
    private function decorPhoto(DecorPhoto $p): array { return ['id' => $p->id, 'caption' => $p->caption, 'url' => Present::media('decor', $p->id), 'thumb' => Present::media('decor', $p->id, 'thumb')]; }
    private function gift(Gift $g): array { return ['id' => $g->id, 'kind' => $g->kind, 'name' => $g->name, 'qty' => $g->qty, 'cost' => $g->cost, 'from_name' => $g->from_name, 'thanked' => $g->thanked]; }
}
