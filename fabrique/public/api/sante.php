<?php
declare(strict_types=1);

// Diagnostic : envoie 3 messages espacés d'une demi-seconde.
// S'ils arrivent un par un (et non tous à la fin), le streaming fonctionne à travers Apache.

header('Content-Type: text/event-stream; charset=utf-8');
header('Cache-Control: no-cache, no-store');
header('X-Accel-Buffering: no');
while (ob_get_level() > 0) {
    ob_end_flush();
}
for ($i = 1; $i <= 3; $i++) {
    echo "event: morceau\ndata: " . json_encode(['t' => "tic $i (" . date('H:i:s') . ")\n"]) . "\n\n";
    flush();
    usleep(500_000);
}
echo "event: fin\ndata: {}\n\n";
