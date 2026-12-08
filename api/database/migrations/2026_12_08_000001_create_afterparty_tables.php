<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('avatar_path')->nullable();
            $t->string('default_privacy', 16)->default('everyone'); // everyone | only_me
            $t->string('theme', 8)->default('dark');
            $t->json('notify')->nullable();
            $t->string('planner_status', 16)->default('none'); // none | trial | active | expired
            $t->timestamp('planner_ends_at')->nullable();
            $t->unsignedTinyInteger('failed_logins')->default(0);
            $t->timestamp('locked_until')->nullable();
        });

        Schema::create('events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('host_id')->constrained('users')->cascadeOnDelete();
            $t->string('type', 16); // wedding | birthday | party | other
            $t->string('name', 80);
            $t->dateTime('starts_at');
            $t->dateTime('ends_at')->nullable();
            $t->string('venue_name', 120)->nullable();
            $t->string('venue_area', 120)->nullable();
            $t->string('theme', 24)->nullable();
            $t->json('cover')->nullable(); // {h1,h2,emoji} or {path}
            $t->string('plan', 16)->default('free'); // free | party | wedding
            $t->boolean('archived')->default(false);
            $t->boolean('is_client')->default(false);
            $t->string('client_name', 80)->nullable();
            $t->string('invite_token', 32)->unique();
            $t->string('invite_title', 80)->nullable();
            $t->text('invite_message')->nullable();
            $t->json('invite_design')->nullable(); // {source:'ai', tpl, hue, emoji, name} | {source:'upload', path}
            $t->unsignedInteger('invites_sent')->default(0);
            $t->dateTime('reveal_at')->nullable();
            $t->dateTime('reveal_changed_at')->nullable();
            $t->boolean('plan_seeded')->default(false);
            $t->timestamps();
            $t->index(['host_id', 'starts_at']);
        });

        Schema::create('event_guests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('name', 80)->nullable();
            $t->string('contact', 120)->nullable(); // phone or email the host typed
            $t->string('rsvp', 8)->nullable(); // going | maybe | no
            $t->timestamp('joined_at')->nullable();
            $t->timestamps();
            $t->unique(['event_id', 'user_id']);
            $t->index(['event_id', 'contact']);
        });

        Schema::create('photos', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('kind', 8)->default('photo'); // photo | video
            $t->string('original_path');
            $t->string('web_path')->nullable();   // resized, max 2048px
            $t->string('thumb_path')->nullable(); // 480px
            $t->unsignedInteger('width')->nullable();
            $t->unsignedInteger('height')->nullable();
            $t->unsignedBigInteger('bytes')->default(0);
            $t->string('privacy', 16)->default('everyone');
            $t->timestamp('taken_at')->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['event_id', 'created_at']);
        });

        Schema::create('photo_favourites', function (Blueprint $t) {
            $t->foreignId('photo_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->timestamps();
            $t->primary(['photo_id', 'user_id']);
        });

        Schema::create('photo_reactions', function (Blueprint $t) {
            $t->foreignId('photo_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('emoji', 16);
            $t->timestamps();
            $t->primary(['photo_id', 'user_id']);
        });

        Schema::create('photo_reports', function (Blueprint $t) {
            $t->id();
            $t->foreignId('photo_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('reason', 120);
            $t->timestamps();
        });

        Schema::create('schedule_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->dateTime('at');
            $t->string('title', 120);
            $t->unsignedSmallInteger('minutes')->default(0);
            $t->string('game_id', 16)->nullable();
            $t->timestamps();
        });

        Schema::create('menu_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->string('section', 16); // snacks mains desserts mocktails bar hot
            $t->string('name', 80);
            $t->json('tags')->nullable();
            $t->unsignedSmallInteger('position')->default(0);
            $t->timestamps();
        });

        Schema::create('tasks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->string('phase', 8); // before during after
            $t->string('title', 120);
            $t->string('assignee', 60)->nullable();
            $t->dateTime('due_at')->nullable();
            $t->boolean('done')->default(false);
            $t->timestamps();
        });

        Schema::create('gifts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->string('kind', 10); // return | received
            $t->string('name', 80);          // the gift
            $t->unsignedInteger('qty')->nullable();
            $t->unsignedInteger('cost')->nullable(); // rupees each
            $t->string('from_name', 80)->nullable();
            $t->boolean('thanked')->default(false);
            $t->timestamps();
        });

        Schema::create('reels', function (Blueprint $t) {
            $t->id();
            $t->foreignId('event_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('layout', 16);
            $t->string('track', 8);
            $t->json('hashtags')->nullable();
            $t->json('photo_ids');
            $t->boolean('watermark')->default(true);
            $t->timestamps();
        });

        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('event_id')->nullable()->constrained()->nullOnDelete();
            $t->string('product', 16); // party | wedding | planner
            $t->unsignedInteger('amount_paise');
            $t->string('provider', 16); // razorpay | fake
            $t->string('order_id', 64)->unique();
            $t->string('payment_id', 64)->nullable();
            $t->string('status', 12)->default('created'); // created | paid | failed
            $t->timestamps();
        });

        Schema::create('push_tokens', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('token', 191)->unique();
            $t->timestamps();
        });

        Schema::create('notifications_sent', function (Blueprint $t) {
            $t->id();
            $t->string('key', 120)->unique(); // e.g. reveal:12 so cron never sends twice
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['notifications_sent', 'push_tokens', 'payments', 'reels', 'gifts', 'tasks', 'menu_items', 'schedule_items', 'photo_reports', 'photo_reactions', 'photo_favourites', 'photos', 'event_guests', 'events'] as $table) {
            Schema::dropIfExists($table);
        }
        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn(['avatar_path', 'default_privacy', 'theme', 'notify', 'planner_status', 'planner_ends_at', 'failed_logins', 'locked_until']);
        });
    }
};
