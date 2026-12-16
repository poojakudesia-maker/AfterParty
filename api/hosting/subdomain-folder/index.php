<?php

/*
 * AfterParty API bridge for hosts that can't point a subdomain at afterparty-api/public
 * (Hostinger, and cPanel hosts that only allow folders inside public_html).
 *
 * Put this file and the .htaccess next to it in the subdomain's own folder, e.g.
 *   domains/yourdomain.in/public_html/api/
 * It looks upward for the afterparty-api folder, so keep that folder OUTSIDE public_html,
 * e.g. domains/yourdomain.in/afterparty-api or your home folder.
 */

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

$root = null;
for ($dir = __DIR__, $i = 0; $i < 6; $dir = dirname($dir), $i++) {
    if (is_file($dir.'/afterparty-api/bootstrap/app.php')) { $root = $dir.'/afterparty-api'; break; }
}
if ($root === null) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['message' => 'AfterParty is installed but the afterparty-api folder was not found. Extract afterparty-api.zip next to public_html.']);
    exit;
}

if (file_exists($maintenance = $root.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $root.'/vendor/autoload.php';

$app = require_once $root.'/bootstrap/app.php';
$app->usePublicPath(__DIR__);
$app->handleRequest(Request::capture());
