[BLOQUANT] index.html:17 | « Réinitialiser » est un `<div>` cliquable : on ne peut pas l'atteindre avec la touche Tab, et un lecteur d'écran ne l'annonce pas comme un bouton | Utiliser un vrai bouton : `<button type="button" id="btn-reset" class="bouton-reset">`
[BLOQUANT] script.js:29 | `startTimer()` lance un nouveau `setInterval` à chaque clic : deux clics sur « Démarrer » font défiler le temps deux fois plus vite, et « Pause » n'arrête plus qu'un des deux décomptes | Ne rien faire si `intervalId` n'est pas `null`, comme le prévoit l'architecture
VERDICT: KO
