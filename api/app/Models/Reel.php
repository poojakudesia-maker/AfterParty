<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reel extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array { return ['hashtags' => 'array', 'photo_ids' => 'array', 'watermark' => 'boolean']; }

    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
}
