<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Demo data shaped like the prototype: php artisan db:seed --class=DemoSeeder
 * Log in as riya@example.com / password123 (host) or ishita@example.com / password123 (guest).
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $pw = 'password123';
        $riya = User::create(['name' => 'Riya Kapoor', 'email' => 'riya@example.com', 'password' => $pw]);
        $guests = collect(['Ishita Rao', 'Kabir Mehta', 'Aarav Shah', 'Zoya Khan', 'Meher Gill', 'Dev Malhotra'])
            ->map(fn ($n) => User::create(['name' => $n, 'email' => Str::lower(Str::before($n, ' ')).'@example.com', 'password' => $pw]));
        [$ishita, $kabir, $aarav, $zoya, $meher] = $guests->all();

        $wedding = $this->event($riya, ['type' => 'wedding', 'name' => 'Riya & Kabir\'s Wedding', 'starts_at' => now()->addDays(12)->setTime(19, 0), 'venue_name' => 'The Leela Palace', 'venue_area' => 'Udaipur', 'theme' => 'desi-glam', 'cover' => ['h1' => 330, 'h2' => 20, 'emoji' => '💍'],
            'invite_design' => ['source' => 'ai', 'tpl' => 'royal', 'name' => 'Royal', 'hue' => 0, 'emoji' => '💍']]);
        foreach ([$ishita, $kabir, $aarav] as $g) $wedding->guests()->create(['user_id' => $g->id, 'contact' => $g->email, 'rsvp' => 'going', 'joined_at' => now()]);
        $wedding->guests()->create(['name' => 'Nani', 'contact' => '9876500001', 'rsvp' => 'maybe']);
        $wedding->guests()->create(['name' => 'Rohan', 'contact' => '9876500002']);
        $this->photos($wedding, [$riya, $ishita, $kabir], 9);

        $birthday = $this->event($riya, ['type' => 'birthday', 'name' => 'Aanya turns 25 🎂', 'starts_at' => now()->subDays(20)->setTime(20, 0), 'venue_name' => 'Soho House', 'venue_area' => 'Juhu, Mumbai', 'theme' => 'y2k', 'cover' => ['h1' => 280, 'h2' => 200, 'emoji' => '🎂']]);
        foreach ([$ishita, $zoya, $aarav] as $g) $birthday->guests()->create(['user_id' => $g->id, 'contact' => $g->email, 'rsvp' => 'going', 'joined_at' => now()]);
        $this->photos($birthday, [$riya, $ishita, $zoya, $aarav], 14);

        $diwali = $this->event($zoya, ['type' => 'party', 'name' => 'Diwali Night at Zoya\'s', 'starts_at' => now()->subHour(), 'venue_name' => 'Zoya\'s terrace', 'venue_area' => 'Bandra West, Mumbai', 'cover' => ['h1' => 30, 'h2' => 300, 'emoji' => '🪔']]);
        $diwali->guests()->create(['user_id' => $riya->id, 'contact' => $riya->email]);
        foreach ([$ishita, $meher] as $g) $diwali->guests()->create(['user_id' => $g->id, 'contact' => $g->email, 'rsvp' => 'going', 'joined_at' => now()]);
        $this->photos($diwali, [$zoya, $ishita, $meher], 6);

        $sangeet = $this->event($meher, ['type' => 'wedding', 'name' => 'Meher & Dev\'s Sangeet', 'starts_at' => now()->subHours(3), 'venue_name' => 'Farmhouse 27', 'venue_area' => 'Chhatarpur, Delhi', 'cover' => ['h1' => 300, 'h2' => 40, 'emoji' => '💃'], 'reveal_at' => now()->addHours(20)]);
        $sangeet->guests()->create(['user_id' => $riya->id, 'contact' => $riya->email, 'rsvp' => 'going', 'joined_at' => now()]);
        $this->photos($sangeet, [$meher, $riya], 5);

        $riya->forceFill(['planner_status' => 'trial', 'planner_ends_at' => now()->addDays(3)])->save();
        $this->event($riya, ['type' => 'wedding', 'name' => 'Mehta–Shah Sangeet', 'starts_at' => now()->addDays(40)->setTime(18, 30), 'is_client' => true, 'client_name' => 'Mehta family', 'cover' => ['h1' => 160, 'h2' => 210, 'emoji' => '🎶']]);
    }

    private function event(User $host, array $a): Event
    {
        $e = new Event($a);
        $e->host_id = $host->id;
        $e->invite_title = $a['name'];
        $e->save();
        return $e;
    }

    /** Coloured placeholder "photos" drawn with GD, stored like real uploads. */
    private function photos(Event $e, array $by, int $n): void
    {
        $disk = Storage::disk(config('afterparty.uploads.disk'));
        $emoji = ['💃', '🥂', '🎉', '📸', '🌸', '🎶', '✨', '🪔'];
        for ($i = 0; $i < $n; $i++) {
            $u = $by[$i % count($by)];
            $w = 1200; $h = $i % 3 ? 1500 : 900;
            $img = imagecreatetruecolor($w, $h);
            [$r, $g, $b] = $this->hsl(($e->id * 47 + $i * 37) % 360);
            imagefill($img, 0, 0, imagecolorallocate($img, $r, $g, $b));
            $light = imagecolorallocatealpha($img, 255, 255, 255, 80);
            imagefilledellipse($img, (int) ($w * 0.3), (int) ($h * 0.3), 700, 700, $light);
            imagestring($img, 5, 40, $h - 60, $e->name.' #'.($i + 1), imagecolorallocate($img, 255, 255, 255));
            $base = 'events/'.$e->id.'/'.Str::ulid();
            foreach (['' => 1200, '_web' => 1200, '_thumb' => 480] as $suffix => $max) {
                $s = $max / $w;
                $dst = imagescale($img, (int) ($w * $s), (int) ($h * $s));
                ob_start(); imagejpeg($dst, null, 80); $disk->put($base.$suffix.'.jpg', ob_get_clean());
            }
            $e->photos()->create(['user_id' => $u->id, 'original_path' => $base.'.jpg', 'web_path' => $base.'_web.jpg', 'thumb_path' => $base.'_thumb.jpg', 'width' => $w, 'height' => $h, 'bytes' => 250000, 'privacy' => $i === 2 ? 'only_me' : 'everyone']);
        }
    }

    private function hsl(int $h): array
    {
        $c = 0.6; $x = $c * (1 - abs(fmod($h / 60, 2) - 1)); $m = 0.25;
        [$r, $g, $b] = match (intdiv($h, 60)) { 0 => [$c, $x, 0], 1 => [$x, $c, 0], 2 => [0, $c, $x], 3 => [0, $x, $c], 4 => [$x, 0, $c], default => [$c, 0, $x] };
        return [(int) (($r + $m) * 255), (int) (($g + $m) * 255), (int) (($b + $m) * 255)];
    }
}
