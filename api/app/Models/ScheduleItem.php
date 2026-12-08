<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScheduleItem extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array { return ['at' => 'datetime']; }

    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
}
