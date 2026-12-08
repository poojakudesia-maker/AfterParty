<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PushToken extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array { return []; }

    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
}
