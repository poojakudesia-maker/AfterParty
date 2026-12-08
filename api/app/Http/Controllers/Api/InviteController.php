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
     * Four invite designs. The POC builds them from templates, a hue and an emoji picked to match the vibe words.
     * Swap this method for a call to an image model later; the app only needs {source:'ai', tpl, hue, emoji, name}.
     */
    public function generate(Request $r, Event $event)
    {
        $this->hostOnly($r, $event);
        $vibe = strtolower((string) ($r->validate(['vibe' => ['nullable', 'string', 'max:120']])['vibe'] ?? ''));
        $tpls = collect(Catalog::get('invite_templates'));
        $hints = ['gold' => 'royal', 'royal' => 'royal', 'neon' => 'neon', 'disco' => 'neon', 'club' => 'neon', 'minimal' => 'minimal', 'clean' => 'minimal', 'bollywood' => 'filmy', 'filmy' => 'filmy', 'beach' => 'sunset', 'sunset' => 'sunset', 'marigold' => 'marigold', 'haldi' => 'marigold', 'mehendi' => 'marigold'];
        $first = collect($hints)->first(fn ($tpl, $word) => str_contains($vibe, $word));
        $picked = $tpls->shuffle()->sortByDesc(fn ($t) => $t['id'] === $first)->take(4)->values();
        $emoji = ['wedding' => ['💍', '🌸', '🪔', '💐'], 'birthday' => ['🎂', '🎈', '🥳', '✨'], 'party' => ['🎉', '🪩', '🥂', '🪔'], 'other' => ['✨', '🎊', '🌼', '🫶']][$event->type];
        return ['data' => $picked->map(fn ($t, $i) => [
            'source' => 'ai', 'tpl' => $t['id'], 'name' => $t['name'], 'hue' => random_int(0, 11) * 30, 'emoji' => $emoji[$i % 4],
        ])];
    }

    public function chooseDesign(Request $r, Event $event, ImageService $img)
    {
        $this->hostOnly($r, $event);
        $d = $r->validate([
            'source' => ['required', 'in:ai'],
            'tpl' => ['required', 'in:'.collect(Catalog::get('invite_templates'))->pluck('id')->join(',')],
            'name' => ['required', 'string', 'max:40'],
            'hue' => ['required', 'integer', 'between:0,360'],
            'emoji' => ['required', 'string', 'max:16'],
        ]);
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
