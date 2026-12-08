<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pay · AfterParty</title>
<style>
  body{margin:0;font-family:system-ui,sans-serif;background:#14100D;color:#FFF3EA;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}
  .card{max-width:360px;width:100%}
  h1{font-size:24px;margin:8px 0}
  p{color:#D9C6B8}
  button,a.btn{display:block;width:100%;min-height:50px;border-radius:999px;border:0;font-weight:700;font-size:16px;margin-top:12px;text-decoration:none;line-height:50px}
  button{background:#FF6B3D;color:#1A0B05}
  a.btn{background:transparent;color:#FF6B3D}
</style>
</head>
<body>
<div class="card">
  <div style="font-size:48px">🎉</div>
  <h1>{{ $label }}</h1>
  <p>₹{{ number_format($p->amount_paise / 100) }} · paid securely with Razorpay (UPI, cards, netbanking)</p>
  <button id="pay">Pay ₹{{ number_format($p->amount_paise / 100) }}</button>
  <a class="btn" href="{{ $cancel }}">Cancel</a>
</div>
<form id="cb" method="POST" action="{{ $callback }}" style="display:none">
  <input name="razorpay_order_id"><input name="razorpay_payment_id"><input name="razorpay_signature">
</form>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
  var f = document.getElementById('cb');
  var rzp = new Razorpay({
    key: @json($key), order_id: @json($p->order_id), amount: {{ $p->amount_paise }}, currency: 'INR',
    name: 'AfterParty', description: @json($label),
    prefill: { name: @json($p->user->name), email: @json($p->user->email) },
    theme: { color: '#FF6B3D' },
    handler: function (r) {
      f.razorpay_order_id.value = r.razorpay_order_id; f.razorpay_payment_id.value = r.razorpay_payment_id; f.razorpay_signature.value = r.razorpay_signature; f.submit();
    },
    modal: { ondismiss: function () {} }
  });
  rzp.on('payment.failed', function () { f.razorpay_order_id.value = @json($p->order_id); f.submit(); });
  document.getElementById('pay').onclick = function () { rzp.open(); };
  rzp.open();
</script>
</body>
</html>
