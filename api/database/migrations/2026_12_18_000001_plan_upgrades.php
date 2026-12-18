<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Games for the right age group, the host's own games, gift budget, decor photos and a picked decor, the basics checklist. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $t) {
            $t->string('audience', 8)->nullable();          // kids | teens | adults | family; null = worked out from type and age
            $t->unsignedInteger('gift_budget')->nullable(); // per return gift, in `currency`
            $t->string('currency', 3)->default('INR');
            $t->json('decor_final')->nullable();            // {kind:'idea', id} | {kind:'photo', id}
            $t->boolean('basics_seeded')->default(false);
        });
        Schema::table('tasks', function (Blueprint $t) {
            $t->string('key', 16)->nullable(); // set on the basics checklist (venue, caterer, decorator, food, decor)
        });
        Schema::create('event_games', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->string('name', 80);
            $t->text('details')->nullable();
            $t->string('link', 500)->nullable();
            $t->unsignedSmallInteger('mins')->default(15);
            $t->timestamps();
        });
        Schema::create('decor_photos', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->string('original_path');
            $t->string('web_path')->nullable();
            $t->string('thumb_path')->nullable();
            $t->string('caption', 120)->nullable();
            $t->timestamps();
        });
        // The old starter list put Diwali gifts on every event. Take them off events where they don't fit.
        $ids = DB::table('events')->whereIn('type', ['birthday', 'other'])->pluck('id');
        DB::table('gifts')->whereIn('event_id', $ids)->where('kind', 'return')->whereIn('name', ['Mini mithai box', 'Personalised diya'])->delete();
    }

    public function down(): void
    {
        Schema::dropIfExists('decor_photos');
        Schema::dropIfExists('event_games');
        Schema::table('tasks', fn (Blueprint $t) => $t->dropColumn('key'));
        Schema::table('events', fn (Blueprint $t) => $t->dropColumn(['audience', 'gift_budget', 'currency', 'decor_final', 'basics_seeded']));
    }
};
