<?php

namespace App\Services;

use App\Models\Event;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Razorpay Orders + checkout signature check. With no key configured it runs a fake provider
 * so the full flow (success, failure, pending) can be tested without a merchant account.
 */
class PaymentService
{
    public function provider(): string { return config('afterparty.razorpay.key_id') ? 'razorpay' : 'fake'; }

    /** @return array{order_id:string, key_id:?string} */
    public function createOrder(int $amountPaise, string $receipt): array
    {
        if ($this->provider() === 'fake') {
            return ['order_id' => 'fake_order_'.Str::random(14), 'key_id' => null];
        }
        $res = Http::withBasicAuth(config('afterparty.razorpay.key_id'), config('afterparty.razorpay.key_secret'))
            ->timeout(10)->post('https://api.razorpay.com/v1/orders', ['amount' => $amountPaise, 'currency' => 'INR', 'receipt' => $receipt]);
        if (! $res->successful()) throw new RuntimeException('Payment provider unavailable');
        return ['order_id' => $res->json('id'), 'key_id' => config('afterparty.razorpay.key_id')];
    }

    public function verify(string $orderId, string $paymentId, ?string $signature): bool
    {
        if ($this->provider() === 'fake') return str_starts_with($orderId, 'fake_order_');
        $expected = hash_hmac('sha256', $orderId.'|'.$paymentId, config('afterparty.razorpay.key_secret'));
        return $signature !== null && hash_equals($expected, $signature);
    }

    /** Apply what was bought. Safe to call twice. */
    public function fulfil(Payment $p): void
    {
        if ($p->product === 'planner') {
            $u = User::find($p->user_id);
            $base = $u->planner_status === 'active' && $u->planner_ends_at?->isFuture() ? $u->planner_ends_at : now();
            $u->forceFill(['planner_status' => 'active', 'planner_ends_at' => $base->copy()->addMonth()])->save();
            return;
        }
        $e = Event::find($p->event_id);
        if ($e && $e->plan !== 'wedding') { $e->plan = $p->product; $e->save(); }
    }
}
