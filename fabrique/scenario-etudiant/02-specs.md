# Spécifications : minuteur Pomodoro

## Objectif
Aider l'utilisateur à alterner des périodes de travail de 25 minutes et des pauses de 5 minutes, avec un minuteur simple.

## Fonctionnalités
- **F1** : Afficher le temps restant au format MM:SS et le mode en cours (« Travail » ou « Pause »). Au départ : 25:00, mode Travail.
- **F2** : Le bouton « Démarrer » lance le décompte, seconde par seconde. Il relance aussi un décompte mis en pause.
- **F3** : Le bouton « Pause » fige le décompte sur la valeur affichée.
- **F4** : Le bouton « Réinitialiser » arrête le décompte et remet 25:00 en mode Travail.
- **F5** : Quand le temps de travail atteint 00:00, le minuteur passe en mode Pause, affiche 05:00 et continue le décompte. À la fin de la pause, il revient en mode Travail à 25:00.

## Critères d'acceptation
- **CA1** (F1) : Étant donné la page chargée, sans aucune action, alors le minuteur affiche exactement « 25:00 » et le mode « Travail ».
- **CA2** (F2) : Étant donné l'état initial, quand on clique sur « Démarrer » et que 2 secondes passent, alors le minuteur affiche « 24:58 ».
- **CA3** (F3) : Étant donné un décompte lancé depuis 5 secondes, quand on clique sur « Pause » et que 3 secondes passent, alors le minuteur affiche toujours « 24:55 ».
- **CA4** (F4) : Étant donné un décompte lancé depuis 10 secondes, quand on clique sur « Réinitialiser », alors le minuteur affiche aussitôt « 25:00 ».
- **CA5** (F4) : Étant donné un décompte lancé depuis 10 secondes, quand on clique sur « Réinitialiser » et que 5 secondes passent, alors le minuteur affiche toujours « 25:00 » (le décompte est arrêté).
- **CA6** (F5) : Étant donné l'état initial, quand on clique sur « Démarrer » et que 25 minutes passent, alors le minuteur affiche « 05:00 » et le mode « Pause ».
- **CA7** (F2) : Étant donné un décompte mis en pause à « 24:55 », quand on clique de nouveau sur « Démarrer » et que 3 secondes passent, alors le minuteur affiche « 24:52 ».

## Hors périmètre
- Son ou notification à la fin d'une période.
- Réglage des durées de travail et de pause.
- Sauvegarde entre deux visites.
