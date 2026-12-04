// Le banc de test : exécute POUR DE VRAI les tests écrits par l'agent testeur,
// dans une fenêtre (iframe) qui affiche la version de test publiée sur le serveur.

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Transforme le code écrit par le testeur en une liste de tests.
export function compilerTests(code) {
  const source = String(code).replace(/^\s*```[a-z]*\s*$/gim, '');
  const tests = [];
  const test = (nom, explication, fn) => {
    if (typeof explication === 'function') { fn = explication; explication = ''; }
    if (typeof fn === 'function') tests.push({ nom: String(nom), explication: String(explication || ''), fn });
  };
  try {
    new Function('test', source)(test);
  } catch (e) {
    return { tests: [], erreur: e.message };
  }
  return tests.length ? { tests, erreur: null } : { tests, erreur: 'Aucun test trouvé.' };
}

// Les outils mis à disposition du testeur (l'objet `t`), qui agissent sur la page testée.
function creerOutils(fenetre, journal) {
  const doc = fenetre.document;
  const trouver = (selecteur) => {
    const el = doc.querySelector(selecteur);
    if (!el) throw new Error(`Élément introuvable : ${selecteur}`);
    return el;
  };
  const surligner = (el) => {
    el.style.outline = '4px solid #f59e0b';
    el.style.outlineOffset = '2px';
    setTimeout(() => { el.style.outline = ''; el.style.outlineOffset = ''; }, 450);
  };
  const avancer = (ms, libelle) => {
    if (!fenetre.__horloge) throw new Error("L'horloge simulée est absente de la page.");
    fenetre.__horloge.avancer(ms);
    journal.push(`⏩ ${libelle}`);
  };
  return {
    cliquer(selecteur) {
      const el = trouver(selecteur);
      surligner(el);
      journal.push(`👆 clic sur ${selecteur}`);
      el.click();
    },
    texte(selecteur) {
      // Pour un champ de formulaire, le « texte affiché » est sa valeur.
      const el = trouver(selecteur);
      const valeur = String(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ? el.value : el.textContent).trim();
      journal.push(`👀 ${selecteur} affiche « ${valeur} »`);
      return valeur;
    },
    existe: (selecteur) => !!doc.querySelector(selecteur),
    attribut: (selecteur, nom) => trouver(selecteur).getAttribute(nom) ?? '', // "" si absent
    aLaClasse: (selecteur, classe) => trouver(selecteur).classList.contains(classe),
    saisir(selecteur, valeur) {
      const el = trouver(selecteur);
      el.value = valeur;
      el.dispatchEvent(new fenetre.Event('input', { bubbles: true }));
      el.dispatchEvent(new fenetre.Event('change', { bubbles: true }));
      journal.push(`⌨️ saisie « ${valeur} » dans ${selecteur}`);
    },
    avancerSecondes: (n) => avancer(n * 1000, `le temps avance de ${n} s`),
    avancerMinutes: (n) => avancer(n * 60_000, `le temps avance de ${n} min`),
    egal(obtenu, attendu, message = 'Valeurs différentes') {
      if (obtenu !== attendu && String(obtenu) !== String(attendu)) {
        throw new Error(`${message} — attendu « ${attendu} », obtenu « ${obtenu} »`);
      }
    },
    verifier(condition, message = 'La condition attendue est fausse') {
      if (!condition) throw new Error(message);
    },
    contient(texte, morceau, message = 'Texte inattendu') {
      if (!String(texte).includes(morceau)) throw new Error(`${message} — « ${texte} » ne contient pas « ${morceau} »`);
    },
  };
}

function chargerPage(iframe, url) {
  return new Promise((resoudre, rejeter) => {
    const delai = setTimeout(() => rejeter(new Error('La page de test ne se charge pas.')), 8000);
    iframe.onload = () => { clearTimeout(delai); resoudre(); };
    iframe.src = url;
  });
}

// Exécute les tests un par un ; la page est rechargée avant chaque test.
export async function executerTests(tests, url, iframe, { surDebut, surFin, lenteur = 500 } = {}) {
  const resultats = [];
  for (const [i, test] of tests.entries()) {
    surDebut?.(i, test);
    const journal = [];
    let ok = false;
    let message = '';
    try {
      await chargerPage(iframe, `${url}?essai=${i + 1}&t=${Date.now()}`);
      await pause(60);
      const t = creerOutils(iframe.contentWindow, journal);
      await Promise.race([
        Promise.resolve().then(() => test.fn(t)),
        pause(5000).then(() => { throw new Error('Test trop long (plus de 5 s).'); }),
      ]);
      const erreursJs = iframe.contentWindow.__erreurs || [];
      if (erreursJs.length) throw new Error(`Erreur JavaScript dans la page : ${erreursJs[0]}`);
      ok = true;
    } catch (e) {
      message = e.message;
    }
    const resultat = { nom: test.nom, explication: test.explication, ok, message, journal };
    resultats.push(resultat);
    surFin?.(i, resultat);
    await pause(lenteur);
  }
  return resultats;
}

// Rédige livrables/rapport-tests.md à partir des résultats RÉELS.
export function rediger(resultats, version) {
  const reussis = resultats.filter((r) => r.ok).length;
  const lignes = [
    `# Rapport de tests — version v${version}`,
    '',
    `${reussis} test(s) réussi(s) sur ${resultats.length}, exécutés dans un navigateur sur la version de test.`,
    '',
    '| Test | Résultat |',
    '|---|---|',
    ...resultats.map((r) => `| ${r.nom} | ${r.ok ? '✅' : '❌'} |`),
  ];
  const echecs = resultats.filter((r) => !r.ok);
  if (echecs.length) {
    lignes.push('', '## Échecs', ...echecs.map((r) => `- **${r.nom}** : ${r.message}${r.journal?.length ? `\n  - Étapes du test, dans l'ordre : ${r.journal.join(' → ')}` : ''}`));
  }
  lignes.push('', `VERDICT: ${echecs.length === 0 && resultats.length > 0 ? 'OK' : 'KO'}`);
  return lignes.join('\n');
}
