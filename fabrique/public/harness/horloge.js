// Horloge simulée — injectée UNIQUEMENT dans les versions de test (versiontest/).
// Elle remplace setTimeout, setInterval, Date et requestAnimationFrame par des versions
// que le testeur contrôle : window.__horloge.avancer(ms) fait passer le temps instantanément.
(function () {
  'use strict';
  const DateReelle = Date;
  let maintenant = new DateReelle(2026, 0, 1, 9, 0, 0).getTime();
  const debut = maintenant;
  let prochainId = 1;
  const minuteurs = new Map(); // id → { quand, fn, args, intervalle }

  function FausseDate(...args) {
    if (!new.target) return new DateReelle(maintenant).toString();
    return args.length ? new DateReelle(...args) : new DateReelle(maintenant);
  }
  FausseDate.now = () => maintenant;
  FausseDate.parse = DateReelle.parse;
  FausseDate.UTC = DateReelle.UTC;
  FausseDate.prototype = DateReelle.prototype;
  window.Date = FausseDate;

  window.setTimeout = function (fn, delai, ...args) {
    const id = prochainId++;
    minuteurs.set(id, { quand: maintenant + Math.max(0, Number(delai) || 0), fn, args, intervalle: null });
    return id;
  };
  window.setInterval = function (fn, delai, ...args) {
    const id = prochainId++;
    const pas = Math.max(1, Number(delai) || 0);
    minuteurs.set(id, { quand: maintenant + pas, fn, args, intervalle: pas });
    return id;
  };
  window.clearTimeout = window.clearInterval = function (id) {
    minuteurs.delete(id);
  };
  window.requestAnimationFrame = (fn) => window.setTimeout(() => fn(maintenant - debut), 16);
  window.cancelAnimationFrame = (id) => minuteurs.delete(id);
  try {
    Object.defineProperty(performance, 'now', { value: () => maintenant - debut, configurable: true });
  } catch (e) { /* tant pis */ }

  window.__erreurs = [];
  window.addEventListener('error', (e) => window.__erreurs.push(e.message));

  window.__horloge = {
    // Fait avancer le temps de `ms` millisecondes en déclenchant, dans l'ordre,
    // tous les minuteurs qui auraient dû se déclencher entre-temps.
    avancer(ms) {
      const fin = maintenant + ms;
      for (let garde = 0; garde < 3_000_000; garde++) {
        let suivant = null;
        for (const [id, m] of minuteurs) {
          if (m.quand <= fin && (!suivant || m.quand < suivant.m.quand)) suivant = { id, m };
        }
        if (!suivant) break;
        maintenant = suivant.m.quand;
        if (suivant.m.intervalle) suivant.m.quand += suivant.m.intervalle;
        else minuteurs.delete(suivant.id);
        if (typeof suivant.m.fn === 'function') {
          try { suivant.m.fn(...suivant.m.args); } catch (e) { window.__erreurs.push(String(e)); }
        }
      }
      maintenant = fin;
    },
    minuteursActifs: () => minuteurs.size,
  };
})();
