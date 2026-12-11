<?php

namespace App\Http\Controllers\Api;

use App\Models\Event;
use App\Models\Payment;
use App\Services\PaymentService;
use App\Support\Present;
use Illuminate\Http\Request;

class PaymentController extends ApiController
{
    public function order(Request $r, PaymentService $pay)
    {
        $d = $r->validate([
            'product' => ['required', 'in:party,wedding,planner'],
            'event_id' => ['required_unless:product,planner', 'nullable', 'integer', 'exists:events,id'],
            'web' => ['nullable', 'boolean'],
        ]);
        $me = $r->user();
        if ($d['product'] !== 'planner') {
            $e = Event::findOrFail($d['event_id']);
            // Hosts upgrade an event; a guest can buy a pass for an event they're in (e.g. to get originals).
            abort_unless($e->isMember($me), 403);
            abort_if($e->plan === 'wedding' || ($e->plan === 'party' && $d['product'] === 'party'), 409, 'This event already has that plan.');
        }
        $amount = config('afterparty.prices.'.$d['product']) * 100;
        try {
            $o = $pay->createOrder($amount, $d['product'].'-'.$me->id.'-'.time());
        } catch (\RuntimeException $e) {
            return response()->json(['message' => 'Payments are down right now. Try again in a minute.'], 503);
        }
        Payment::create(['user_id' => $me->id, 'event_id' => $d['event_id'] ?? null, 'product' => $d['product'], 'amount_paise' => $amount, 'provider' => $pay->provider(), 'order_id' => $o['order_id']]);
        return ['checkout_url' => \Illuminate\Support\Facades\URL::temporarySignedRoute('pay.checkout', now()->addMinutes(30), ['order' => $o['order_id']] + ($r->boolean('web') ? ['web' => 1] : [])), 'order_id' => $o['order_id'], 'key_id' => $o['key_id'], 'amount_paise' => $amount, 'currency' => 'INR', 'provider' => $pay->provider(), 'name' => 'AfterParty', 'prefill' => ['email' => $me->email, 'name' => $me->name]];
    }

    /**
     * After checkout. With the fake provider, `simulate` picks the outcome: success | fail | pending
     * (pending stays "created" and resolves on the next verify call, like a slow UPI confirmation).
     */
    public function verify(Request $r, PaymentService $pay)
    {
        $d = $r->validate(['order_id' => ['required', 'string'], 'payment_id' => ['nullable', 'string'], 'signature' => ['nullable', 'string'], 'simulate' => ['nullable', 'in:success,fail,pending']]);
        $p = Payment::where('order_id', $d['order_id'])->where('user_id', $r->user()->id)->firstOrFail();
        if ($p->status === 'paid') return $this->result($p, $r);
        if ($p->provider === 'fake') {
            $sim = $d['simulate'] ?? 'success';
            if ($sim === 'pending' && $p->updated_at->gt(now()->subSeconds(6))) return response()->json(['status' => 'pending', 'message' => 'Waiting for your bank to confirm.'], 202);
            if ($sim === 'fail') { $p->update(['status' => 'failed']); return response()->json(['status' => 'failed', 'message' => 'Payment didn\'t go through. You weren\'t charged.'], 402); }
        } elseif (! $d['payment_id'] || ! $pay->verify($p->order_id, $d['payment_id'], $d['signature'] ?? null)) {
            $p->update(['status' => 'failed']);
            return response()->json(['status' => 'failed', 'message' => 'We couldn\'t confirm that payment. If money left your account, it\'ll be refunded automatically.'], 402);
        }
        $p->update(['status' => 'paid', 'payment_id' => $d['payment_id'] ?? 'fake_pay']);
        $pay->fulfil($p);
        return $this->result($p, $r);
    }


    private function result(Payment $p, Request $r): array
    {
        return ['status' => 'paid', 'product' => $p->product, 'event_id' => $p->event_id, 'planner' => Present::planner($r->user()->fresh())];
    }
}
