// L'ORCHESTRATEUR — il suit CLAUDE.md à la lettre.
// Il ne code pas et ne rédige rien : il délègue chaque étape à un agent,
// transmet les FICHIERS d'un agent à l'autre et lit les verdicts.
// (Dans Claude Code, ce rôle est tenu par un modèle de langage qui lit CLAUDE.md.)

import * as ia from './ia.js';
import { compilerTests, executerTests, rediger as redigerRapport } from './banc-de-test.js';

export const CORRECTIONS_AVANT_ALERTE = 4; // au-delà, l'orchestrateur demande aux humains quoi faire
export const REVISIONS_DE_TESTS_MAX = 2;  // le Test Engineer peut revérifier ses tests qui échouent encore

export async function orchestrer(besoin, ui, projet = nommerProjet(besoin)) {
  const disque = {};      // les fichiers partagés : seul moyen de communication entre agents
  const passages = [];    // chaque passage Test Engineer ∥ Code Reviewer, pour le bilan
  let tests = null;       // écrits une seule fois, puis rejoués sur chaque nouvelle version
  let texteDesTests = ''; // tests/tests.js
  let revisionsDeTests = 0;

  ui.demarrer(projet, besoin);

  // Étape 1 — securite → livrables/controle.md : rien ne démarre sans son feu vert
  await ui.relais(1, ['securite'], 'Contrôler la demande du client avant de lancer l’équipe');
  const controle = await verifierDemande();
  if (!controle.accepte) {
    ui.refus(controle.message);
    return; // l'équipe ne travaille pas
  }

  // Étape 2 — product-manager → livrables/specs.md
  await ui.relais(2, ['product-manager'], 'Rédiger les spécifications à partir du besoin');
  await ui.transfert('securite', 'product-manager', 'besoin validé');
  disque.specs = await rediger('product-manager', 'livrables/specs.md', { besoin });

  // Étape 3 — architecte → livrables/architecture.md
  await ui.relais(3, ['architecte'], 'Concevoir la structure à partir de specs.md');
  await ui.transfert('product-manager', 'architecte', 'specs.md');
  disque.architecture = await rediger('architecte', 'livrables/architecture.md', { specs: disque.specs });

  // Étape 4 — developpeur → app/ (version 1, publiée dans versiontest/)
  await ui.relais(4, ['developpeur'], 'Écrire le code dans app/ (version 1)');
  await ui.transfert('architecte', 'developpeur', 'specs.md + architecture.md');
  let version = 1;
  let code = await coder({ mode: 'creation', numero: 1, cible: version });
  const bugsSecrets = code.secrets;
  let url = await publierVersionDeTest(version, code.fichiers);

  // Étapes 5 et 6 — Test Engineer ∥ Code Reviewer, puis boucle de correction.
  // Rien n'est déployé tant qu'il reste une erreur. Après 4 allers-retours sans succès,
  // l'orchestrateur s'arrête et demande aux humains : déployer quand même, relancer, ou arrêter.
  let corrections = 0;
  let limite = CORRECTIONS_AVANT_ALERTE;
  let issue = 'reussi'; // 'reussi' | 'force' (déployé malgré des erreurs) | 'arrete'
  let qualite;
  for (;;) {
    await ui.relais(5, ['testeur', 'code-reviewer'], `Contrôler la version v${version}, en parallèle`);
    await ui.transfert('developpeur', 'testeur', `app/ v${version}`);
    qualite = await controler(version, url, code.fichiers);
    passages.push({ version, ...qualite });
    await ui.verdicts(version, qualite);

    if (qualite.testsOk && qualite.revueOk) break;
    // En rejeu, la démo enregistrée peut ne plus contenir de correction : on demande aussi.
    const plusDeCorrectionEnregistree = ia.enRejeu() && !ia.rejeuContient('developpeur');
    if (corrections >= limite || plusDeCorrectionEnregistree) {
      const choix = await ui.alerte({ corrections, qualite, relancePossible: !plusDeCorrectionEnregistree });
      if (choix === 'deployer') {
        issue = 'force';
        ui.note('Décision humaine : on déploie malgré les erreurs restantes.');
        break;
      }
      if (choix === 'arreter') {
        issue = 'arrete';
        ui.note('Décision humaine : projet arrêté, rien ne sera déployé.');
        break;
      }
      ui.note('Décision humaine : une itération de correction de plus.');
      limite = corrections + 1;
    }
    corrections++;
    version++;
    await ui.relais(6, ['developpeur'], `Correction n°${corrections} : corriger app/ à partir des deux rapports`, corrections);
    await ui.transfert('testeur', 'developpeur', 'rapport-tests.md');
    await ui.transfert('code-reviewer', 'developpeur', 'revue.md');
    code = await coder({
      mode: 'correction',
      numero: corrections,
      cible: version,
      code: code.fichiers,
      rapport: qualite.rapport,
      revue: qualite.revue,
    });
    url = await publierVersionDeTest(version, code.fichiers);
  }

  // Étape 7 — devops → sites/<projet>/ (jamais si le projet a été arrêté)
  let adresse = null;
  if (issue !== 'arrete') {
    await ui.relais(7, ['devops'], issue === 'force'
      ? 'Publier la version finale dans sites/ (malgré les erreurs, sur décision humaine)'
      : 'Publier la version finale dans sites/ : tous les contrôles sont au vert');
    await ui.transfert('developpeur', 'devops', `app/ v${version}`);
    adresse = await deployer(code.fichiers);
  } else {
    ui.travail('devops', 'attente', 'Rien à publier : projet arrêté');
  }

  // Étape 8 — bilan (et l'arbitre compare les erreurs glissées avec celles trouvées)
  await ui.relais(8, [], issue === 'arrete' ? 'Faire le bilan : projet arrêté, rien n’a été publié' : 'Faire le bilan de la démo');
  const arbitrage = bugsSecrets ? await arbitrer(bugsSecrets, passages) : [];
  ui.bilan({ projet, besoin, corrections, version, adresse, issue, passages, bugsSecrets, arbitrage, revisionsDeTests, fichiers: code.fichiers });
  await ia.enregistrerDemo({ id: projet, besoin, date: new Date().toISOString(), corrections });

  // ——— Ce que l'orchestrateur demande à chaque agent ———

  async function verifierDemande() {
    // Démo enregistrée avant l'arrivée de l'agent de sécurité : rien à rejouer pour lui.
    if (ia.enRejeu() && !ia.rejeuContient('securite')) {
      ui.travail('securite', 'ok', 'Démo enregistrée avant mon arrivée');
      return { accepte: true };
    }
    ui.travail('securite', 'travail', 'Je lis la demande du client…');
    const vue = ui.vueSecurite(besoin);
    const texte = await ia.faireTravailler({ agent: 'securite', contexte: { besoin }, surMorceau: vue.maj });
    const resultat = lireControle(texte);
    vue.fin(resultat);
    ui.ecrire('livrables/controle.md', texte.trim(), 'securite');
    ui.travail('securite', resultat.accepte ? 'ok' : 'ko', resultat.accepte ? 'Demande acceptée ✅' : 'Demande refusée ⛔');
    return resultat;
  }

  async function rediger(agent, chemin, contexte) {
    ui.travail(agent, 'travail', `J'écris ${chemin.split('/').pop()}…`);
    const vue = ui.vueDocument(agent, chemin);
    const texte = await ia.faireTravailler({ agent, contexte, surMorceau: vue.maj });
    vue.fin(texte);
    ui.ecrire(chemin, texte.trim(), agent);
    ui.travail(agent, 'fini', `${chemin.split('/').pop()} est prêt`);
    return texte.trim();
  }

  async function coder({ mode, numero, cible, code: ancien, rapport, revue }) {
    const contexte = { specs: disque.specs, architecture: disque.architecture };
    if (mode === 'correction') Object.assign(contexte, { code: ancien, rapport, revue });
    ui.travail('developpeur', 'travail', mode === 'creation' ? "J'écris le code…" : 'Je corrige les problèmes signalés…');
    const vue = ui.vueCode(cible, mode, ancien);
    // En rejeu, une correction n'est pas « retapée » en entier : on voit le développeur
    // modifier seulement les lignes concernées, comme dans un vrai éditeur.
    const ligneParLigne = mode === 'correction' && ia.enRejeu();

    for (let essai = 1; essai <= 2; essai++) {
      const texte = await ia.faireTravailler({
        agent: 'developpeur', mode, numero, contexte,
        surMorceau: ligneParLigne ? undefined : vue.maj,
        sansFrappe: ligneParLigne,
        // Le code est complet dès que les NOTES commencent : on coupe si elles s'éternisent.
        assez: (t) => { const i = t.search(/^\s*===\s*NOTES\s*===/m); return i >= 0 && t.length - i > 1500; },
      });
      const resultat = lireReponseDuDeveloppeur(texte);
      if (resultat.fichiers['index.html']) {
        if (ligneParLigne) await vue.modifier(resultat.fichiers);
        vue.fin(resultat);
        for (const [nom, contenu] of Object.entries(resultat.fichiers)) ui.ecrire(`app/${nom}`, contenu, 'developpeur');
        ui.travail('developpeur', 'fini', mode === 'creation' ? 'Version 1 terminée' : `Correction n°${numero} terminée`);
        return resultat;
      }
      ui.note("La réponse du développeur ne respecte pas le format demandé : je lui redemande.");
    }
    throw new Error("Le développeur n'a pas fourni de fichier index.html.");
  }

  async function publierVersionDeTest(numero, fichiers) {
    const adresseTest = await ia.publier({ projet, cible: 'versiontest', version: numero, fichiers });
    ui.publication(`versiontest/${projet}/v${numero}/`, adresseTest);
    return adresseTest;
  }

  async function controler(numero, adresseTest, fichiers) {
    const [tester, relire] = await Promise.all([
      testerVersion(numero, adresseTest, fichiers),
      relireVersion(numero, fichiers),
    ]);
    return { ...tester, ...relire };
  }

  async function testerVersion(numero, adresseTest, fichiers) {
    const vue = ui.vueTests(numero, adresseTest);
    if (!tests) {
      ui.travail('testeur', 'travail', "J'écris mes tests…");
      for (let essai = 1; essai <= 2 && !tests; essai++) {
        const texte = await ia.faireTravailler({
          agent: 'testeur',
          contexte: { specs: disque.specs, architecture: disque.architecture },
          surMorceau: vue.ecriture,
        });
        const compilation = compilerTests(texte);
        if (compilation.erreur) vue.erreur(`Tests illisibles (${compilation.erreur}) : je les réécris.`);
        else { tests = compilation.tests; texteDesTests = texte.trim(); ui.ecrire('tests/tests.js', texteDesTests, 'testeur'); }
      }
      if (!tests) {
        const rapport = '# Rapport de tests\n\nLes tests écrits ne sont pas exécutables : la version n\'a pas pu être testée.\n\nVERDICT: non évalué';
        ui.ecrire('livrables/rapport-tests.md', rapport, 'testeur');
        ui.travail('testeur', 'ko', 'Mes tests ne fonctionnent pas');
        return { testsOk: true, testsIllisibles: true, rapport, resultats: [] };
      }
    }
    let resultats = await executer();
    let rapport = redigerRapport(resultats, numero);

    // Un test échoue encore alors que le développeur l'a corrigé : le test est peut-être faux.
    // Le Test Engineer le revérifie face aux spécifications, puis on relance tous les tests.
    const echecsPrecedents = new Set((passages.at(-1)?.resultats || []).filter((r) => !r.ok).map((r) => r.nom));
    const tenaces = resultats.filter((r) => !r.ok && echecsPrecedents.has(r.nom));
    const peutReviser = !ia.enRejeu() || ia.rejeuContient('testeur');
    if (tenaces.length && revisionsDeTests < REVISIONS_DE_TESTS_MAX && peutReviser) {
      revisionsDeTests++;
      ui.travail('testeur', 'travail', `${tenaces.length} test(s) échouent encore : je revérifie mes tests…`);
      ui.note(`Le Test Engineer revérifie ${tenaces.map((r) => r.nom.split(' ')[0]).join(', ')} : un test aussi peut être faux.`);
      vue.revoir();
      const texte = await ia.faireTravailler({
        agent: 'testeur',
        mode: 'revision',
        contexte: { specs: disque.specs, architecture: disque.architecture, tests: texteDesTests, rapport },
        surMorceau: vue.ecriture,
      }).catch(() => '');
      const compilation = compilerTests(texte);
      if (!compilation.erreur) {
        tests = compilation.tests;
        texteDesTests = texte.trim();
        ui.ecrire('tests/tests.js', texteDesTests, 'testeur');
        const avis = texteDesTests.split('\n').filter((l) => /^\s*\/\/\s*RÉVISION/i.test(l)).map((l) => l.replace(/^\s*\/\/\s*/, ''));
        avis.forEach((a) => ui.note(`Test Engineer — ${a}`));
        resultats = await executer();
        rapport = redigerRapport(resultats, numero);
        if (avis.length) {
          const lignes = rapport.split('\n');
          lignes.splice(-1, 0, '## Révision des tests', ...avis.map((a) => `- ${a}`), '');
          rapport = lignes.join('\n');
        }
      } else {
        ui.note('La révision des tests est illisible : je garde les tests précédents.');
      }
    }
    ui.ecrire('livrables/rapport-tests.md', rapport, 'testeur');
    const reussis = resultats.filter((r) => r.ok).length;
    const testsOk = reussis === resultats.length;
    ui.travail('testeur', testsOk ? 'ok' : 'ko', `${reussis}/${resultats.length} tests réussis`);
    return { testsOk, rapport, resultats };

    async function executer() {
      ui.travail('testeur', 'travail', `J'exécute mes ${tests.length} tests sur v${numero}`);
      vue.preparer(tests);
      return executerTests(tests, adresseTest, vue.iframe, {
        surDebut: vue.debut,
        surFin: vue.fin,
        lenteur: ui.lenteur(),
      });
    }
  }

  async function relireVersion(numero, fichiers) {
    ui.travail('code-reviewer', 'travail', `Je relis le code de v${numero}…`);
    const vue = ui.vueRevue(numero, fichiers);
    const texte = await ia.faireTravailler({
      agent: 'code-reviewer',
      contexte: { specs: disque.specs, architecture: disque.architecture, code: fichiers },
      surMorceau: vue.maj,
    });
    const revue = lireRevue(texte);
    vue.fin(revue);
    ui.ecrire('livrables/revue.md', texte.trim(), 'code-reviewer');
    const n = revue.remarques.filter((r) => r.niveau === 'BLOQUANT').length;
    ui.travail('code-reviewer', revue.ok ? 'ok' : 'ko', n ? `${n} problème(s) bloquant(s)` : 'Rien de bloquant');
    return { revueOk: revue.ok, revue: texte.trim(), remarques: revue.remarques };
  }

  async function deployer(fichiers) {
    ui.travail('devops', 'travail', 'Je publie la version finale…');
    const terminal = ui.vueTerminal();
    await terminal.ligne('$ ls app/', 'commande');
    await terminal.ligne(Object.keys(fichiers).join('   '));
    await terminal.ligne(`$ publier app/ → sites/${projet}/`, 'commande');
    const adresseFinale = await ia.publier({ projet, cible: 'sites', fichiers });
    await terminal.ligne(`✔ ${Object.keys(fichiers).length} fichiers copiés (sans l'horloge simulée des tests)`, 'ok');
    await terminal.ligne(`$ vérifier ${location.origin}${adresseFinale}`, 'commande');
    const reponse = await fetch(adresseFinale, { method: 'HEAD', cache: 'no-store' }).catch(() => null);
    await terminal.ligne(reponse?.ok ? `HTTP ${reponse.status} OK — le site répond` : 'Le site ne répond pas !', reponse?.ok ? 'ok' : 'ko');
    ui.publication(`sites/${projet}/`, adresseFinale, true);
    ui.travail('devops', 'fini', 'Le site est en ligne');
    return adresseFinale;
  }

  async function arbitrer(bugs, tousLesPassages) {
    const historique = tousLesPassages
      .map((p) => `## Version v${p.version}\n### rapport-tests.md\n${p.rapport}\n### revue.md\n${p.revue}`)
      .join('\n\n');
    ui.note("Préparation du bilan…");
    const texte = await ia.faireTravailler({ agent: 'arbitre', contexte: { bugs, historique } }).catch(() => '');
    return lireArbitrage(texte);
  }
}

// ——— Lecture des réponses des agents (formats imposés par leur fichier .md) ———

export function lireReponseDuDeveloppeur(texte, partiel = false) {
  const fichiers = {};
  let notes = '';
  let enCours = null;
  let plan = '';
  const morceaux = String(texte).split(/^[ \t]*===[ \t]*(FICHIER[ \t]*:[ \t]*[\w./-]+|NOTES|PLAN)[ \t]*===[ \t]*$/m);
  for (let i = 1; i < morceaux.length; i += 2) {
    const titre = morceaux[i];
    const contenu = nettoyerCode(morceaux[i + 1] || '', partiel && i + 2 >= morceaux.length);
    if (titre.startsWith('NOTES')) notes = contenu;
    else if (titre.startsWith('PLAN')) plan = contenu;
    else {
      enCours = titre.replace(/FICHIER\s*:\s*/, '').split('/').pop().trim().toLowerCase();
      fichiers[enCours] = contenu;
    }
  }
  // Le PLAN (écrit AVANT le code) contient les erreurs choisies ; les anciennes démos les mettaient dans les NOTES.
  const dernier = morceaux[morceaux.length - 2] || '';
  const dansLesNotes = /^(NOTES|PLAN)/.test(dernier);
  const secrets = /BUGS?\s+SECRETS?/i.test(plan) ? plan : (notes.match(/BUGS?\s+SECRETS?[\s\S]*/i)?.[0] || '');
  return { fichiers, notes, plan, secrets, enCours: dansLesNotes ? null : enCours, dansLesNotes, dansLePlan: /^PLAN/.test(dernier) };
}

function nettoyerCode(contenu, dernier) {
  let c = contenu.replace(/^\s*\n/, '').replace(/^\s*```[\w-]*\s*\n/, '');
  if (!dernier) c = c.replace(/\n?```\s*$/, '').replace(/\s+$/, '');
  return c;
}

// Verdict de l'agent de sécurité. Dans le doute (réponse illisible), on refuse.
export function lireControle(texte) {
  const t = String(texte);
  const accepte = /VERDICT\s*:\s*ACCEPT/i.test(t) && !/VERDICT\s*:\s*REFUS/i.test(t);
  const message = t.replace(/^.*VERDICT\s*:.*$/im, '').trim();
  return { accepte, message: message || (accepte ? 'Demande acceptée.' : 'Demande refusée.') };
}

export function lireRevue(texte) {
  const remarques = [];
  for (const ligne of String(texte).split('\n')) {
    const m = ligne.match(/\[(BLOQUANT|MINEUR)\]\s*([\w.-]+\.(?:html|css|js))?(?::(\d+))?\s*[|·:-]?\s*(.*)/i);
    if (!m) continue;
    const [probleme, suggestion] = m[4].split('|').map((s) => s.trim());
    remarques.push({
      niveau: m[1].toUpperCase(),
      fichier: (m[2] || '').toLowerCase(),
      ligne: m[3] ? Number(m[3]) : null,
      probleme: probleme || m[4],
      suggestion: suggestion || '',
    });
  }
  return { remarques, ok: !remarques.some((r) => r.niveau === 'BLOQUANT') };
}

function lireArbitrage(texte) {
  return String(texte)
    .split('\n')
    .map((l) => l.split('|').map((s) => s.trim()))
    .filter((c) => c.length >= 3 && /^\d+/.test(c[0]))
    .map((c) => ({ numero: parseInt(c[0], 10), trouvePar: c[1], corrige: !/non/i.test(c[2]), explication: c[3] || '' }));
}

export function lireBugsSecrets(notes) {
  return String(notes)
    .split('\n')
    .map((l) => l.match(/^\s*(\d+)[.)]\s*(.+)/))
    .filter(Boolean)
    .map((m) => {
      const morceaux = m[2].split(/\s+[—–-]\s+/);
      return {
        numero: Number(m[1]),
        fichier: morceaux[0] || '',
        description: morceaux.slice(1, -1).join(' — ') || morceaux[1] || m[2],
        detectable: (m[2].match(/détectable par\s*:\s*(.+)$/i) || [])[1] || '',
      };
    });
}

export function nommerProjet(besoin) {
  const vides = ['une', 'des', 'les', 'avec', 'pour', 'dans', 'qui', 'sur', 'par', 'et'];
  const mots = besoin
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/^\s*construis\s*:?/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter((m) => m.length > 3 && !/\d/.test(m) && !vides.includes(m))
    .slice(0, 2);
  const d = new Date();
  const deux = (n) => String(n).padStart(2, '0');
  const horodatage = `${deux(d.getMonth() + 1)}${deux(d.getDate())}-${deux(d.getHours())}${deux(d.getMinutes())}${deux(d.getSeconds())}`;
  return [...(mots.length ? mots : ['projet']), horodatage].join('-');
}
