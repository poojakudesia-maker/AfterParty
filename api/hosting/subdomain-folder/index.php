<?php

/*
 * AfterParty API bridge for hosts that can't point a subdomain at afterparty-api/public
 * (Hostinger, and cPanel hosts that only allow folders inside public_html).
 *
 * Put this file and the .htaccess next to it in the subdomain's own folder, e.g.
 *   domains/api.yourdomain.in/public_html/  or  domains/yourdomain.in/public_html/api/
 * It looks upward for the afterparty-api folder, so keep that folder OUTSIDE public_html,
 * e.g. domains/yourdomain.in/afterparty-api or your home folder.
 */

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Walks up from this folder. At each level it checks for afterparty-api, and also inside sibling folders,
// because Hostinger gives a subdomain its own folder (domains/api.yourdomain.in/public_html) beside the main one.
$root = null;
for ($dir = __DIR__, $i = 0; $i < 6 && $root === null; $dir = dirname($dir), $i++) {
    $found = array_merge(glob($dir.'/afterparty-api/bootstrap/app.php') ?: [], glob($dir.'/*/afterparty-api/bootstrap/app.php') ?: []);
    if ($found) $root = dirname($found[0], 2);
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
