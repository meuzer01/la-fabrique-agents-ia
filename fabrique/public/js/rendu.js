// Petits outils d'affichage : échappement, Markdown, coloration du code.
// Volontairement simples (aucune librairie) : ils couvrent ce que produisent les agents.

export function echapper(texte) {
  return String(texte)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function enLigne(texte) {
  return echapper(texte)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
}

// Markdown → HTML (titres, listes, tableaux, citations, blocs de code, paragraphes).
export function markdown(source) {
  const lignes = String(source).replace(/\r/g, '').split('\n');
  const html = [];
  let liste = null;
  let tableau = null;
  let blocCode = null;

  const fermer = () => {
    if (liste) { html.push(`</${liste}>`); liste = null; }
    if (tableau) { html.push('</tbody></table>'); tableau = null; }
  };

  for (const ligne of lignes) {
    if (blocCode !== null) {
      if (/^```/.test(ligne)) { html.push(`<pre><code>${echapper(blocCode.join('\n'))}</code></pre>`); blocCode = null; }
      else blocCode.push(ligne);
      continue;
    }
    if (/^```/.test(ligne)) { fermer(); blocCode = []; continue; }

    const titre = ligne.match(/^(#{1,4})\s+(.*)/);
    if (titre) { fermer(); const n = titre[1].length + 1; html.push(`<h${n}>${enLigne(titre[2])}</h${n}>`); continue; }

    if (/^\s*\|.*\|\s*$/.test(ligne)) {
      const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
      if (cellules.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      if (!tableau) { fermer(); tableau = true; html.push(`<table><thead><tr>${cellules.map((c) => `<th>${enLigne(c)}</th>`).join('')}</tr></thead><tbody>`); }
      else html.push(`<tr>${cellules.map((c) => `<td>${enLigne(c)}</td>`).join('')}</tr>`);
      continue;
    }

    const puce = ligne.match(/^\s*[-*]\s+(.*)/);
    const numero = ligne.match(/^\s*\d+[.)]\s+(.*)/);
    if (puce || numero) {
      const type = puce ? 'ul' : 'ol';
      if (liste !== type) { fermer(); liste = type; html.push(`<${type}>`); }
      html.push(`<li>${enLigne((puce || numero)[1])}</li>`);
      continue;
    }

    fermer();
    if (/^>\s?/.test(ligne)) html.push(`<blockquote>${enLigne(ligne.replace(/^>\s?/, ''))}</blockquote>`);
    else if (ligne.trim() !== '') html.push(`<p>${enLigne(ligne)}</p>`);
  }
  if (blocCode !== null) html.push(`<pre><code>${echapper(blocCode.join('\n'))}</code></pre>`);
  fermer();
  return html.join('\n');
}

// Coloration syntaxique minimale pour HTML, CSS et JavaScript.
const MOTIFS = {
  js: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|new|true|false|null|undefined|this|class|async|await|of|in|typeof|document|window|test)\b|\b(\d+(?:\.\d+)?)\b/g,
  css: /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|([a-z-]+)(?=\s*:[^:{]*[;}\n])|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|s|ms|vh|vw)?\b)/g,
  html: /(<!--[\s\S]*?-->)|("(?:[^"\n])*")|(<\/?[a-zA-Z][\w-]*|\/?>)|(\s[a-zA-Z-]+(?==))/g,
};
const CLASSES = ['c-com', 'c-chaine', 'c-mot', 'c-num'];

export function colorer(code, langage) {
  const motif = MOTIFS[langage];
  if (!motif) return echapper(code);
  let sortie = '';
  let dernier = 0;
  motif.lastIndex = 0;
  for (let m = motif.exec(code); m; m = motif.exec(code)) {
    if (m[0] === '') { motif.lastIndex++; continue; }
    sortie += echapper(code.slice(dernier, m.index));
    const groupe = [1, 2, 3, 4].find((g) => m[g] !== undefined);
    sortie += `<span class="${CLASSES[groupe - 1]}">${echapper(m[0])}</span>`;
    dernier = m.index + m[0].length;
  }
  return sortie + echapper(code.slice(dernier));
}

export function langageDe(nomFichier) {
  if (nomFichier.endsWith('.js')) return 'js';
  if (nomFichier.endsWith('.css')) return 'css';
  if (nomFichier.endsWith('.html')) return 'html';
  return '';
}

// Code avec numéros de ligne ; `surlignees` : Map numéro → classe CSS.
export function codeNumerote(code, langage, surlignees = new Map()) {
  const lignes = colorer(code, langage).split('\n');
  return lignes
    .map((l, i) => {
      const n = i + 1;
      const classe = surlignees.get(n) || '';
      return `<span class="ligne ${classe}" data-n="${n}">${l || ' '}</span>`;
    })
    .join('');
}
