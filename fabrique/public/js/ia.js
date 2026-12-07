// Communication avec le serveur : faire travailler un agent (en direct ou en rejeu),
// publier des fichiers, enregistrer la démo.

let rejeu = null;          // démo enregistrée en cours de rejeu, ou null
let ralentiRejeu = 3;    // en rejeu, tout le scénario est ralenti (×2, ×3, ×4…) pour laisser le temps de lire
const enregistrement = { appels: [], publications: [] };

export function nouvelleSession() {
  rejeu = null;
  enregistrement.appels = [];
  enregistrement.publications = [];
}

export function demarrerRejeu(demo) {
  rejeu = {
    appels: structuredClone(demo.appels || []),
    publications: demo.publications || [],
  };
}

// Facteur de ralentissement : modifiable pendant le rejeu, sans effet en direct.
export function reglerRalenti(facteur) { ralentiRejeu = facteur; }
export const ralenti = () => (rejeu ? ralentiRejeu : 1);

export const enRejeu = () => rejeu !== null;
export const rejeuContient = (agent) => !!rejeu?.appels.some((a) => a.agent === agent);
export const donneesEnregistrees = () => enregistrement;

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Appelée quand un appel à l'IA échoue et va être relancé (l'interface l'affiche).
export let surIncident = () => {};
export function quandIncident(fn) { surIncident = fn; }

class ErreurDefinitive extends Error {}

// Fait travailler un agent. `surMorceau(texteComplet)` est appelé à chaque morceau reçu.
// `assez(texte)` (facultatif) : renvoie true quand la réponse contient tout ce qu'il faut ;
// on coupe alors l'IA sans attendre la fin (utile quand un modèle se met à radoter).
//
// Le serveur d'IA de l'université répartit les requêtes entre plusieurs machines, et
// certaines sont parfois bloquées ou très lentes. Une requête qui ne démarre pas, s'arrête
// ou se traîne est donc abandonnée et relancée : elle tombe alors presque toujours sur une
// machine en bonne santé (4 essais au maximum).
const ESSAIS = 4;
const SILENCE_MAX = 15_000;     // ms sans aucun morceau → bloqué
const DEBIT_MIN = 40;           // caractères par seconde ; normalement environ 300

// `sansFrappe` (rejeu seulement) : la réponse enregistrée est rendue d'un coup, sans être « retapée » ;
// l'interface l'anime elle-même (par exemple, les corrections du développeur ligne par ligne).
export async function faireTravailler({ agent, mode = 'creation', numero = 1, contexte, surMorceau, assez, sansFrappe = false }) {
  if (rejeu) return rejouerAppel(agent, surMorceau, sansFrappe);

  for (let essai = 1; ; essai++) {
    try {
      const texte = await appelerUneFois({ agent, mode, numero, contexte, surMorceau, assez, dernier: essai === ESSAIS });
      enregistrement.appels.push({ agent, mode, texte });
      return texte;
    } catch (erreur) {
      if (erreur instanceof ErreurDefinitive || essai === ESSAIS) throw erreur;
      surIncident(`${agent} : ${erreur.message} — nouvel essai (${essai + 1}/${ESSAIS})…`);
      surMorceau?.('');
      await pause(800);
    }
  }
}

async function appelerUneFois({ agent, mode, numero, contexte, surMorceau, assez, dernier }) {
  const controleur = new AbortController();
  // Chien de garde : au dernier essai on est patient (60 s), sinon 15 s de silence suffisent.
  let chien;
  const relancerChien = () => {
    clearTimeout(chien);
    chien = setTimeout(() => controleur.abort(), dernier ? 60_000 : SILENCE_MAX);
  };
  let debutTexte = null;
  relancerChien();
  try {
    const reponse = await fetch('/api/agent.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent, mode, numero, contexte }),
      signal: controleur.signal,
    });
    if (!reponse.ok) {
      const erreur = await reponse.json().catch(() => ({}));
      const message = erreur.erreur || `Erreur du serveur (${reponse.status})`;
      throw [401, 403, 429].includes(reponse.status) ? new ErreurDefinitive(message) : new Error(message);
    }

    const lecteur = reponse.body.getReader();
    const decodeur = new TextDecoder();
    let tampon = '';
    let texte = '';
    let termine = false;
    while (!termine) {
      const { value, done } = await lecteur.read();
      if (done) break;
      tampon += decodeur.decode(value, { stream: true });
      let fin;
      while ((fin = tampon.indexOf('\n\n')) !== -1) {
        const bloc = tampon.slice(0, fin);
        tampon = tampon.slice(fin + 2);
        const evenement = (bloc.match(/^event: (.*)$/m) || [])[1];
        const donnees = JSON.parse((bloc.match(/^data: (.*)$/m) || [])[1] || '{}');
        if (evenement === 'morceau') {
          relancerChien(); // seuls les vrais morceaux comptent, pas les signaux de vie
          texte += donnees.t;
          surMorceau?.(texte);
          debutTexte ??= Date.now();
          const secondes = (Date.now() - debutTexte) / 1000;
          if (!dernier && secondes > 8 && texte.length / secondes < DEBIT_MIN) {
            controleur.abort();
            throw new Error("l'IA répond anormalement lentement");
          }
          if (assez?.(texte) || texte.length > 30_000) {
            termine = true;
            controleur.abort(); // le serveur arrête aussitôt l'IA
            break;
          }
        } else if (evenement === 'erreur') {
          throw new Error(donnees.message);
        } else if (evenement === 'fin') {
          termine = true;
        }
      }
    }
    if (!controleur.signal.aborted) lecteur.cancel().catch(() => {});
    if (!termine) throw new Error('la réponse a été coupée');
    if (!texte.trim()) throw new Error("l'IA n'a rien répondu");
    return texte;
  } catch (erreur) {
    if (erreur.name === 'AbortError') throw new Error(`l'IA ne répond plus (${dernier ? 60 : SILENCE_MAX / 1000} s sans réponse)`);
    throw erreur;
  } finally {
    clearTimeout(chien);
  }
}

async function rejouerAppel(agent, surMorceau, sansFrappe) {
  const index = rejeu.appels.findIndex((a) => a.agent === agent);
  if (index === -1) throw new Error(`Cette démo enregistrée ne contient pas de réponse de ${agent}.`);
  const [appel] = rejeu.appels.splice(index, 1);
  if (sansFrappe) {
    await pause(600 * ralenti());
    return appel.texte;
  }
  // On « retape » la réponse enregistrée, ralentie selon le réglage, puis on laisse le temps de la lire.
  const pas = 14;
  for (let i = pas; i < appel.texte.length; i += pas) {
    surMorceau?.(appel.texte.slice(0, i));
    await pause(12 * ralenti());
  }
  surMorceau?.(appel.texte);
  await pause(700 * ralenti());
  return appel.texte;
}

// Publie des fichiers sur le serveur (versiontest/… ou sites/…) et renvoie leur adresse.
export async function publier({ projet, cible, version, fichiers }) {
  if (rejeu) {
    const trouvee = rejeu.publications.find((p) => p.cible === cible && (p.version || 0) === (version || 0));
    if (!trouvee) throw new Error('Publication introuvable dans la démo enregistrée.');
    return trouvee.url;
  }
  const reponse = await fetch('/api/publier.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projet, cible, version, fichiers }),
  });
  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) throw new Error(donnees.erreur || 'Publication impossible.');
  enregistrement.publications.push({ cible, version: version || 0, url: donnees.url });
  return donnees.url;
}

export async function enregistrerDemo(infos) {
  if (rejeu) return;
  await fetch('/api/demos.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...infos, ...enregistrement }),
  }).catch(() => {});
}

export async function listerDemos() {
  const reponse = await fetch('/api/demos.php').catch(() => null);
  if (!reponse?.ok) return [];
  return (await reponse.json()).demos || [];
}

export async function chargerDemo(id) {
  const reponse = await fetch(`/api/demos.php?id=${encodeURIComponent(id)}`);
  if (!reponse.ok) throw new Error('Démo introuvable.');
  return reponse.json();
}

// Version étudiant : le scénario est un simple fichier, lisible sans mot de passe.
export async function chargerScenario() {
  const reponse = await fetch('/etudiant/scenario/demo.json', { cache: 'no-cache' });
  if (!reponse.ok) throw new Error('Scénario introuvable.');
  return reponse.json();
}

export async function etatConnexion() {
  const reponse = await fetch('/api/connexion.php').catch(() => null);
  return reponse?.ok ? reponse.json() : { connecte: false };
}

export async function seConnecter(code) {
  const reponse = await fetch('/api/connexion.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) throw new Error(donnees.erreur || 'Connexion impossible.');
  return true;
}
