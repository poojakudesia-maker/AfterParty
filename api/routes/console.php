<?php

use App\Console\RevealNotifier;
use App\Services\PushService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('afterparty:reveals', function (RevealNotifier $n, PushService $push) {
    $this->info('Reveal pushes checked for '.$n->run($push).' event(s).');
})->purpose('Send "album is open" pushes for reveals that just passed');

Artisan::command('afterparty:reminders', function (RevealNotifier $n, PushService $push) {
    $this->info('Reminders sent for '.$n->reminders($push).' event(s).');
})->purpose('Remind hosts about to-dos: a 9am digest and a nudge two hours before each is due');

// cPanel cron: * * * * * cd /home/USER/afterparty-api && php artisan schedule:run >> /dev/null 2>&1
Schedule::command('afterparty:reveals')->everyMinute()->withoutOverlapping();
Schedule::command('afterparty:reminders')->hourly()->withoutOverlapping();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('auth:clear-resets')->hourly();
