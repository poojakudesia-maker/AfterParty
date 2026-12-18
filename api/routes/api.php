<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\GuestController;
use App\Http\Controllers\Api\InviteController;
use App\Http\Controllers\Api\JoinController;
use App\Http\Controllers\Api\MeController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PhotoController;
use App\Http\Controllers\Api\PlanController;
use App\Http\Controllers\Api\PlannerController;
use App\Http\Controllers\Api\ReelController;
use App\Services\Catalog;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => ['ok' => true, 'time' => now()->toIso8601String()]);
Route::get('/catalog', fn () => response()->json(Catalog::all())->header('Cache-Control', 'public, max-age=3600'));

// Signed, short-lived file links (photos, avatars, covers, uploaded invites).
Route::get('/media/{kind}/{id}/{variant?}', MediaController::class)->name('media')->middleware('signed')
    ->whereIn('kind', ['photo', 'avatar', 'cover', 'invite', 'decor'])->whereNumber('id');

Route::prefix('auth')->middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot', [AuthController::class, 'forgot']);
    Route::post('/reset', [AuthController::class, 'reset']);
});

// Invite preview works logged out.
Route::get('/join/{token}', [JoinController::class, 'show']);
Route::post('/join/{token}/guest', [JoinController::class, 'guest'])->middleware('throttle:auth');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/upgrade', [AuthController::class, 'upgrade']);

    Route::get('/me', [MeController::class, 'show']);
    Route::patch('/me', [MeController::class, 'update']);
    Route::post('/me/avatar', [MeController::class, 'avatar']);
    Route::post('/me/push-tokens', [MeController::class, 'pushToken']);
    Route::get('/me/export', [MeController::class, 'export']);
    Route::delete('/me', [MeController::class, 'destroy']);

    Route::post('/join/{token}/rsvp', [JoinController::class, 'rsvp']);
    Route::post('/join/{token}/album', [JoinController::class, 'joinAlbum']);

    Route::get('/events', [EventController::class, 'index']);
    Route::post('/events', [EventController::class, 'store']);
    Route::get('/events/{event}', [EventController::class, 'show']);
    Route::patch('/events/{event}', [EventController::class, 'update']);
    Route::delete('/events/{event}', [EventController::class, 'destroy']);
    Route::post('/events/{event}/archive', [EventController::class, 'archive']);
    Route::post('/events/{event}/cover', [EventController::class, 'cover']);

    Route::get('/events/{event}/guests', [GuestController::class, 'index']);
    Route::post('/events/{event}/guests', [GuestController::class, 'store']);
    Route::patch('/events/{event}/guests/{guest}', [GuestController::class, 'update']);
    Route::delete('/events/{event}/guests/{guest}', [GuestController::class, 'destroy']);

    Route::post('/events/{event}/invite/designs', [InviteController::class, 'generate'])->middleware('throttle:20,1');
    Route::put('/events/{event}/invite/design', [InviteController::class, 'chooseDesign']);
    Route::post('/events/{event}/invite/design/upload', [InviteController::class, 'uploadDesign']);
    Route::patch('/events/{event}/invite', [InviteController::class, 'update']);
    Route::post('/events/{event}/invite/shared', [InviteController::class, 'shared']);

    Route::get('/events/{event}/photos', [PhotoController::class, 'index']);
    Route::post('/events/{event}/photos', [PhotoController::class, 'store'])->middleware('throttle:uploads');
    Route::put('/events/{event}/reveal', [PhotoController::class, 'reveal']);
    Route::get('/events/{event}/recap', [PhotoController::class, 'recap']);
    Route::get('/photos/{photo}', [PhotoController::class, 'show']);
    Route::patch('/photos/{photo}', [PhotoController::class, 'update']);
    Route::delete('/photos/{photo}', [PhotoController::class, 'destroy']);
    Route::post('/photos/{photo}/favourite', [PhotoController::class, 'favourite']);
    Route::post('/photos/{photo}/react', [PhotoController::class, 'react']);
    Route::post('/photos/{photo}/report', [PhotoController::class, 'report']);
    Route::get('/photos/{photo}/download', [PhotoController::class, 'download']);

    Route::get('/events/{event}/reels', [ReelController::class, 'index']);
    Route::post('/events/{event}/reels', [ReelController::class, 'store']);
    Route::delete('/events/{event}/reels/{reel}', [ReelController::class, 'destroy']);

    // Host-only planning space
    Route::get('/events/{event}/plan', [PlanController::class, 'show']);
    Route::patch('/events/{event}/plan/settings', [PlanController::class, 'settings']);
    Route::post('/events/{event}/games', [PlanController::class, 'addGame']);
    Route::patch('/events/{event}/games/{item}', [PlanController::class, 'updateGame']);
    Route::delete('/events/{event}/games/{item}', [PlanController::class, 'deleteGame']);
    Route::post('/events/{event}/decor/photos', [PlanController::class, 'addDecorPhoto']);
    Route::delete('/events/{event}/decor/photos/{item}', [PlanController::class, 'deleteDecorPhoto']);
    Route::put('/events/{event}/decor/final', [PlanController::class, 'finalDecor']);
    Route::post('/events/{event}/schedule', [PlanController::class, 'addSchedule']);
    Route::delete('/events/{event}/schedule/{item}', [PlanController::class, 'deleteSchedule']);
    Route::post('/events/{event}/menu', [PlanController::class, 'addMenu']);
    Route::delete('/events/{event}/menu/{item}', [PlanController::class, 'deleteMenu']);
    Route::post('/events/{event}/tasks', [PlanController::class, 'addTask']);
    Route::patch('/events/{event}/tasks/{item}', [PlanController::class, 'updateTask']);
    Route::delete('/events/{event}/tasks/{item}', [PlanController::class, 'deleteTask']);
    Route::post('/events/{event}/gifts', [PlanController::class, 'addGift']);
    Route::patch('/events/{event}/gifts/{item}', [PlanController::class, 'updateGift']);
    Route::delete('/events/{event}/gifts/{item}', [PlanController::class, 'deleteGift']);

    Route::post('/payments/order', [PaymentController::class, 'order']);
    Route::post('/payments/verify', [PaymentController::class, 'verify']);

    Route::get('/planner', [PlannerController::class, 'show']);
    Route::post('/planner/trial', [PlannerController::class, 'trial']);
});
