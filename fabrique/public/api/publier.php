<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/commun.php';

// Publie les fichiers du développeur sur le serveur.
//   cible "versiontest" → /versiontest/<projet>/v<n>/  (avec l'horloge simulée, pour le testeur)
//   cible "sites"       → /sites/<projet>/              (la version finale, livrée par le devops)
//
// Entrée (POST JSON) : {"projet": "...", "cible": "...", "version": 1, "fichiers": {"index.html": "..."}}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre_json(['erreur' => 'Méthode non autorisée.'], 405);
}
exiger_connexion();

$entree = lire_json_entree();
$projet = (string) ($entree['projet'] ?? '');
$cible = (string) ($entree['cible'] ?? '');
$version = (int) ($entree['version'] ?? 0);
$fichiers = $entree['fichiers'] ?? null;

if (!identifiant_valide($projet) || !in_array($cible, ['versiontest', 'sites'], true)) {
    repondre_json(['erreur' => 'Projet ou cible invalide.'], 400);
}
if ($cible === 'versiontest' && ($version < 1 || $version > 9)) {
    repondre_json(['erreur' => 'Numéro de version invalide.'], 400);
}
if (!is_array($fichiers) || count($fichiers) === 0 || count($fichiers) > 6 || !isset($fichiers['index.html'])) {
    repondre_json(['erreur' => 'Il faut entre 1 et 6 fichiers, dont index.html.'], 400);
}

// Seuls des fichiers .html, .css et .js aux noms simples sont acceptés : jamais de PHP.
foreach ($fichiers as $nom => $contenu) {
    if (!preg_match('/^[a-z0-9_-]{1,40}\.(html|css|js)$/', (string) $nom) || !is_string($contenu) || strlen($contenu) > 300_000) {
        repondre_json(['erreur' => "Fichier refusé : $nom"], 400);
    }
}

$relatif = $cible === 'versiontest' ? "versiontest/$projet/v$version" : "sites/$projet";
$dossier = __DIR__ . '/../' . $relatif;
if (is_dir($dossier)) {
    foreach (glob($dossier . '/*') ?: [] as $ancien) {
        if (is_file($ancien)) {
            unlink($ancien);
        }
    }
} elseif (!mkdir($dossier, 0775, true)) {
    repondre_json(['erreur' => 'Impossible de créer le dossier de publication.'], 500);
}

foreach ($fichiers as $nom => $contenu) {
    if ($cible === 'versiontest' && str_ends_with($nom, '.html')) {
        $contenu = injecter_horloge($contenu);
    }
    file_put_contents("$dossier/$nom", $contenu);
}

repondre_json(['url' => "/$relatif/"]);

// Dans les versions de test, on ajoute en tout premier un script qui remplace l'horloge
// du navigateur (setInterval, setTimeout, Date) par une horloge que le testeur contrôle :
// il peut ainsi « avancer de 25 minutes » en un instant.
function injecter_horloge(string $html): string
{
    $script = '<script src="/harness/horloge.js"></script>';
    if (preg_match('/<head[^>]*>/i', $html, $m, PREG_OFFSET_CAPTURE)) {
        $position = $m[0][1] + strlen($m[0][0]);
        return substr($html, 0, $position) . "\n  " . $script . substr($html, $position);
    }
    return $script . "\n" . $html;
}
