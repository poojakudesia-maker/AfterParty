<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Task extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array { return ['due_at' => 'datetime', 'done' => 'boolean']; }

    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
}
