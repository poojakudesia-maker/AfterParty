<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\PaymentService;
use Illuminate\Http\Request;

/**
 * Razorpay Standard Checkout in a browser tab the app opens (works in Expo Go, no native SDK).
 * The app gets a signed link from /api/payments/order; the callback verifies the signature and
 * sends the browser back to the app with afterparty://pay?status=…
 */
class CheckoutController extends Controller
{
    public function show(string $order, PaymentService $pay)
    {
        $p = Payment::with('user')->where('order_id', $order)->firstOrFail();
        abort_if($p->provider !== 'razorpay', 404);
        if ($p->status === 'paid') return redirect($this->back('paid', $p));
        return view('checkout', [
            'p' => $p,
            'key' => config('afterparty.razorpay.key_id'),
            'label' => ['party' => 'Party Pass', 'wedding' => 'Wedding Pass', 'planner' => 'Planner Pro · 1 month'][$p->product],
            'callback' => route('pay.callback'),
            'cancel' => $this->back('cancelled', $p),
        ]);
    }

    public function callback(Request $r, PaymentService $pay)
    {
        $orderId = $r->input('razorpay_order_id') ?? $r->input('error.metadata.order_id');
        $p = Payment::where('order_id', $orderId)->firstOrFail();
        if ($p->status !== 'paid') {
            if ($r->filled('razorpay_payment_id') && $pay->verify($p->order_id, $r->razorpay_payment_id, $r->razorpay_signature)) {
                $p->update(['status' => 'paid', 'payment_id' => $r->razorpay_payment_id]);
                $pay->fulfil($p);
            } else {
                $p->update(['status' => 'failed']);
            }
        }
        return redirect($this->back($p->status === 'paid' ? 'paid' : 'failed', $p));
    }

    private function back(string $status, Payment $p): string
    {
        return config('afterparty.app_scheme', 'afterparty').'://pay?status='.$status.'&order='.urlencode($p->order_id);
    }
}
