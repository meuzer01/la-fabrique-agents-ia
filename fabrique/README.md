# La Fabrique

Version web et visuelle de l'équipe d'agents : on tape un besoin, et l'on **voit** l'orchestrateur
déléguer chaque étape, les fichiers circuler d'un agent à l'autre, le code s'écrire, les tests
cliquer tout seuls et la boucle de correction tourner.

**En ligne : https://factory.fmeuzeret.mmi-troyes.fr**

## Utilisation en cours

1. **Tout le site est protégé par mot de passe** : sans lui, toute adresse (page, fichiers, démos,
   sites produits) renvoie vers la page de connexion. Une fois connecté, le navigateur reste autorisé
   30 jours ; le bouton **⎋** en haut à droite déconnecte.
2. Tapez le besoin (par exemple le minuteur Pomodoro), puis **▶ Lancer l'équipe**.
3. **Pas à pas** : l'orchestrateur attend un clic sur « Continuer ▶ » avant chaque passage de relais,
   pour laisser le temps d'expliquer.
4. Cliquez sur un **agent** pour voir son rôle, ses outils (le moindre privilège) et son fichier `.md`
   annoté. Cliquez sur l'**orchestrateur** pour voir `CLAUDE.md`, l'étape en cours surlignée, et son code.
5. **? Comment ça marche** : les 4 idées clés, l'anatomie d'un projet Claude Code et d'un fichier d'agent.
6. **↺ Rejouer une démo** : chaque démo terminée est enregistrée. Le rejeu n'appelle pas l'IA ; les
   tests, eux, sont réellement réexécutés. C'est la **roue de secours** si le Wi-Fi ou le serveur
   d'IA flanche en cours. Le rejeu est **ralenti** (×3 par défaut) pour laisser le temps de lire
   chaque étape : le menu voisin règle la vitesse (rapide, ×2, ×3, ×4), même pendant un rejeu.

**L'agent de sécurité** passe en premier. Il n'accepte que les petits projets d'une page simple
(chronomètre, minuteur, compteur…) et refuse toute action sur le serveur, toute attaque, tout
framework lourd et tout projet trop gros, en proposant gentiment une idée simple à la place. Le serveur
lit lui-même son verdict : `agent.php` refuse de faire travailler le product-manager sur une demande
non validée, même si quelqu'un contourne la page. Ses consignes sont dans
`public/projet/.claude/agents/securite.md`.

Le développeur est volontairement **débutant** à la création : il glisse 3 erreurs. Au bilan, un tableau
montre qui les a trouvées (Test Engineer, Code Reviewer, personne), avec des questions pour lancer la
discussion ; chaque question ouvre une réponse possible pour l'enseignant.

**La boucle de correction** : dès la 1re correction, le développeur corrige tout sans ajouter d'erreur.
Pour la classe, c'est le débutant qui apprend de ses erreurs : rien n'affiche de « mode pro ». En coulisse,
`agent.php` ne lui envoie que la section « MODE : CORRECTION » de son fichier (la consigne « glisse 3 erreurs »
ne lui est plus montrée) et baisse la température de l'IA à 0,1.
Si un test échoue encore après une correction, le **Test Engineer revérifie ce test** face aux
spécifications (2 fois au plus par démo) : un test faux est corrigé, un test juste est gardé.
**Rien n'est déployé tant qu'il reste une erreur.**
Après 4 corrections sans succès, une boîte d'alerte demande quoi faire : relancer une itération,
déployer quand même ou arrêter le projet. En rejeu, « relancer » n'est possible que si la démo
enregistrée contient une correction de plus.

## La version étudiant : https://factory.fmeuzeret.mmi-troyes.fr/etudiant/

Une page **sans mot de passe**, que les étudiants peuvent relire autant de fois qu'ils veulent :

- un clic sur **▶ Lecture de la démo** (une flèche clignote dessus tant qu'on n'a jamais cliqué) ;
- la démo **tape elle-même** la demande du minuteur Pomodoro : la zone de saisie est verrouillée ;
- le scénario est rejoué en **lent ×2** (réglable), la case **Pas à pas** reste disponible,
  le menu « Rejouer une démo » n'apparaît pas ;
- le déroulé est toujours le même : v1 (2 tests en échec, 2 problèmes de revue) → correction n°1
  → v2 (tests OK, 1 problème de revue restant) → correction n°2 → v3 tout au vert → site final ;
- pendant les corrections, on voit le développeur **modifier seulement les lignes concernées** (en rouge
  les lignes retirées, en vert les lignes tapées), au lieu de tout retaper ;
- le bilan affiche les questions de discussion **sans** les réponses.

**Aucun appel à l'IA, aucune publication** pendant la lecture : le scénario est écrit à la main dans
`scenario-etudiant/` (réponses des agents et code des versions v1, v2, v3). Les fichiers servis sont dans
`public/etudiant/scenario/` ; après une modification du scénario, reconstruisez-les :

```bash
node outils/construire-scenario.mjs
```

Les tests du Test Engineer sont tout de même **réellement exécutés** dans le navigateur, sur ces versions fixes.
Apache laisse passer sans mot de passe `/etudiant/` et les fichiers dont la page a besoin (`js/`, `css/`,
`projet/`, `harness/`, dont le code est public sur GitHub) ; tout le reste demande toujours le mot de passe.

Dans la version enseignant aussi, le **rejeu** d'une démo montre les corrections ligne par ligne.

## Comment les tests sont-ils exécutés pour de vrai ?

1. Chaque version du développeur est publiée dans `versiontest/<projet>/v1/`, `v2/`…, avec un script
   d'**horloge simulée** (`harness/horloge.js`) qui remplace `setInterval`, `setTimeout` et `Date`.
2. Le Test Engineer (Qwen) écrit des tests en JavaScript avec un petit vocabulaire :
   `t.cliquer()`, `t.texte()`, `t.avancerMinutes()`, `t.egal()`…
3. Le navigateur de l'enseignant charge la version dans une fenêtre et exécute les tests : les clics
   sont réels, et 25 minutes passent en un instant.
4. Le rapport est rédigé à partir des résultats réels. Les tests sont écrits une fois, puis rejoués
   sur chaque version : ce sont des tests de non-régression.

La version finale, sans horloge simulée, est publiée par le devops dans `sites/<projet>/`.

## Organisation des fichiers

```
fabrique/
├── config.exemple.php        modèle de configuration (le vrai config.php reste sur le serveur)
├── lib/commun.php            fonctions PHP partagées (accès, limite d'appels…)
├── scenario-etudiant/        le scénario écrit à la main de la version étudiant
├── outils/construire-scenario.mjs   le transforme en fichiers servis (public/etudiant/scenario/)
└── public/                   dossier servi par Apache
    ├── index.html            la page (aussi servie à /etudiant/, par un lien symbolique)
    ├── etudiant/             la version étudiant, sans mot de passe
    ├── css/fabrique.css
    ├── js/
    │   ├── orchestrateur.js  ← l'orchestrateur : suit CLAUDE.md étape par étape
    │   ├── ia.js             appels aux agents (streaming, relances, enregistrement, rejeu)
    │   ├── banc-de-test.js   exécution réelle des tests dans une iframe
    │   ├── main.js           affichage (chaîne, fenêtres en direct, fiches, bilan)
    │   ├── contenu.js        textes pédagogiques et avatars des agents
    │   └── rendu.js          Markdown et coloration du code
    ├── projet/               ← le « projet Claude Code » montré aux étudiants
    │   ├── CLAUDE.md
    │   └── .claude/agents/*.md   les prompts EXACTS envoyés à Qwen
    ├── harness/horloge.js    horloge simulée, injectée dans les versions de test
    ├── api/
    │   ├── agent.php         fait travailler un agent (Qwen, en streaming)
    │   ├── publier.php       publie dans versiontest/ ou sites/
    │   ├── demos.php         enregistre et liste les démos
    │   ├── connexion.php     code d'accès
    │   └── sante.php         diagnostic du streaming
    ├── versiontest/          versions de test (créées pendant les démos)
    └── sites/                sites finaux (créés pendant les démos)
```

Pour modifier le comportement d'un agent, il suffit d'éditer son fichier
`public/projet/.claude/agents/<agent>.md` : c'est exactement ce que reçoit Qwen.

## Sécurité

- **Accès par mot de passe** : la page `connexion.html` vérifie le mot de passe (stocké uniquement
  haché) et pose un cookie contenant un jeton secret. **Apache** refuse toute page ou tout fichier sans
  ce cookie, et chaque script de `api/` le vérifie aussi.
- La clé de l'API et `config.php` sont hors du dossier public.
- **Moindre privilège côté serveur** : `agent.php` ne transmet à chaque agent que les fichiers qu'il
  a le droit de lire, quoi que la page envoie.
- Les pages générées par l'IA (`versiontest/`, `sites/`) n'acceptent que du HTML, du CSS et du JS,
  n'exécutent jamais de PHP, et leur politique de sécurité (CSP) leur interdit tout appel réseau.

## Changer le mot de passe

Sur le VPS, deux choses : le nouveau hachage, et un nouveau jeton (ce qui déconnecte tout le monde).

1. Calculer le hachage, puis le coller dans `/var/www/factory/config.php` (ligne `code_hash`) :

   ```bash
   ssh mon-vps 'php -r "echo password_hash(\"nouveau-mot-de-passe\", PASSWORD_DEFAULT), PHP_EOL;"'
   ```

2. Générer un nouveau jeton et le mettre **à l'identique** dans `config.php` (ligne `jeton_acces`) et
   dans `/etc/apache2/fabrique-jeton.conf` (`Define FABRIQUE_JETON …`), puis recharger Apache :

   ```bash
   ssh mon-vps 'openssl rand -hex 32'
   ```

   ```bash
   ssh mon-vps 'sudo systemctl reload apache2'
   ```

## Déployer une modification

Depuis ce dossier :

```bash
rsync -rlt --exclude config.php --exclude romeogate.key --exclude 'donnees/' --exclude 'public/versiontest/*' --exclude 'public/sites/*' --exclude '.DS_Store' ./ mon-vps:/var/www/factory/
```

## Si la démo rame

Le serveur d'IA de l'université est partagé : certaines requêtes restent bloquées ou ralentissent.
La Fabrique relance automatiquement un appel sans réponse pendant 15 s, ou anormalement lent
(4 essais au maximum), et le signale dans le journal de l'orchestrateur. Le fichier
`/var/www/factory/donnees/journal-ia.log` note la durée de chaque appel, sans contenu.
En cours, en cas de gros souci : **rejouez une démo enregistrée**.
