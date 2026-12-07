# La Fabrique : une équipe d'agents IA qui construit une application web

> 🎓 **Projet pédagogique.** Ce dépôt sert à **montrer et faire comprendre** comment des agents IA
> collaborent : rôles, délégation, moindre privilège, tests, revue de code, boucle de correction.
> Ce n'est **pas** un outil pour produire de vrais sites : les applications générées sont de petites
> pages d'exemple, écrites par une IA, volontairement imparfaites au départ.

Conçu pour le BUT MMI (2e année, développement web). On décrit un besoin en une phrase
(« un minuteur Pomodoro… »), et une équipe d'agents IA construit la page **sous les yeux de la classe** :
un **orchestrateur** (le chef d'équipe) ne code jamais, il **délègue** chaque étape à un agent spécialisé,
qui n'a que les outils dont il a besoin.

![La Fabrique en action : l'orchestrateur, la chaîne des agents, le Test Engineer qui exécute ses tests et le Code Reviewer qui relit le code, en parallèle](docs/fabrique-en-action.png)

## Sommaire

- [Ce que l'on voit](#ce-que-lon-voit)
- [Les deux versions du projet](#les-deux-versions-du-projet)
- [Technologies utilisées](#technologies-utilisées)
- [⚠️ Avant d'installer : à lire](#️-avant-dinstaller--à-lire)
- [Il faut une clé d'API d'IA](#il-faut-une-clé-dapi-dia)
- [Installer la Fabrique (version web)](#installer-la-fabrique-version-web)
- [Lancer la version Claude Code](#lancer-la-version-claude-code)
- [Organisation du dépôt](#organisation-du-dépôt)
- [Exercices pour les étudiants](#exercices-pour-les-étudiants)

## Ce que l'on voit

```mermaid
flowchart LR
    B([Besoin]) --> S[🛡️ Sécurité]
    S -- refusé --> X([Arrêt])
    S -- accepté --> PM[📋 Product manager<br/>specs.md]
    PM --> A[📐 Architecte<br/>architecture.md]
    A --> D[💻 Développeur<br/>app/]
    D --> T[🧪 Test Engineer<br/>rapport-tests.md]
    D --> R[🔍 Code Reviewer<br/>revue.md]
    T -- KO --> D
    R -- KO --> D
    T -- OK --> O[🚀 DevOps<br/>mise en ligne]
    R -- OK --> O
```

1. **L'agent de sécurité** contrôle la demande : seuls les petits projets d'une page sont acceptés.
2. Le **product manager** écrit les spécifications (fonctionnalités `F1…`, critères d'acceptation `CA1…`).
3. L'**architecte** conçoit la structure (fichiers, état, fonctions), sans écrire de code.
4. Le **développeur** écrit le code. À la création, il joue un **débutant** et glisse 3 erreurs.
5. Le **Test Engineer** et le **Code Reviewer** travaillent **en parallèle** : les tests sont
   **réellement exécutés** dans le navigateur, puis chacun rend un verdict `OK` ou `KO`.
6. **Boucle de correction** : tant qu'un verdict est KO, le développeur corrige. Rien n'est déployé
   tant qu'il reste une erreur ; après 4 corrections, ce sont les humains qui décident.
7. Le **DevOps** publie la page finale, puis un **bilan** montre qui a trouvé quelle erreur, avec des
   questions pour lancer la discussion en classe (chacune ouvre une réponse possible pour l'enseignant).

Une **version étudiant**, sans mot de passe, rejoue toujours le même scénario (un minuteur Pomodoro) que les
étudiants peuvent revoir autant qu'ils veulent : https://factory.fmeuzeret.mmi-troyes.fr/etudiant/

![Le bilan de la démo : erreurs glissées par le développeur, qui les a trouvées, et si elles ont été corrigées](docs/fabrique-bilan.png)

## Les deux versions du projet

| | **La Fabrique** (dossier `fabrique/`) | **Version Claude Code** (racine du dépôt) |
|---|---|---|
| Pour quoi faire | Démo **visuelle** projetée en classe | Montrer un **vrai** projet multi-agents Claude Code |
| Interface | Page web : on voit chaque agent travailler, les fichiers circuler, les tests cliquer tout seuls | Le terminal de Claude Code |
| IA utilisée | N'importe quelle API compatible OpenAI (ici Qwen 3.8, serveur de l'université de Reims) | Claude (Anthropic), via Claude Code |
| Consignes des agents | `fabrique/public/projet/.claude/agents/*.md` | `.claude/agents/*.md` et `CLAUDE.md` |
| Documentation détaillée | [`fabrique/README.md`](fabrique/README.md) | Ce fichier, section [Lancer la version Claude Code](#lancer-la-version-claude-code) |

Dans les deux cas, chaque agent est un fichier Markdown : un en-tête (`name`, `description`, `tools`,
`model`) suivi de son prompt de rôle. `tools` définit **ce qu'il a le droit de faire**.

## Technologies utilisées

**La Fabrique (version web)**

- **Front-end** : HTML, CSS et **JavaScript vanilla** (modules ES), sans framework, sans librairie,
  sans CDN, sans étape de compilation.
- **Back-end** : **PHP 8.2+** (extension `curl`), quelques scripts d'API dans `public/api/`.
- **Serveur web** : **Apache 2.4** (`mod_rewrite`, `mod_headers`, `mod_ssl`) avec PHP-FPM, en HTTPS.
- **IA** : appels à une API **compatible OpenAI** (`/v1/chat/completions`) en **streaming**
  (Server-Sent Events), relayés par PHP pour que la clé ne quitte jamais le serveur.
- **Tests** : écrits par l'agent Test Engineer, exécutés **dans une `<iframe>`** du navigateur, avec une
  **horloge simulée** (`harness/horloge.js`) qui fait passer 25 minutes en un instant.
- **Stockage** : fichiers JSON (démos enregistrées, rejouables sans IA), aucune base de données.
- **Sécurité** : mot de passe haché (`password_hash`), cookie `HttpOnly`, filtrage Apache, politique
  CSP sur les pages générées, limite du nombre d'appels à l'IA.

**Version Claude Code**

- [Claude Code](https://claude.com/claude-code) et ses **sous-agents** (`.claude/agents/`).
- Applications générées en HTML + CSS + JavaScript vanilla.
- Tests avec le lanceur intégré de **Node.js** (`node --test`, Node 22+), sans installation.
- Serveur local avec **Python 3** (`python3 -m http.server`), mise en ligne avec `rsync` et `curl`.

## ⚠️ Avant d'installer : à lire

> [!WARNING]
> **Le DevOps publie réellement les applications générées.** Ce n'est pas une simulation : chaque démo
> écrit de vrais fichiers sur le serveur.
> - Dans la Fabrique, chaque démo crée `public/versiontest/<projet>/v1/`, `v2/`… (une version par
>   correction), `public/sites/<projet>/` (la version finale) et un enregistrement dans
>   `donnees/demos/`. Comptez environ **100 à 200 Ko par démo**. **Rien n'est supprimé
>   automatiquement** : sur un serveur partagé ou une petite offre d'hébergement, surveillez la place
>   prise et faites le ménage de temps en temps (voir plus bas).
> - Dans la version Claude Code, l'agent `devops-vps` copie l'application sur un VPS avec `rsync`
>   (seulement après votre accord explicite, à chaque démo).

> [!CAUTION]
> **L'accès est sécurisé de façon sommaire, par un simple mot de passe partagé.** Suffisant pour une
> démo en classe, pas pour protéger des données sensibles : n'hébergez rien d'important à côté.
> - Le mot de passe n'est écrit nulle part en clair : seul son **hachage** est stocké, dans `config.php`,
>   sur le serveur. **Il n'est pas dans ce dépôt**, pas plus que la clé d'API.
> - Les applications générées et déployées par la Fabrique (`versiontest/` et `sites/`) sont, elles
>   aussi, **accessibles uniquement à ceux qui ont le mot de passe** de la Fabrique : Apache renvoie
>   toute adresse vers la page de connexion tant que le navigateur n'a pas le cookie d'accès.
> - Exceptions : la **version étudiant** (`/etudiant/`) est libre d'accès, mais elle ne fait que relire un
>   scénario enregistré (aucun appel à l'IA, aucune publication) ; et dans la version Claude Code, le site
>   publié par `devops-vps` est **public**, et rien ne le protège.

> [!NOTE]
> **Un outil pédagogique, pas un générateur de sites.** Les pages produites sont des exercices : code
> écrit par une IA, erreurs glissées volontairement au départ, aucune garantie de qualité, de sécurité
> ou d'accessibilité. Ne les utilisez pas comme de vrais sites.

**Faire le ménage sur le serveur** (à adapter à votre dossier) :

```bash
rm -rf /var/www/factory/public/versiontest/* /var/www/factory/public/sites/*
```

Les démos enregistrées (utiles pour les rejouer sans IA) sont dans `/var/www/factory/donnees/demos/` :
supprimez seulement celles dont vous n'avez plus besoin.

## Il faut une clé d'API d'IA

Les agents de la Fabrique sont des appels à un modèle de langage. **Sans clé d'API, rien ne fonctionne**
(sauf le rejeu des démos déjà enregistrées). Le dépôt ne contient **aucune clé** : vous devez fournir
la vôtre.

### Quelle IA ?

N'importe quel service qui propose l'API **compatible OpenAI** `/v1/chat/completions` en streaming :
le serveur d'IA de votre établissement, OpenAI, Mistral, Groq, OpenRouter, ou un modèle local servi par
Ollama ou vLLM… Il vous faut trois informations :

| Information | Exemple | Où la mettre |
|---|---|---|
| L'adresse de l'API | `https://api.mistral.ai/v1/chat/completions` | `config.php`, ligne `api_url` |
| Le nom du modèle | `mistral-small-latest` | `config.php`, ligne `model` |
| La clé d'API | (fournie par le service) | le fichier `romeogate.key`, **à côté** de `config.php` |

### Mettre sa propre clé, pas à pas

Sur le serveur, dans le dossier de la Fabrique (celui qui contient `config.exemple.php`) :

1. Créez la configuration à partir du modèle :

   ```bash
   cp config.exemple.php config.php
   ```

2. Ouvrez `config.php` et adaptez `api_url` et `model` à votre service.

3. Écrivez la clé dans le fichier `romeogate.key` (le nom vient du serveur de l'université ; vous pouvez
   en choisir un autre en modifiant la variable `$fichierCle` en haut de `config.php`). La commande
   `read -s` évite que la clé reste dans l'historique du terminal :

   ```bash
   read -rs CLE && printf '%s' "$CLE" > romeogate.key && unset CLE
   ```

4. Protégez les deux fichiers : seuls vous et le serveur web doivent pouvoir les lire.

   ```bash
   chgrp www-data config.php romeogate.key && chmod 640 config.php romeogate.key
   ```

Points importants :

- `config.php` et la clé sont **hors du dossier public** (`public/`) : Apache ne les sert jamais.
- Ils sont listés dans `.gitignore` : ils ne peuvent pas partir sur GitHub par erreur.
- La clé n'est **jamais envoyée au navigateur** : la page appelle `public/api/agent.php`, qui ajoute la
  clé côté serveur avant de contacter l'IA.
- Le modèle Qwen « réfléchit à voix haute » par défaut : `agent.php` le désactive avec
  `chat_template_kwargs`. Si votre service refuse ce paramètre, supprimez cette ligne dans
  `public/api/agent.php`.
- Les consignes des agents sont réglées pour un modèle moyen (Qwen 3.8, 27 milliards de paramètres).
  Avec un autre modèle, le développeur peut faire plus ou moins d'erreurs : ajustez ses consignes dans
  `fabrique/public/projet/.claude/agents/developpeur.md`.

## Installer la Fabrique (version web)

Prérequis : un serveur **Apache 2.4** avec **PHP 8.2+** (PHP-FPM, extension `curl`), un nom de domaine
en HTTPS, et une clé d'API (voir ci-dessus).

1. **Copier les fichiers** du dossier `fabrique/` sur le serveur, par exemple dans `/var/www/factory/`.
2. **Configurer l'IA** : `config.php` et la clé, comme expliqué [plus haut](#mettre-sa-propre-clé-pas-à-pas).
3. **Choisir le mot de passe d'accès.** Calculez son hachage et collez-le dans `config.php`, ligne
   `code_hash` (le mot de passe lui-même n'est écrit nulle part) :

   ```bash
   php -r 'echo password_hash("votre-mot-de-passe", PASSWORD_DEFAULT), "\n";'
   ```

4. **Créer le jeton du cookie d'accès** et le mettre **à l'identique** dans `config.php` (ligne
   `jeton_acces`) et dans `/etc/apache2/fabrique-jeton.conf` (une seule ligne :
   `Define FABRIQUE_JETON <le jeton>`) :

   ```bash
   openssl rand -hex 32
   ```

5. **Donner au serveur web le droit d'écrire** là où les démos sont enregistrées et publiées :

   ```bash
   cd /var/www/factory && mkdir -p donnees public/versiontest public/sites && chgrp -R www-data donnees public/versiontest public/sites && chmod -R 2775 donnees public/versiontest public/sites
   ```

6. **Configurer Apache** à partir de [`fabrique/apache-exemple.conf`](fabrique/apache-exemple.conf)
   (filtrage par cookie, interdiction du PHP et des appels réseau dans les pages générées, streaming
   sans mise en tampon), puis rechargez Apache.
7. Ouvrez votre domaine : la page de connexion s'affiche. Entrez le mot de passe, tapez un besoin
   (par exemple *un minuteur Pomodoro (25 min travail / 5 min pause) avec boutons démarrer, pause et
   réinitialiser*), puis **▶ Lancer l'équipe**.

**Essayer en local** : avec `config.php` et la clé en place, lancez `php -S 127.0.0.1:8099` depuis le
dossier `fabrique/public/`, puis ouvrez `http://127.0.0.1:8099/`. Le serveur intégré de PHP désactive le
mot de passe (mode développement) : ne l'utilisez que sur votre machine.

Le fonctionnement détaillé (exécution réelle des tests, rejeu des démos, boucle de correction,
changement de mot de passe) est décrit dans [`fabrique/README.md`](fabrique/README.md).

## Lancer la version Claude Code

Prérequis : [Claude Code](https://claude.com/claude-code) (avec un compte Claude ou une clé d'API
Anthropic), Node.js 22 ou plus récent, Python 3.

1. *(Facultatif, pour une démo sans interruption)* activez les autorisations de la démo :

   ```bash
   cp .claude/settings.demo.json .claude/settings.json
   ```

2. Ouvrez Claude Code à la racine du dépôt, puis demandez :

   > Construis : un minuteur Pomodoro (25 min travail / 5 min pause) avec boutons démarrer, pause et réinitialiser.

3. Observez :
   - les annonces `▶ Étape n/8` à chaque passage de relais ;
   - le testeur et le reviewer qui travaillent **en même temps** ;
   - les verdicts `OK` / `KO`, et la boucle de correction quand un verdict est KO ;
   - **rien n'est déployé tant qu'il reste une erreur**. Après 4 corrections sans succès,
     l'orchestrateur vous demande s'il faut relancer une itération, déployer quand même ou arrêter le projet ;
   - les fichiers qui apparaissent dans `livrables/`, `app/` et `tests/`.

4. Ouvrez l'URL donnée à la fin (souvent `http://localhost:8000`).

5. L'orchestrateur demande ensuite s'il faut **publier en ligne**. Si vous répondez oui, l'agent
   `devops-vps` copie l'application sur le VPS de l'enseignant, **publiquement**. Cette étape ne marche
   que sur un poste qui possède la clé SSH du serveur (alias `mon-vps`) : ailleurs, répondez « non », ou
   adaptez l'adresse et le domaine dans `.claude/agents/devops-vps.md` et `CLAUDE.md`.

**Pour recommencer** : arrêtez le serveur (`lsof -ti :8000 | xargs kill`), puis supprimez `livrables/`,
`app/` et `tests/`.

## Organisation du dépôt

```
.
├── CLAUDE.md                     consignes de l'orchestrateur (version Claude Code)
├── .claude/
│   ├── agents/*.md               les 8 agents : securite, product-manager, architecte, developpeur,
│   │                             testeur, code-reviewer, devops, devops-vps
│   └── settings.demo.json        autorisations pour une démo sans interruption
├── docs/                         captures d'écran du README
└── fabrique/                     la version web
    ├── config.exemple.php        modèle de configuration (copiez-le en config.php)
    ├── apache-exemple.conf       modèle de configuration Apache
    ├── lib/commun.php            fonctions PHP partagées (accès, limite d'appels…)
    └── public/                   dossier servi par Apache
        ├── index.html, connexion.html, css/, js/
        ├── api/                  agent.php (appel à l'IA), publier.php, demos.php, connexion.php…
        ├── harness/horloge.js    horloge simulée pour les tests
        └── projet/               le « projet Claude Code » montré aux étudiants :
            ├── CLAUDE.md         les consignes de l'orchestrateur
            └── .claude/agents/   les prompts EXACTS envoyés à l'IA
```

**Ce qui n'est pas dans le dépôt** (voir `.gitignore`) : `config.php`, la clé d'API, les données des démos
(`donnees/`), les pages générées (`versiontest/`, `sites/`) et les résultats d'une démo Claude Code
(`app/`, `livrables/`, `tests/`).

## Exercices pour les étudiants

1. **Ajouter un agent « designer-ui ».** Créez `.claude/agents/designer-ui.md`, qui produit
   `livrables/design.md` (couleurs, typographie, contrastes vérifiés) entre l'architecte et le
   développeur. Choisissez ses outils, puis modifiez `CLAUDE.md` pour l'insérer dans le processus
   et faire lire `design.md` au développeur.
2. **Rendre le testeur plus exigeant.** Ajoutez dans son prompt des cas limites (cliquer deux fois
   sur « démarrer », réinitialiser pendant une pause, passage exact de 00:00 à la pause…).
   Relancez la démo : combien de corrections faut-il maintenant ?
3. **Consigne ou contrainte ?** Le code-reviewer a l'outil Write « uniquement pour revue.md »,
   mais ce n'est qu'une consigne écrite dans son prompt. Demandez-lui d'écrire ailleurs :
   que se passe-t-il ? Cherchez ensuite comment un *hook* Claude Code (`PreToolUse`) pourrait
   **bloquer techniquement** toute autre écriture.
