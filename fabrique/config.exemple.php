<?php
// Configuration privée de la Fabrique.
// Copiez ce fichier en config.php, à côté de lui (HORS du dossier public), puis adaptez-le.
// config.php, la clé et le dossier donnees/ ne sont jamais déployés depuis le poste local.

$fichierCle = __DIR__ . '/romeogate.key'; // clé de l'API, créée directement sur le serveur

return [
    'api_url'   => 'https://romeogate.univ-reims.fr/llm/v1/chat/completions',
    'api_key'   => is_readable($fichierCle) ? trim((string) file_get_contents($fichierCle)) : '',
    'model'     => 'ilaas/qwen-3.8-27b',

    // Hachage du code d'accès (le code lui-même n'est écrit nulle part) :
    //   php -r 'echo password_hash("votre-code", PASSWORD_DEFAULT), "\n";'
    'code_hash' => '',

    // Jeton secret du cookie d'accès (64 caractères hexadécimaux, par exemple : openssl rand -hex 32).
    // Le MÊME jeton doit figurer dans /etc/apache2/fabrique-jeton.conf (Define FABRIQUE_JETON …).
    // Changer de mot de passe ? Changez aussi ce jeton : tous les navigateurs seront déconnectés.
    'jeton_acces' => '',

    // Limite anti-abus : nombre maximal d'appels à l'IA par fenêtre (en secondes).
    'debit_max'     => 400,
    'debit_fenetre' => 3600,
];
