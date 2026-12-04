<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/commun.php';

// GET                 : suis-je connecté ?
// GET ?deconnexion=1  : supprime le cookie d'accès et renvoie vers la page de connexion
// POST {"code": "…"}  : vérifie le mot de passe et pose le cookie d'accès (30 jours)

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['deconnexion'])) {
        poser_cookie_acces('', time() - 3600);
        header('Location: /connexion.html');
        exit;
    }
    repondre_json(['connecte' => est_connecte(), 'dev' => mode_dev()]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre_json(['erreur' => 'Méthode non autorisée.'], 405);
}

$code = (string) (lire_json_entree(10_000)['code'] ?? '');
$hash = (string) (config()['code_hash'] ?? '');
$jeton = (string) (config()['jeton_acces'] ?? '');

if ($hash === '' || $jeton === '' || !password_verify($code, $hash)) {
    sleep(1); // ralentit les essais au hasard
    repondre_json(['erreur' => 'Mot de passe incorrect.'], 403);
}

poser_cookie_acces($jeton, time() + 30 * 86400);
repondre_json(['connecte' => true]);
