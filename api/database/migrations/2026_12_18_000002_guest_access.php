<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Guests can RSVP with a name and phone number. They make a full account (email + password) to upload photos. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->boolean('is_guest')->default(false);
            $t->string('phone', 20)->nullable()->index();
            $t->string('email')->nullable()->change();
            $t->string('password')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['is_guest', 'phone']));
    }
};
