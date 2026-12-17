<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Services\Catalog;
use App\Services\ImageService;
use App\Support\Present;
use Illuminate\Http\Request;

class InviteController extends ApiController
{
    /**
     * The design library for one vibe theme (10 per theme, 60 in all). The event's own theme is the default.
     * Kept for older app versions; the current app reads the whole library from /catalog.
     */
    public function generate(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $theme = $r->validate(['theme' => ['nullable', 'string', 'max:40']])['theme'] ?? $event->theme;
        $all = collect(Catalog::get('invite_templates'));
        $list = $all->where('theme', $theme)->values();
        if ($list->isEmpty()) $list = $all->values();
        return ['data' => $list->map(fn ($t) => ['source' => 'template', 'tpl' => $t['id'], 'name' => $t['name']])];
    }

    public function chooseDesign(Request $r, Event $event, ImageService $img)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate([
            'source' => ['required', 'in:template'],
            'tpl' => ['required', \Illuminate\Validation\Rule::in(collect(Catalog::get('invite_templates'))->pluck('id'))],
        ]);
        // The name comes from the library, not the client.
        $d['name'] = collect(Catalog::get('invite_templates'))->firstWhere('id', $d['tpl'])['name'];
        $img->delete($event->invite_design['path'] ?? null);
        $event->invite_design = $d;
        $event->save();
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }

    /** Upload your own design. HEIC is refused with a clear message: GD can't read it, and the app converts to JPEG first. */
    public function uploadDesign(Request $r, Event $event, ImageService $img)
    {
        $this->hostOnly($r, $event);
        $r->validate(['file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp']], [
            'file.mimes' => 'Use a JPG or PNG. HEIC photos from iPhone need converting first.',
            'file.max' => 'That file is over 10 MB. Pick a smaller one.',
        ]);
        $stored = $img->store($r->file('file'), 'invites/'.$event->id);
        $img->delete($stored['original_path'], $stored['thumb_path'], $event->invite_design['path'] ?? null);
        $event->invite_design = ['source' => 'upload', 'path' => $stored['web_path']];
        $event->save();
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }

    public function update(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate(['title' => ['required', 'string', 'max:80'], 'message' => ['required', 'string', 'max:600']], [
            'title.required' => 'Add a title.', 'message.required' => 'Add a message.',
        ]);
        $event->update(['invite_title' => $d['title'], 'invite_message' => $d['message']]);
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }

    /** Called after the share sheet. Sharing closes once the event starts. */
    public function shared(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        if (! $event->invite_design) return response()->json(['message' => 'Choose an invite design first.'], 409);
        if (! $event->inviteSharingOpen()) return response()->json(['message' => 'This event has started, so invites can\'t be shared any more.'], 409);
        $event->increment('invites_sent', max(1, min(500, (int) $r->input('count', 1))));
        return Present::event($event->fresh(['guests.user', 'host']), $r->user());
    }
}
