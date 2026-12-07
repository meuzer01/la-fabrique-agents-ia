test("CA1 - Affichage initial", "Je vérifie qu'au chargement, le minuteur affiche 25:00 en mode Travail.", async (t) => {
  t.egal(t.texte("#timer-display"), "25:00", "Au chargement, le minuteur doit afficher 25:00");
  t.egal(t.texte("#mode"), "Travail", "Au chargement, le mode doit être Travail");
});

test("CA2 - Démarrage du décompte", "Je clique sur Démarrer, j'attends 2 secondes : je dois lire 24:58.", async (t) => {
  t.cliquer("#btn-start");
  t.avancerSecondes(2);
  t.egal(t.texte("#timer-display"), "24:58", "Après 2 secondes, le minuteur doit afficher 24:58");
});

test("CA3 - Pause fige le décompte", "Je mets en pause après 5 secondes, puis j'attends 3 secondes : le temps ne doit plus bouger.", async (t) => {
  t.cliquer("#btn-start");
  t.avancerSecondes(5);
  t.cliquer("#btn-pause");
  t.avancerSecondes(3);
  t.egal(t.texte("#timer-display"), "24:55", "Le temps doit rester figé à 24:55 pendant la pause");
});

test("CA4 - Réinitialisation immédiate", "Je clique sur Réinitialiser pendant le décompte : je dois lire 25:00 tout de suite.", async (t) => {
  t.cliquer("#btn-start");
  t.avancerSecondes(10);
  t.cliquer("#btn-reset");
  t.egal(t.texte("#timer-display"), "25:00", "Le minuteur doit revenir aussitôt à 25:00");
});

test("CA5 - Réinitialiser arrête le décompte", "Après Réinitialiser, j'attends 5 secondes : le minuteur doit rester à 25:00.", async (t) => {
  t.cliquer("#btn-start");
  t.avancerSecondes(10);
  t.cliquer("#btn-reset");
  t.avancerSecondes(5);
  t.egal(t.texte("#timer-display"), "25:00", "Le décompte doit être arrêté après Réinitialiser");
});

test("CA6 - Passage en pause", "Je laisse passer les 25 minutes de travail : le minuteur doit afficher 05:00 en mode Pause.", async (t) => {
  t.cliquer("#btn-start");
  t.avancerMinutes(25);
  t.egal(t.texte("#timer-display"), "05:00", "Après 25 minutes, le minuteur doit afficher 05:00");
  t.egal(t.texte("#mode"), "Pause", "Après 25 minutes, le mode doit être Pause");
});

test("CA7 - Reprise après une pause", "Je mets en pause à 24:55, je relance, j'attends 3 secondes : je dois lire 24:52.", async (t) => {
  t.cliquer("#btn-start");
  t.avancerSecondes(5);
  t.cliquer("#btn-pause");
  t.cliquer("#btn-start");
  t.avancerSecondes(3);
  t.egal(t.texte("#timer-display"), "24:52", "Le décompte doit reprendre là où il s'était arrêté");
});
