<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\Photo;
use App\Services\ImageService;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class MeController extends ApiController
{
    public function show(Request $r) { return Present::user($r->user(), true); }

    public function update(Request $r)
    {
        $data = $r->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:60'],
            'default_privacy' => ['sometimes', 'in:everyone,only_me'],
            'theme' => ['sometimes', 'in:system,dark,light'],
            'notify' => ['sometimes', 'array'],
            'notify.*' => ['boolean'],
        ]);
        if (isset($data['notify'])) $data['notify'] = array_intersect_key($data['notify'], array_flip(['uploads', 'reveal', 'rsvps', 'reminders'])) + $r->user()->notifyPrefs();
        $r->user()->update($data);
        return Present::user($r->user()->fresh(), true);
    }

    public function avatar(Request $r, ImageService $img)
    {
        $r->validate(['file' => ['required', 'image', 'max:8192']]);
        $u = $r->user();
        $stored = $img->store($r->file('file'), 'avatars/'.$u->id);
        $img->delete($stored['original_path'], $stored['web_path']);
        if ($u->avatar_path) $img->delete($u->avatar_path);
        $u->avatar_path = $stored['thumb_path'];
        $u->save();
        return Present::user($u, true);
    }

    public function pushToken(Request $r)
    {
        $r->validate(['token' => ['required', 'string', 'max:191']]);
        $r->user()->pushTokens()->updateOrCreate(['token' => $r->token], []);
        return response()->noContent();
    }

    /** Data export: everything we hold about the user, as JSON. */
    public function export(Request $r)
    {
        $u = $r->user();
        return response()->json([
            'exported_at' => now()->toIso8601String(),
            'account' => Present::user($u, true) + ['created_at' => $u->created_at],
            'events_hosted' => Event::where('host_id', $u->id)->get(['id', 'name', 'type', 'starts_at', 'venue_name', 'venue_area', 'plan']),
            'events_joined' => $u->hasMany(\App\Models\EventGuest::class)->with('event:id,name,starts_at')->get()->map(fn ($g) => ['event' => $g->event?->name, 'rsvp' => $g->rsvp]),
            'photos' => Photo::where('user_id', $u->id)->get(['id', 'event_id', 'kind', 'privacy', 'bytes', 'created_at']),
        ], 200, ['Content-Disposition' => 'attachment; filename="photodump-export.json"']);
    }

    /** Typed confirmation + password. Removes hosted events, photos and files. */
    public function destroy(Request $r, ImageService $img)
    {
        $u = $r->user();
        // Guests who RSVP'd with a phone number have no password; typing DELETE is their confirmation.
        $r->validate(['password' => [$u->is_guest ? 'nullable' : 'required'], 'confirm' => ['required', 'in:DELETE']], ['confirm.in' => 'Type DELETE to confirm.']);
        if (! $u->is_guest && ! Hash::check($r->password, $u->password)) throw ValidationException::withMessages(['password' => 'That password isn\'t right.']);
        Photo::withTrashed()->where('user_id', $u->id)->orWhereIn('event_id', Event::where('host_id', $u->id)->pluck('id'))->get()
            ->each(fn ($p) => $img->delete($p->original_path, $p->web_path, $p->thumb_path));
        $img->delete($u->avatar_path);
        $u->tokens()->delete();
        $u->delete();
        return response()->noContent();
    }
}
