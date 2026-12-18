<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AfterPartyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    private function makeEvent(User $host, array $attrs = []): Event
    {
        Sanctum::actingAs($host);
        $id = $this->postJson('/api/events', $attrs + ['type' => 'wedding', 'name' => 'Riya & Kabir', 'starts_at' => now()->addDays(10)->toIso8601String(), 'venue_name' => 'The Leela', 'venue_area' => 'Udaipur'])
            ->assertCreated()->json('id');
        return Event::find($id);
    }

    private function joinAs(User $u, Event $e, string $rsvp = 'going'): void
    {
        Sanctum::actingAs($u);
        $this->postJson('/api/join/'.$e->invite_token.'/rsvp', ['rsvp' => $rsvp])->assertOk();
    }

    public function test_register_login_lockout_and_me(): void
    {
        $this->postJson('/api/auth/register', ['name' => 'Riya Shah', 'email' => 'Riya@Example.com', 'password' => 'secret123'])
            ->assertCreated()->assertJsonPath('user.email', 'riya@example.com')->assertJsonStructure(['token']);
        $this->postJson('/api/auth/register', ['name' => 'Riya', 'email' => 'riya@example.com', 'password' => 'secret123'])->assertStatus(422)->assertJsonValidationErrors('email');

        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'riya@example.com', 'password' => 'wrong'])->assertStatus(422);
        }
        $this->postJson('/api/auth/login', ['email' => 'riya@example.com', 'password' => 'wrong'])->assertStatus(422)->assertJsonPath('errors.password.0', 'Too many tries. Try again in 30 seconds.');
        $this->postJson('/api/auth/login', ['email' => 'riya@example.com', 'password' => 'secret123'])->assertStatus(429);

        $this->travel(31)->seconds();
        $token = $this->postJson('/api/auth/login', ['email' => 'riya@example.com', 'password' => 'secret123'])->assertOk()->json('token');
        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('planner.status', 'none');
    }

    public function test_home_only_shows_my_and_invited_events(): void
    {
        [$host, $guest, $stranger] = User::factory()->count(3)->create();
        $e = $this->makeEvent($host);
        $this->makeEvent($stranger, ['name' => 'Someone else']);
        $this->joinAs($guest, $e);
        Sanctum::actingAs($guest);
        $this->getJson('/api/events')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.role', 'guest')->assertJsonPath('data.0.my_rsvp', 'going');
        Sanctum::actingAs($host);
        $this->getJson('/api/events')->assertJsonCount(1, 'data')->assertJsonPath('data.0.role', 'host');
        Sanctum::actingAs($stranger);
        $this->getJson('/api/events/'.$e->id)->assertForbidden();
    }

    public function test_guest_limit_duplicates_and_add_first_n(): void
    {
        $host = User::factory()->create();
        $e = $this->makeEvent($host);
        $this->postJson("/api/events/{$e->id}/guests", ['guests' => [['name' => 'A', 'contact' => '+91 98765 43210'], ['name' => 'A again', 'contact' => '9876543210']]])
            ->assertCreated()->assertJsonCount(1, 'added')->assertJsonPath('duplicates.0', '9876543210');
        $many = collect(range(1, 55))->map(fn ($i) => ['name' => "G$i", 'contact' => '90000000'.str_pad($i, 2, '0', STR_PAD_LEFT)])->all();
        $this->postJson("/api/events/{$e->id}/guests", ['guests' => $many])->assertStatus(402)->assertJsonPath('paywall', 'guests')->assertJsonPath('room', 49);
        $this->postJson("/api/events/{$e->id}/guests", ['guests' => $many, 'add_first_n' => true])->assertCreated()->assertJsonCount(49, 'added')->assertJsonPath('skipped_over_limit', 6);
    }

    public function test_invite_design_required_and_sharing_closes_at_start(): void
    {
        $host = User::factory()->create();
        $e = $this->makeEvent($host);
        $this->getJson("/api/events/{$e->id}")->assertJsonPath('invite.design', null)->assertJsonPath('invite.sharing_open', false);
        $this->postJson("/api/events/{$e->id}/invite/shared")->assertStatus(409);
        $designs = $this->postJson("/api/events/{$e->id}/invite/designs", ['theme' => 'bollywood'])->assertOk()->assertJsonCount(10, 'data')->json('data');
        $this->assertSame('bollywood-01', $designs[0]['tpl']);
        $this->putJson("/api/events/{$e->id}/invite/design", ['source' => 'template', 'tpl' => 'not-a-design'])->assertStatus(422);
        $this->putJson("/api/events/{$e->id}/invite/design", ['source' => 'template', 'tpl' => 'beach-04', 'name' => 'ignored'])->assertOk()
            ->assertJsonPath('invite.sharing_open', true)->assertJsonPath('invite.design.name', 'Postcard');
        $this->postJson("/api/events/{$e->id}/invite/design/upload", ['file' => UploadedFile::fake()->create('invite.heic', 100, 'image/heic')])->assertStatus(422);
        $this->postJson("/api/events/{$e->id}/invite/design/upload", ['file' => UploadedFile::fake()->image('invite.jpg', 800, 1000)])->assertOk()->assertJsonPath('invite.design.source', 'upload');
        $this->postJson("/api/events/{$e->id}/invite/shared", ['count' => 3])->assertOk()->assertJsonPath('invite.sent', 3);
        $this->travel(10)->days();
        $this->postJson("/api/events/{$e->id}/invite/shared")->assertStatus(409);
    }

    public function test_join_preview_logged_out_and_expired_link(): void
    {
        $host = User::factory()->create(['name' => 'Riya Shah']);
        $e = $this->makeEvent($host);
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/join/'.$e->invite_token)->assertOk()->assertJsonPath('host.name', 'Riya Shah')->assertJsonPath('my_rsvp', null);
        $this->getJson('/api/join/nope')->assertNotFound();
        $this->postJson('/api/join/'.$e->invite_token.'/rsvp', ['rsvp' => 'going'])->assertUnauthorized();
        $e->update(['archived' => true]);
        $this->getJson('/api/join/'.$e->invite_token)->assertStatus(410)->assertJsonPath('expired', true);
    }

    public function test_upload_privacy_reveal_and_paywall_for_originals(): void
    {
        [$host, $g1, $g2] = User::factory()->count(3)->create();
        $e = $this->makeEvent($host);
        $this->joinAs($g1, $e); $this->joinAs($g2, $e);

        Sanctum::actingAs($g1);
        $pub = $this->post("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->image('a.jpg', 3000, 2000)], ['Accept' => 'application/json'])->assertCreated()->json();
        $this->assertSame(3000, $pub['width']);
        $priv = $this->post("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->image('b.png', 400, 400), 'privacy' => 'only_me'], ['Accept' => 'application/json'])->assertCreated()->json('id');
        $this->get($pub['thumb_url'])->assertOk();

        Sanctum::actingAs($g2);
        $this->getJson("/api/events/{$e->id}/photos")->assertJsonCount(1, 'data');
        $this->getJson("/api/photos/$priv")->assertNotFound();
        $this->getJson("/api/photos/{$pub['id']}/download?quality=original")->assertStatus(402)->assertJsonPath('paywall', 'originals');
        $this->getJson("/api/photos/{$pub['id']}/download")->assertOk();
        $this->postJson("/api/photos/{$pub['id']}/favourite")->assertJsonPath('favourite', true);
        $this->postJson("/api/photos/{$pub['id']}/react", ['emoji' => '🔥'])->assertJsonPath('reactions.🔥', 1);
        $this->postJson("/api/photos/{$pub['id']}/report", ['reason' => 'Spam'])->assertCreated();

        Sanctum::actingAs($host);
        $this->putJson("/api/events/{$e->id}/reveal", ['at' => now()->addHour()->toIso8601String()])->assertJsonPath('locked', true);
        Sanctum::actingAs($g2);
        $this->getJson("/api/events/{$e->id}/photos")->assertJsonCount(0, 'data')->assertJsonPath('reveal.hidden_count', 1);
        $this->getJson("/api/events/{$e->id}/recap")->assertJsonPath('locked', true);
        $this->postJson("/api/events/{$e->id}/reels", ['layout' => 'grid', 'track' => 'm1', 'photo_ids' => [$pub['id']]])->assertStatus(409);
        Sanctum::actingAs($host);
        $this->putJson("/api/events/{$e->id}/reveal", ['at' => now()->addHours(2)->toIso8601String()])->assertJsonPath('changed_at', fn ($v) => $v !== null);
        $this->putJson("/api/events/{$e->id}/reveal", ['at' => 'now'])->assertJsonPath('locked', false);
        Sanctum::actingAs($g2);
        $this->getJson("/api/events/{$e->id}/photos")->assertJsonCount(1, 'data');
        $this->postJson("/api/events/{$e->id}/reels", ['layout' => 'grid', 'track' => 'm1', 'photo_ids' => [$pub['id'], $priv], 'hashtags' => ['Shaadi']])
            ->assertCreated()->assertJsonCount(1, 'photos')->assertJsonPath('watermark', true)->assertJsonPath('hashtags.0', '#Shaadi');

        // Pay for a Wedding Pass (fake provider), then originals unlock and the watermark goes.
        $order = $this->postJson('/api/payments/order', ['product' => 'wedding', 'event_id' => $e->id])->assertOk()->assertJsonPath('provider', 'fake')->json('order_id');
        $this->postJson('/api/payments/verify', ['order_id' => $order, 'simulate' => 'fail'])->assertStatus(402);
        $order = $this->postJson('/api/payments/order', ['product' => 'wedding', 'event_id' => $e->id])->json('order_id');
        $this->postJson('/api/payments/verify', ['order_id' => $order])->assertOk()->assertJsonPath('status', 'paid');
        $this->getJson("/api/photos/{$pub['id']}/download?quality=original")->assertOk();
    }

    public function test_upload_limit_per_guest_on_free(): void
    {
        config(['afterparty.limits.uploads_per_guest' => 2]);
        [$host, $g] = User::factory()->count(2)->create();
        $e = $this->makeEvent($host);
        $this->joinAs($g, $e);
        Sanctum::actingAs($g);
        foreach ([1, 2] as $i) $this->post("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->image("$i.jpg")], ['Accept' => 'application/json'])->assertCreated();
        $this->post("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->image('3.jpg')], ['Accept' => 'application/json'])->assertStatus(402)->assertJsonPath('paywall', 'uploads');
        $this->post("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->create('x.heic', 10, 'image/heic')], ['Accept' => 'application/json'])->assertStatus(422);
    }

    public function test_guests_rsvp_with_name_and_phone_and_sign_up_to_upload(): void
    {
        $host = User::factory()->create();
        $e = $this->makeEvent($host);
        $this->postJson("/api/events/{$e->id}/guests", ['guests' => [['name' => 'Asha', 'contact' => '+91 98765 43210']]])->assertSuccessful();
        app('auth')->forgetGuards();

        $this->postJson('/api/join/'.$e->invite_token.'/guest', ['name' => 'A', 'phone' => '9876543210'])->assertStatus(422)->assertJsonValidationErrors(['name']);
        $this->postJson('/api/join/'.$e->invite_token.'/guest', ['name' => 'Asha', 'phone' => '123'])->assertStatus(422)->assertJsonValidationErrors(['phone']);
        $res = $this->postJson('/api/join/'.$e->invite_token.'/guest', ['name' => 'Asha Rao', 'phone' => '098765 43210'])->assertCreated()->assertJsonPath('user.is_guest', true)->json();
        // Took over the row the host made for that number, so no duplicate guest
        $this->assertSame(1, $e->guests()->count());
        $this->assertNotNull($e->guests()->first()->user_id);

        app('auth')->forgetGuards();
        $this->withToken($res['token'])->postJson('/api/join/'.$e->invite_token.'/rsvp', ['rsvp' => 'going'])->assertOk();
        $this->withToken($res['token'])->postJson("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->image('a.jpg')])->assertForbidden()->assertJsonPath('needs_account', true);
        $this->withToken($res['token'])->postJson('/api/events', ['type' => 'party', 'name' => 'Mine', 'starts_at' => now()->addDay()->toIso8601String()])->assertForbidden();

        // Same number again on another phone finds the same guest
        app('auth')->forgetGuards();
        $again = $this->postJson('/api/join/'.$e->invite_token.'/guest', ['name' => 'Asha Rao', 'phone' => '9876543210'])->assertCreated()->json();
        $this->assertSame($res['user']['id'], $again['user']['id']);

        // Sign up keeps the RSVP; then uploads work and the number can no longer be used without a password
        app('auth')->forgetGuards();
        $this->withToken($res['token'])->postJson('/api/auth/upgrade', ['name' => 'Asha Rao', 'email' => 'asha@example.com', 'password' => 'secret123'])->assertOk()->assertJsonPath('user.is_guest', false);
        $this->assertSame('going', $e->guests()->first()->rsvp);
        $this->withToken($res['token'])->post("/api/events/{$e->id}/photos", ['file' => UploadedFile::fake()->image('a.jpg')], ['Accept' => 'application/json'])->assertCreated();
        app('auth')->forgetGuards();
        $this->postJson('/api/join/'.$e->invite_token.'/guest', ['name' => 'Someone', 'phone' => '9876543210'])->assertStatus(422)->assertJsonPath('login', true);
        $this->postJson('/api/auth/login', ['email' => 'asha@example.com', 'password' => 'secret123'])->assertOk();
    }

    public function test_planning_fits_the_event_and_hosts_can_add_their_own(): void
    {
        Storage::fake('local');
        config(['afterparty.uploads.disk' => 'local']);
        $host = User::factory()->create(['name' => 'Pooja Shah']);
        $e = $this->makeEvent($host, ['type' => 'birthday', 'name' => "Aripra's 18 Bday"]);
        $plan = $this->getJson("/api/events/{$e->id}/plan")->assertOk()->json();
        $this->assertSame('teens', $plan['settings']['audience']);
        $this->assertFalse($plan['settings']['audience_picked']);
        $this->assertSame([], $plan['gifts']['returns']);
        $titles = collect($plan['tasks'])->pluck('title');
        $this->assertTrue($titles->contains('Order the birthday cake'));
        $this->assertFalse($titles->contains('Order marigold garlands'));
        $this->assertEqualsCanonicalizing(['venue', 'caterer', 'decorator', 'food', 'decor'], collect($plan['tasks'])->pluck('key')->filter()->values()->all());

        // The basics are deletable and don't come back
        $basic = collect($plan['tasks'])->firstWhere('key', 'caterer')['id'];
        $this->deleteJson("/api/events/{$e->id}/tasks/$basic")->assertNoContent();
        $this->assertNull(collect($this->getJson("/api/events/{$e->id}/plan")->json('tasks'))->firstWhere('key', 'caterer'));
        $this->postJson("/api/events/{$e->id}/tasks", ['title' => 'Order the birthday cake', 'phase' => 'before'])->assertStatus(409);

        $this->patchJson("/api/events/{$e->id}/plan/settings", ['audience' => 'kids', 'gift_budget' => 250, 'currency' => 'INR'])->assertOk()
            ->assertJsonPath('settings.audience', 'kids')->assertJsonPath('settings.gift_budget', 250);
        $this->patchJson("/api/events/{$e->id}/plan/settings", ['currency' => 'XYZ'])->assertStatus(422);

        $game = $this->postJson("/api/events/{$e->id}/games", ['name' => 'Pillow fight', 'details' => 'Soft pillows only.', 'link' => 'youtube.com/watch?v=abc'])
            ->assertCreated()->assertJsonPath('link', 'https://youtube.com/watch?v=abc')->json();
        $this->postJson("/api/events/{$e->id}/games", ['name' => 'x', 'link' => 'not a link at all'])->assertStatus(422);
        $this->postJson("/api/events/{$e->id}/schedule", ['game_id' => $game['game_id']])->assertCreated()->assertJsonPath('title', 'Pillow fight');
        $this->deleteJson("/api/events/{$e->id}/games/{$game['id']}")->assertNoContent();
        $this->assertFalse(collect($this->getJson("/api/events/{$e->id}/plan")->json('schedule'))->contains('game_id', $game['game_id']));

        $photo = $this->post("/api/events/{$e->id}/decor/photos", ['file' => UploadedFile::fake()->image('stage.jpg', 800, 600)], ['Accept' => 'application/json'])->assertCreated()->json();
        $this->get($photo['thumb'])->assertOk();
        $this->putJson("/api/events/{$e->id}/decor/final", ['kind' => 'idea', 'id' => 'nope'])->assertStatus(422);
        $p = $this->putJson("/api/events/{$e->id}/decor/final", ['kind' => 'photo', 'id' => $photo['id']])->assertOk()->json();
        $this->assertTrue(collect($p['tasks'])->firstWhere('key', 'decor')['done']);
        $this->deleteJson("/api/events/{$e->id}/decor/photos/{$photo['id']}")->assertNoContent();
        $this->assertNull($this->getJson("/api/events/{$e->id}/plan")->json('decor_final'));

        // A to-do due within two hours gets one reminder, not one per run
        $this->postJson("/api/events/{$e->id}/tasks", ['title' => 'Pick up balloons', 'phase' => 'before', 'due_at' => now()->addHour()->toIso8601String()])->assertCreated();
        $n = app(\App\Console\RevealNotifier::class);
        $this->assertGreaterThanOrEqual(1, $n->reminders(app(\App\Services\PushService::class)));
        $this->assertDatabaseHas('notifications_sent', ['key' => 'todo:'.\App\Models\Task::where('title', 'Pick up balloons')->value('id').':soon']);
        $before = \DB::table('notifications_sent')->count();
        $n->reminders(app(\App\Services\PushService::class));
        $this->assertSame($before, \DB::table('notifications_sent')->count());
    }

    public function test_planning_is_host_only_and_schedule_moves_with_start(): void
    {
        [$host, $g] = User::factory()->count(2)->create();
        $e = $this->makeEvent($host);
        $plan = $this->getJson("/api/events/{$e->id}/plan")->assertOk()->json();
        $this->assertCount(7, $plan['schedule']);
        $this->assertArrayHasKey('mocktails', $plan['menu']);
        $this->assertSame(0, $plan['gifts']['budget']); // no return gifts are pre-filled any more
        $this->assertSame('family', $plan['settings']['audience']);

        $first = $plan['schedule'][0]['at'];
        $this->patchJson("/api/events/{$e->id}", ['starts_at' => $e->starts_at->copy()->addHours(2)->toIso8601String()])->assertOk();
        $moved = $this->getJson("/api/events/{$e->id}/plan")->json('schedule.0.at');
        $this->assertEquals(2 * 3600, \Carbon\Carbon::parse($first)->diffInSeconds(\Carbon\Carbon::parse($moved)));

        $this->postJson("/api/events/{$e->id}/schedule", ['game_id' => 'g10'])->assertCreated()->assertJsonPath('minutes', 40);
        $this->postJson("/api/events/{$e->id}/schedule", ['game_id' => 'g10'])->assertStatus(409);
        $this->postJson("/api/events/{$e->id}/menu", ['section' => 'bar', 'name' => 'Old Monk', 'tags' => ['alc']])->assertCreated();
        $gift = $this->postJson("/api/events/{$e->id}/gifts", ['kind' => 'received', 'name' => 'Vase', 'from_name' => 'Ana'])->assertCreated()->json('id');
        $this->patchJson("/api/events/{$e->id}/gifts/$gift", ['thanked' => true])->assertJsonPath('thanked', true);
        $task = $this->postJson("/api/events/{$e->id}/tasks", ['title' => 'Cake', 'phase' => 'before', 'due_at' => now()->subDay()->toIso8601String()])->assertJsonPath('overdue', true)->json('id');
        $this->patchJson("/api/events/{$e->id}/tasks/$task", ['done' => true])->assertJsonPath('overdue', false);

        $this->joinAs($g, $e);
        $this->getJson("/api/events/{$e->id}/plan")->assertForbidden();
        $this->postJson("/api/events/{$e->id}/menu", ['section' => 'bar', 'name' => 'x'])->assertForbidden();
    }

    public function test_planner_trial_client_events_and_expiry_read_only(): void
    {
        $p = User::factory()->create();
        Sanctum::actingAs($p);
        $this->postJson('/api/events', ['type' => 'party', 'name' => 'Client do', 'starts_at' => now()->addWeek()->toIso8601String(), 'is_client' => true, 'client_name' => 'Mehta'])->assertStatus(402);
        $this->postJson('/api/planner/trial')->assertOk()->assertJsonPath('status', 'trial');
        $this->postJson('/api/planner/trial')->assertStatus(409);
        $e = $this->postJson('/api/events', ['type' => 'party', 'name' => 'Client do', 'starts_at' => now()->addMonth()->toIso8601String(), 'is_client' => true, 'client_name' => 'Mehta'])->assertCreated()->json('id');
        $this->getJson('/api/planner')->assertJsonPath('stats.events', 1)->assertJsonPath('read_only', false);
        $this->travel(15)->days();
        $this->getJson('/api/planner')->assertJsonPath('read_only', true);
        $this->patchJson("/api/events/$e", ['name' => 'Renamed'])->assertStatus(402)->assertJsonPath('paywall', 'planner');
        $this->getJson("/api/events/$e")->assertOk();
        $order = $this->postJson('/api/payments/order', ['product' => 'planner'])->json('order_id');
        $this->postJson('/api/payments/verify', ['order_id' => $order])->assertJsonPath('planner.status', 'active');
        Sanctum::actingAs($p->fresh()); // each real request loads the user afresh
        $this->patchJson("/api/events/$e", ['name' => 'Renamed'])->assertOk();
    }

    public function test_delete_account_needs_typed_confirmation(): void
    {
        $u = User::factory()->create();
        Sanctum::actingAs($u);
        $this->deleteJson('/api/me', ['password' => 'password', 'confirm' => 'yes'])->assertStatus(422);
        $this->deleteJson('/api/me', ['password' => 'nope', 'confirm' => 'DELETE'])->assertStatus(422);
        $this->getJson('/api/me/export')->assertOk()->assertJsonStructure(['account', 'photos']);
        $this->deleteJson('/api/me', ['password' => 'password', 'confirm' => 'DELETE'])->assertNoContent();
        $this->assertDatabaseMissing('users', ['id' => $u->id]);
    }

    public function test_razorpay_callback_checks_signature(): void
    {
        config(['afterparty.razorpay.key_id' => 'rzp_test_x', 'afterparty.razorpay.key_secret' => 'sekret']);
        \Illuminate\Support\Facades\Http::fake(['api.razorpay.com/*' => \Illuminate\Support\Facades\Http::sequence()->push(['id' => 'order_ABC'])->push(['id' => 'order_DEF'])]);
        $host = User::factory()->create();
        $e = $this->makeEvent($host);
        $res = $this->postJson('/api/payments/order', ['product' => 'party', 'event_id' => $e->id])->assertOk()->assertJsonPath('provider', 'razorpay')->json();
        $this->get($res['checkout_url'])->assertOk()->assertSee('order_ABC');
        $this->get('/pay/order_ABC')->assertForbidden(); // unsigned link
        $this->post('/pay/callback', ['razorpay_order_id' => 'order_ABC', 'razorpay_payment_id' => 'pay_1', 'razorpay_signature' => 'forged'])
            ->assertRedirect('afterparty://pay?status=failed&order=order_ABC');
        $this->assertSame('free', $e->fresh()->plan);
        $this->postJson('/api/payments/order', ['product' => 'party', 'event_id' => $e->id])->assertJsonPath('order_id', 'order_DEF');
        $sig = hash_hmac('sha256', 'order_DEF|pay_2', 'sekret');
        $this->post('/pay/callback', ['razorpay_order_id' => 'order_DEF', 'razorpay_payment_id' => 'pay_2', 'razorpay_signature' => $sig])
            ->assertRedirect('afterparty://pay?status=paid&order=order_DEF');
        $this->assertSame('party', $e->fresh()->plan);
    }

    public function test_browser_payments_and_invites_return_to_the_web_app(): void
    {
        config(['afterparty.razorpay.key_id' => 'rzp_test_x', 'afterparty.razorpay.key_secret' => 'sekret', 'afterparty.web_app_url' => 'https://party.example']);
        \Illuminate\Support\Facades\Http::fake(['api.razorpay.com/*' => ['id' => 'order_WEB']]);
        $e = $this->makeEvent(User::factory()->create());
        $res = $this->postJson('/api/payments/order', ['product' => 'party', 'event_id' => $e->id, 'web' => true])->assertOk()->json();
        $this->get($res['checkout_url'])->assertOk()->assertSee('web=1', false);
        $sig = hash_hmac('sha256', 'order_WEB|pay_9', 'sekret');
        $this->post('/pay/callback?web=1', ['razorpay_order_id' => 'order_WEB', 'razorpay_payment_id' => 'pay_9', 'razorpay_signature' => $sig])
            ->assertRedirect('https://party.example/pay-done?status=paid&order=order_WEB');
        // No store app yet: the invite link must not point iOS at an app that isn't installed.
        $this->get('/i/'.$e->invite_token)->assertOk()->assertSee('https://party.example/join/'.$e->invite_token, false)
            ->assertSee('location.replace', false)->assertDontSee('afterparty://', false);
        config(['afterparty.native_app_live' => true]);
        $this->get('/i/'.$e->invite_token)->assertSee('afterparty://join/'.$e->invite_token, false);
        $this->getJson('/api/events/'.$e->id)->assertJsonPath('invite.message', "I'm planning the party with PhotoDump, so you can RSVP and add your photos to our shared album:");
    }
}
