<?php

return [
    // Free-plan limits (match the prototype)
    'limits' => [
        'guests' => 50,
        'uploads_per_guest' => 30,
    ],

    // Prices in rupees. Paid in paise through Razorpay.
    'prices' => [
        'party' => 299,
        'wedding' => 1499,
        'planner' => 2999,
    ],

    'planner_trial_days' => 14,

    // Upload handling. Shared hosts often cap upload_max_filesize; keep these at or below it.
    'uploads' => [
        'max_photo_kb' => 15 * 1024,
        'max_video_kb' => 60 * 1024,
        'web_max_px' => 2048,
        'thumb_px' => 480,
        'jpeg_quality' => 82,
        'disk' => env('AFTERPARTY_DISK', 'local'), // storage/app/private, never web-readable
    ],

    // Signed media links last this long (minutes).
    'media_url_ttl' => 120,

    // Razorpay. Leave the key empty to use the fake provider (dev and demos).
    'razorpay' => [
        'key_id' => env('RAZORPAY_KEY_ID'),
        'key_secret' => env('RAZORPAY_KEY_SECRET'),
    ],

    // Expo push. No key needed for Expo's push service.
    'expo_push_url' => 'https://exp.host/--/api/v2/push/send',

    // Deep-link scheme of the app (app.json "scheme").
    'app_scheme' => env('APP_SCHEME', 'afterparty'),
    // Where the browser version of the app lives (e.g. https://yourdomain.in). Used for payment returns and invite links.
    'web_app_url' => env('WEB_APP_URL'),
    // Set true once the app is in the App Store / Play Store. Until then invite links skip the app and open the browser version,
    // because iOS shows "the application couldn't be opened" when a link points at an app that isn't installed.
    'native_app_live' => (bool) env('NATIVE_APP_LIVE', false),

    // Link guests open. Points at a page that opens the app (or the store).
    'invite_base_url' => env('INVITE_BASE_URL', env('APP_URL').'/i'),
];
