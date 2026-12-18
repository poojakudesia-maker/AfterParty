<?php

use App\Http\Controllers\Web\CheckoutController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json(['app' => 'AfterParty API', 'docs' => '/api/health']));

// Razorpay hosted checkout, opened from the app in a browser tab.
Route::get('/pay/{order}', [CheckoutController::class, 'show'])->name('pay.checkout')->middleware('signed');
Route::post('/pay/callback', [CheckoutController::class, 'callback'])->name('pay.callback')
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class, \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

// Invite links: /i/{token} shows the event (with a preview for WhatsApp) and sends the guest on to the browser version,
// or to the installed app once there is one in the stores.
Route::get('/i/{token}', function (string $token) {
    $e = \App\Models\Event::where('invite_token', $token)->first();
    return response()->view('invite-link', ['e' => $e, 'deep' => config('afterparty.app_scheme', 'afterparty').'://join/'.$token, 'web' => config('afterparty.web_app_url') ? rtrim(config('afterparty.web_app_url'), '/').'/join/'.$token : null, 'native' => config('afterparty.native_app_live')], $e ? 200 : 404);
});
