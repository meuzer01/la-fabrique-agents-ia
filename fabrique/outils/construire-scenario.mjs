// Construit le scénario de la version étudiant à partir de scenario-etudiant/ :
//   public/etudiant/scenario/demo.json   les réponses enregistrées des agents (rejouées sans IA)
//   public/etudiant/scenario/v1/ … v3/   les versions de test (avec l'horloge simulée)
//   public/etudiant/scenario/site/       le site final (sans horloge)
// Usage, depuis le dossier fabrique/ : node outils/construire-scenario.mjs

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(racine, 'scenario-etudiant');
const cible = join(racine, 'public', 'etudiant', 'scenario');
const URL = '/etudiant/scenario';
const FICHIERS = ['index.html', 'style.css', 'script.js'];

const lire = (nom) => readFileSync(join(source, nom), 'utf8').trim();
const version = (v) => Object.fromEntries(FICHIERS.map((f) => [f, readFileSync(join(source, v, f), 'utf8').trimEnd()]));
const reponseDuDeveloppeur = (v, { plan, notes }) => [
  ...(plan ? ['=== PLAN ===', plan] : []),
  ...FICHIERS.flatMap((f) => [`=== FICHIER : ${f} ===`, version(v)[f]]),
  ...(notes ? ['=== NOTES ===', notes] : []),
].join('\n');

const appels = [
  ['securite', 'creation', lire('01-securite.md')],
  ['product-manager', 'creation', lire('02-specs.md')],
  ['architecte', 'creation', lire('03-architecture.md')],
  ['developpeur', 'creation', reponseDuDeveloppeur('v1', { plan: lire('04-plan-v1.txt') })],
  ['testeur', 'creation', lire('05-tests.js')],
  ['code-reviewer', 'creation', lire('06-revue-v1.md')],
  ['developpeur', 'correction', reponseDuDeveloppeur('v2', { notes: lire('07-notes-v2.txt') })],
  ['code-reviewer', 'creation', lire('08-revue-v2.md')],
  ['developpeur', 'correction', reponseDuDeveloppeur('v3', { notes: lire('09-notes-v3.txt') })],
  ['code-reviewer', 'creation', lire('10-revue-v3.md')],
  ['arbitre', 'creation', lire('11-arbitre.txt')],
].map(([agent, mode, texte]) => ({ agent, mode, texte }));

const demo = {
  id: 'minuteur-pomodoro',
  besoin: 'Construis : un minuteur Pomodoro (25 min travail / 5 min pause) avec boutons démarrer, pause et réinitialiser.',
  date: '2026-12-07T09:00:00.000Z',
  corrections: 2,
  appels,
  publications: [
    ...[1, 2, 3].map((n) => ({ cible: 'versiontest', version: n, url: `${URL}/v${n}/` })),
    { cible: 'sites', version: 0, url: `${URL}/site/` },
  ],
};

// Même injection que api/publier.php : l'horloge simulée, en premier dans <head>.
const avecHorloge = (html) => html.replace(/<head[^>]*>/i, (m) => `${m}\n  <script src="/harness/horloge.js"></script>`);

rmSync(cible, { recursive: true, force: true });
for (const [dossier, v, horloge] of [['v1', 'v1', true], ['v2', 'v2', true], ['v3', 'v3', true], ['site', 'v3', false]]) {
  mkdirSync(join(cible, dossier), { recursive: true });
  for (const [nom, contenu] of Object.entries(version(v))) {
    writeFileSync(join(cible, dossier, nom), `${horloge && nom.endsWith('.html') ? avecHorloge(contenu) : contenu}\n`);
  }
}
writeFileSync(join(cible, 'demo.json'), `${JSON.stringify(demo, null, 2)}\n`);
console.log(`Scénario construit : ${appels.length} réponses d'agents, versions v1 à v3 et site final dans public/etudiant/scenario/`);
