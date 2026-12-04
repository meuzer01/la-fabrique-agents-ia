<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/commun.php';

// Démos enregistrées, pour pouvoir les rejouer sans appeler l'IA.
//   GET            → liste des démos
//   GET ?id=...    → une démo complète
//   POST {...}     → enregistre une démo (accès protégé)

$dossier = RACINE . '/donnees/demos';
exiger_connexion(); // même pour lister ou rejouer une démo

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $id = (string) ($_GET['id'] ?? '');
    if ($id !== '') {
        if (!identifiant_valide($id) || !is_file("$dossier/$id.json")) {
            repondre_json(['erreur' => 'Démo introuvable.'], 404);
        }
        header('Content-Type: application/json; charset=utf-8');
        readfile("$dossier/$id.json");
        exit;
    }
    $liste = [];
    foreach (glob("$dossier/*.json") ?: [] as $fichier) {
        $demo = json_decode((string) file_get_contents($fichier), true);
        if (is_array($demo)) {
            $liste[] = [
                'id'          => $demo['id'] ?? basename($fichier, '.json'),
                'besoin'      => $demo['besoin'] ?? '',
                'date'        => $demo['date'] ?? '',
                'corrections' => $demo['corrections'] ?? 0,
            ];
        }
    }
    usort($liste, fn ($a, $b) => strcmp($b['date'], $a['date']));
    repondre_json(['demos' => array_slice($liste, 0, 30)]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre_json(['erreur' => 'Méthode non autorisée.'], 405);
}

$demo = lire_json_entree(3_000_000);
$id = (string) ($demo['id'] ?? '');
if (!identifiant_valide($id) || !is_array($demo['appels'] ?? null)) {
    repondre_json(['erreur' => 'Démo invalide.'], 400);
}
if (!is_dir($dossier)) {
    mkdir($dossier, 0775, true);
}
file_put_contents("$dossier/$id.json", json_encode($demo, JSON_UNESCAPED_UNICODE));
repondre_json(['ok' => true]);
