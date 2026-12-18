<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Photo;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Streams files from private storage. Links are signed and short-lived (issued only to people allowed to see them),
 * so <Image> components can load them without an auth header and nothing sits in public_html.
 */
class MediaController extends Controller
{
    public function __invoke(Request $r, string $kind, int $id, string $variant = 'file')
    {
        $path = match ($kind) {
            'photo' => (function () use ($id, $variant) {
                $p = Photo::findOrFail($id);
                return match ($variant) { 'thumb' => $p->thumb_path, 'original' => $p->original_path, default => $p->web_path } ?? $p->original_path;
            })(),
            'avatar' => User::findOrFail($id)->avatar_path,
            'cover' => Event::findOrFail($id)->cover['path'] ?? null,
            'invite' => Event::findOrFail($id)->invite_design['path'] ?? null,
            'decor' => (function () use ($id, $variant) {
                $p = \App\Models\DecorPhoto::findOrFail($id);
                return ($variant === 'thumb' ? $p->thumb_path : $p->web_path) ?? $p->original_path;
            })(),
            default => null,
        };
        $disk = Storage::disk(config('afterparty.uploads.disk'));
        abort_unless($path && $disk->exists($path), 404);
        $headers = ['Cache-Control' => 'private, max-age=3600'];
        if ($r->boolean('download')) {
            return $disk->download($path, 'afterparty-'.$kind.'-'.$id.'.'.pathinfo($path, PATHINFO_EXTENSION), $headers);
        }
        return $disk->response($path, null, $headers);
    }
}
