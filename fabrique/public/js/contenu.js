// Contenu pédagogique de la Fabrique : qui fait quoi, avec quels outils, et pourquoi.

export const AGENTS = {
  securite: {
    nom: 'Sécurité',
    couleur: '#0f766e',
    mission: 'Contrôle la demande du client : seuls les petits projets d’une page sont acceptés.',
    lit: ['la demande du client'],
    ecrit: ['livrables/controle.md'],
    outils: ['Read', 'Write'],
    pourquoi: "Il lit la demande et écrit son verdict, rien d'autre. Il ne peut ni coder, ni exécuter quoi que ce soit : même trompé, il ne pourrait pas faire de dégâts.",
  },
  'product-manager': {
    nom: 'Product manager',
    couleur: '#7c3aed',
    mission: 'Comprend le besoin et écrit les spécifications.',
    lit: ['le besoin (validé par la sécurité)'],
    ecrit: ['livrables/specs.md'],
    outils: ['Read', 'Write'],
    pourquoi: "Il rédige un document : il n'a besoin ni de modifier du code (Edit) ni d'exécuter des commandes (Bash).",
  },
  architecte: {
    nom: 'Architecte',
    couleur: '#2563eb',
    mission: 'Conçoit la structure : fichiers, id, état, fonctions. Sans code.',
    lit: ['specs.md'],
    ecrit: ['livrables/architecture.md'],
    outils: ['Read', 'Write'],
    pourquoi: "Il dessine les plans, il ne construit pas. Sans Edit ni Bash, il ne peut pas « déborder » sur le travail du développeur.",
  },
  developpeur: {
    nom: 'Développeur',
    couleur: '#ea580c',
    badge: 'débutant',
    mission: 'Écrit le code dans app/, puis le corrige quand on lui renvoie les rapports.',
    lit: ['specs.md', 'architecture.md', 'en correction : rapport-tests.md, revue.md'],
    ecrit: ['app/index.html', 'app/style.css', 'app/script.js'],
    outils: ['Read', 'Write', 'Edit'],
    pourquoi: "Il écrit du code, mais n'a pas Bash : il ne peut pas lancer les tests lui-même… ni les trafiquer.",
  },
  testeur: {
    nom: 'Test Engineer',
    couleur: '#16a34a',
    mission: 'Écrit de vrais tests pour chaque critère, les fait exécuter, rédige le rapport.',
    lit: ['specs.md', 'architecture.md (jamais le code : tests « boîte noire »)'],
    ecrit: ['livrables/rapport-tests.md'],
    outils: ['Read', 'Write', 'Bash'],
    pourquoi: "Il a Bash pour exécuter les tests, mais pas Edit : il constate les bugs, il ne les corrige pas.",
  },
  'code-reviewer': {
    nom: 'Code Reviewer',
    couleur: '#dc2626',
    mission: 'Relit le code : qualité, sécurité, accessibilité. Ne modifie jamais rien.',
    lit: ['specs.md', 'architecture.md', 'le code de app/'],
    ecrit: ['livrables/revue.md'],
    outils: ['Read', 'Glob', 'Grep', 'Write'],
    pourquoi: "Glob et Grep pour fouiller le code, Write uniquement pour sa revue. Sans Edit, il ne peut pas « corriger en douce ».",
  },
  devops: {
    nom: 'DevOps',
    couleur: '#475569',
    mission: 'Publie la version finale et donne son adresse.',
    lit: ['app/'],
    ecrit: ['(rien : il copie)'],
    outils: ['Read', 'Bash'],
    pourquoi: "Il lit et exécute des commandes de copie, mais ne peut écrire aucun fichier du projet.",
  },
};

export const ORCHESTRATEUR = {
  nom: 'Orchestrateur',
  couleur: '#b45309',
};

export const ETAPES = [
  { n: 1, titre: 'Contrôler' },
  { n: 2, titre: 'Spécifier' },
  { n: 3, titre: 'Concevoir' },
  { n: 4, titre: 'Coder' },
  { n: 5, titre: 'Tester ∥ Relire' },
  { n: 6, titre: 'Corriger' },
  { n: 7, titre: 'Publier' },
  { n: 8, titre: 'Bilan' },
];

// Ce que vérifie l'agent de sécurité (affiché pendant son contrôle).
export const CRITERES_SECURITE = [
  'Une seule page : HTML + CSS + JavaScript',
  'Un petit projet, faisable par un grand débutant',
  'Aucune action sur le serveur (VPS, commandes…)',
  'Aucune attaque, même « pour tester »',
  'Aucun framework lourd (Symfony, React…)',
];

// Idées de projets simples, proposées en cas de refus (un clic remplit la demande).
export const IDEES = [
  'Construis : un chronomètre avec les boutons démarrer, pause et remise à zéro.',
  'Construis : un minuteur Pomodoro (25 min travail / 5 min pause) avec boutons démarrer, pause et réinitialiser.',
  'Construis : un compteur de clics avec un bouton +1, un bouton −1 et un bouton remise à zéro.',
  'Construis : un convertisseur de degrés Celsius en Fahrenheit.',
  'Construis : un générateur de couleur au hasard qui affiche le code hexadécimal.',
];

export const OUTILS = {
  Read: 'lire un fichier',
  Write: 'créer ou remplacer un fichier',
  Edit: 'modifier une partie d’un fichier',
  Bash: 'exécuter des commandes',
  Glob: 'chercher des fichiers par leur nom',
  Grep: 'chercher du texte dans les fichiers',
};
export const TOUS_LES_OUTILS = Object.keys(OUTILS);

// Explications de l'en-tête (frontmatter) d'un fichier d'agent.
export const ENTETE = {
  name: "L'identifiant de l'agent : c'est par ce nom que l'orchestrateur l'appelle.",
  description: "Quand faire appel à lui. L'orchestrateur lit cette phrase pour choisir le bon agent.",
  tools: 'Les seuls outils autorisés. Tout le reste lui est interdit : c’est le moindre privilège.',
  model: 'Le modèle de langage utilisé. Ici, Qwen 3.8 de l’université de Reims.',
};

// Petits robots dessinés en SVG. Chaque rôle a son accessoire.
const ACCESSOIRES = {
  securite: '<path d="M50 36l9 3.5v7.5c0 6-4 10-9 12-5-2-9-6-9-12v-7.5z" fill="#fff" stroke="#134e4a" stroke-width="2.2"/><path d="M45.5 47.5l3 3 6-6.5" fill="none" stroke="#0f766e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  'product-manager': '<rect x="40" y="38" width="16" height="20" rx="2" fill="#fff" stroke="#3b0764" stroke-width="2"/><rect x="44" y="35" width="8" height="5" rx="1" fill="#3b0764"/><path d="M43 45h10M43 49h10M43 53h6" stroke="#3b0764" stroke-width="1.6"/>',
  architecte: '<path d="M14 20a18 14 0 0 1 36 0z" fill="#facc15" stroke="#854d0e" stroke-width="2"/><rect x="11" y="19" width="42" height="4" rx="2" fill="#eab308"/>',
  developpeur: '<circle cx="50" cy="48" r="9" fill="#fff" stroke="#dc2626" stroke-width="2.5"/><text x="50" y="52.5" text-anchor="middle" font-size="12" font-weight="800" fill="#dc2626" font-family="system-ui">A</text>',
  testeur: '<circle cx="47" cy="45" r="8" fill="rgba(255,255,255,.7)" stroke="#14532d" stroke-width="3"/><path d="M53 51l7 7" stroke="#14532d" stroke-width="4" stroke-linecap="round"/>',
  'code-reviewer': '<g fill="none" stroke="#450a0a" stroke-width="2.2"><circle cx="24" cy="31" r="6"/><circle cx="40" cy="31" r="6"/><path d="M30 31h4"/></g><path d="M48 58l10-14 3 2-10 14-4 1z" fill="#ef4444" stroke="#450a0a" stroke-width="1.5"/>',
  devops: '<g transform="translate(42 38)"><rect width="16" height="6" rx="1.5" fill="#1e293b"/><rect y="8" width="16" height="6" rx="1.5" fill="#1e293b"/><rect y="16" width="16" height="6" rx="1.5" fill="#1e293b"/><circle cx="12" cy="3" r="1.3" fill="#4ade80"/><circle cx="12" cy="11" r="1.3" fill="#4ade80"/><circle cx="12" cy="19" r="1.3" fill="#facc15"/></g>',
  orchestrateur: '<path d="M22 50l10 4 10-4-10-3z" fill="#1f2937"/><path d="M46 40l14-16" stroke="#1f2937" stroke-width="2.5" stroke-linecap="round"/><circle cx="60" cy="23" r="2" fill="#fff" stroke="#1f2937"/>',
};

export function avatar(id, couleur) {
  const lunettes = id === 'code-reviewer';
  return `<svg viewBox="0 0 64 64" aria-hidden="true" class="robot">
    <line x1="32" y1="6" x2="32" y2="14" stroke="#1f2937" stroke-width="2.5"/>
    <circle class="antenne" cx="32" cy="6" r="3.5" fill="${couleur}"/>
    <rect x="10" y="14" width="44" height="38" rx="11" fill="${couleur}"/>
    <rect x="15" y="21" width="34" height="20" rx="7" fill="#fff" opacity=".93"/>
    <g class="yeux"><circle cx="24" cy="31" r="${lunettes ? 2.6 : 3.4}" fill="#1f2937"/><circle cx="40" cy="31" r="${lunettes ? 2.6 : 3.4}" fill="#1f2937"/></g>
    <path d="M26 46q6 4 12 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${ACCESSOIRES[id] || ''}
  </svg>`;
}
