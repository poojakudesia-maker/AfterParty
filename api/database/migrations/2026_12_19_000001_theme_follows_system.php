<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** The app follows the phone's or browser's light/dark setting unless the user picks one. Dark was only ever the default, so everyone moves to "system". */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->string('theme', 8)->default('system')->change());
        DB::table('users')->where('theme', 'dark')->update(['theme' => 'system']);
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->string('theme', 8)->default('dark')->change());
        DB::table('users')->where('theme', 'system')->update(['theme' => 'dark']);
    }
};
