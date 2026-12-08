<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Gift extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array { return ['thanked' => 'boolean']; }

    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
}
