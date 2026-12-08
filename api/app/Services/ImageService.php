<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Stores an upload and makes a resized web copy and a thumbnail with GD (available on almost every shared host).
 * Done inside the request: shared hosting has no queue worker.
 */
class ImageService
{
    public function disk() { return Storage::disk(config('afterparty.uploads.disk')); }

    /** @return array{original_path:string, web_path:?string, thumb_path:?string, width:?int, height:?int, bytes:int, kind:string} */
    public function store(UploadedFile $file, string $folder): array
    {
        $isVideo = str_starts_with((string) $file->getMimeType(), 'video/');
        $ext = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'bin');
        $base = $folder.'/'.Str::ulid();
        $original = $base.'.'.$ext;
        $this->disk()->putFileAs(dirname($original), $file, basename($original));

        $out = ['original_path' => $original, 'web_path' => null, 'thumb_path' => null, 'width' => null, 'height' => null, 'bytes' => (int) $file->getSize(), 'kind' => $isVideo ? 'video' : 'photo'];
        if ($isVideo) return $out;

        $src = $this->load($file->getRealPath());
        $src = $this->orient($src, $file->getRealPath());
        $out['width'] = imagesx($src);
        $out['height'] = imagesy($src);
        $out['web_path'] = $base.'_web.jpg';
        $out['thumb_path'] = $base.'_thumb.jpg';
        $this->disk()->put($out['web_path'], $this->jpeg($this->fit($src, config('afterparty.uploads.web_max_px'))));
        $this->disk()->put($out['thumb_path'], $this->jpeg($this->fit($src, config('afterparty.uploads.thumb_px')), 75));
        imagedestroy($src);
        return $out;
    }

    public function delete(?string ...$paths): void
    {
        $this->disk()->delete(array_values(array_filter($paths)));
    }

    private function load(string $path)
    {
        $info = @getimagesize($path);
        if (! $info) throw new RuntimeException('Not an image we can read.');
        $img = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            IMAGETYPE_WEBP => @imagecreatefromwebp($path),
            IMAGETYPE_GIF => @imagecreatefromgif($path),
            default => false,
        };
        if (! $img) throw new RuntimeException('Not an image we can read.');
        return $img;
    }

    /** Phone cameras store rotation in EXIF; bake it in so thumbnails aren't sideways. */
    private function orient($img, string $path)
    {
        if (! function_exists('exif_read_data')) return $img;
        $exif = @exif_read_data($path);
        $angle = match ((int) ($exif['Orientation'] ?? 1)) { 3 => 180, 6 => -90, 8 => 90, default => 0 };
        if ($angle) {
            $rot = imagerotate($img, $angle, 0);
            imagedestroy($img);
            return $rot;
        }
        return $img;
    }

    private function fit($src, int $max)
    {
        $w = imagesx($src); $h = imagesy($src);
        $scale = min(1, $max / max($w, $h));
        $nw = max(1, (int) round($w * $scale)); $nh = max(1, (int) round($h * $scale));
        $dst = imagecreatetruecolor($nw, $nh);
        imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255)); // flatten PNG transparency
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
        return $dst;
    }

    private function jpeg($img, ?int $q = null): string
    {
        ob_start();
        imageinterlace($img, true);
        imagejpeg($img, null, $q ?? config('afterparty.uploads.jpeg_quality'));
        imagedestroy($img);
        return ob_get_clean();
    }
}
