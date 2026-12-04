<?php
declare(strict_types=1);

// Fonctions partagées par les scripts de public/api/.
// Ce dossier (lib/) est HORS du dossier public : Apache ne le sert jamais.

const RACINE = __DIR__ . '/..';

function config(): array
{
    static $config = null;
    if ($config === null) {
        $config = require RACINE . '/config.php';
    }
    return $config;
}

// Le serveur intégré de PHP (php -S) sert uniquement au développement, sur la machine
// de l'enseignant : dans ce cas, pas de code d'accès. En production (Apache), jamais.
function mode_dev(): bool
{
    return PHP_SAPI === 'cli-server';
}

// ——— Accès réservé ———
// Après le bon mot de passe, le navigateur reçoit un cookie « fabrique_acces » contenant un jeton
// secret (config.php). Apache refuse toute page sans ce cookie (voir la configuration du site),
// et chaque script PHP le vérifie aussi.
const COOKIE_ACCES = 'fabrique_acces';

function est_connecte(): bool
{
    if (mode_dev()) {
        return true;
    }
    $jeton = (string) (config()['jeton_acces'] ?? '');
    return $jeton !== '' && hash_equals($jeton, (string) ($_COOKIE[COOKIE_ACCES] ?? ''));
}

function exiger_connexion(): void
{
    if (!est_connecte()) {
        repondre_json(['erreur' => 'Mot de passe requis : reconnectez-vous.'], 401);
    }
}

function poser_cookie_acces(string $valeur, int $expiration): void
{
    setcookie(COOKIE_ACCES, $valeur, [
        'expires'  => $expiration,
        'path'     => '/',
        'secure'   => !mode_dev(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function repondre_json(array $donnees, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function lire_json_entree(int $tailleMax = 2_000_000): array
{
    $brut = file_get_contents('php://input', false, null, 0, $tailleMax + 1);
    if ($brut === false || strlen($brut) > $tailleMax) {
        repondre_json(['erreur' => 'Requête trop volumineuse.'], 413);
    }
    $donnees = json_decode($brut, true);
    return is_array($donnees) ? $donnees : [];
}

// Limite anti-abus très simple : nombre total d'appels à l'IA sur une fenêtre glissante.
function limiter_debit(): void
{
    $max = (int) (config()['debit_max'] ?? 400);
    $fenetre = (int) (config()['debit_fenetre'] ?? 3600);
    $fichier = RACINE . '/donnees/debit.json';
    $f = fopen($fichier, 'c+');
    if ($f === false) {
        return;
    }
    flock($f, LOCK_EX);
    $appels = json_decode((string) stream_get_contents($f), true) ?: [];
    $maintenant = time();
    $appels = array_values(array_filter($appels, fn ($t) => $t > $maintenant - $fenetre));
    $trop = count($appels) >= $max;
    if (!$trop) {
        $appels[] = $maintenant;
        ftruncate($f, 0);
        rewind($f);
        fwrite($f, json_encode($appels));
    }
    flock($f, LOCK_UN);
    fclose($f);
    if ($trop) {
        repondre_json(['erreur' => "Trop d'appels à l'IA pour le moment. Réessayez plus tard."], 429);
    }
}

// ——— Agent de sécurité : mémoire des demandes acceptées ———
// Chaque demande acceptée est notée (par son empreinte) pendant 2 heures.

function empreinte_besoin(string $besoin): string
{
    return hash('sha256', (string) preg_replace('/\s+/u', ' ', trim($besoin)));
}

// true = ACCEPTÉ, false = REFUSÉ ou réponse illisible (dans le doute, on refuse).
function verdict_securite(string $texte): bool
{
    return (bool) preg_match('/VERDICT\s*:\s*ACCEPT/iu', $texte) && !preg_match('/VERDICT\s*:\s*REFUS/iu', $texte);
}

function memoriser_besoin_valide(string $besoin): void
{
    $dossier = RACINE . '/donnees/besoins-valides';
    if (!is_dir($dossier)) {
        @mkdir($dossier, 0775, true);
    }
    foreach (glob("$dossier/*") ?: [] as $ancien) {
        if (filemtime($ancien) < time() - 7200) {
            @unlink($ancien);
        }
    }
    @touch("$dossier/" . empreinte_besoin($besoin));
}

function besoin_valide(string $besoin): bool
{
    $fichier = RACINE . '/donnees/besoins-valides/' . empreinte_besoin($besoin);
    return trim($besoin) !== '' && is_file($fichier) && filemtime($fichier) >= time() - 7200;
}

function identifiant_valide(string $id): bool
{
    return (bool) preg_match('/^[a-z0-9][a-z0-9-]{2,60}$/', $id);
}
