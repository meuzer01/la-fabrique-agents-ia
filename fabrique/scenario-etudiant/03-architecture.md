# Architecture

## Fichiers
Trois fichiers : `index.html`, `style.css`, `script.js` (chargé avec `<script src="script.js" defer>`).

## Éléments de la page
| id | élément | rôle |
|---|---|---|
| `mode` | `p` | Affiche le mode en cours : « Travail » ou « Pause » |
| `timer-display` | `span` | Affiche le temps restant (MM:SS) |
| `btn-start` | `button` | Lance ou relance le décompte |
| `btn-pause` | `button` | Fige le décompte |
| `btn-reset` | `button` | Arrête le décompte et remet 25:00 |

## État
- `timeLeft` (entier, en secondes) : 1500 au départ.
- `enPause` (booléen) : `false` en mode Travail, `true` en mode Pause.
- `intervalId` (identifiant ou `null`) : le `setInterval` en cours, `null` à l'arrêt.

## Fonctions
- `formatTime(secondes)` → la chaîne « MM:SS ».
- `updateDisplay()` → met à jour `#timer-display` et `#mode`.
- `tick()` → retire une seconde ; à 0, change de mode (Pause : 300 s, Travail : 1500 s), puis appelle `updateDisplay()`.
- `startTimer()` → si aucun décompte n'est en cours, lance `setInterval(tick, 1000)`.
- `pauseTimer()` → arrête le `setInterval` et remet `intervalId` à `null`.
- `resetTimer()` → arrête le décompte, remet `timeLeft` à 1500 et `enPause` à `false`, puis appelle `updateDisplay()`.

## Flux
- Clic sur **Démarrer** → `startTimer()`.
- Clic sur **Pause** → `pauseTimer()`.
- Clic sur **Réinitialiser** → `resetTimer()`.
- Au chargement de la page → `updateDisplay()`.

## Traçabilité
- **CA1** : `updateDisplay()` au chargement.
- **CA2**, **CA7** : `startTimer()`, `tick()`.
- **CA3** : `pauseTimer()`.
- **CA4**, **CA5** : `resetTimer()`.
- **CA6** : `tick()` (changement de mode).
