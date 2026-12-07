const DUREE_TRAVAIL = 25 * 60;
const DUREE_PAUSE = 5 * 60;

let timeLeft = DUREE_TRAVAIL;
let enPause = false;
let intervalId = null;

function formatTime(secondes) {
    const minutes = String(Math.floor(secondes / 60)).padStart(2, "0");
    const reste = String(secondes % 60).padStart(2, "0");
    return minutes + ":" + reste;
}

function updateDisplay() {
    document.getElementById("timer-display").textContent = formatTime(timeLeft);
    document.getElementById("mode").textContent = enPause ? "Pause" : "Travail";
}

function tick() {
    timeLeft--;
    if (timeLeft <= 0) {
        enPause = !enPause;
        timeLeft = enPause ? DUREE_PAUSE : DUREE_TRAVAIL;
    }
    updateDisplay();
}

function startTimer() {
    if (intervalId !== null) return;
    intervalId = setInterval(tick, 1000);
}

function pauseTimer() {
    clearInterval(intervalId);
    intervalId = null;
}

function resetTimer() {
    clearInterval(intervalId);
    intervalId = null;
    timeLeft = DUREE_TRAVAIL;
    enPause = false;
    updateDisplay();
}

document.getElementById("btn-start").addEventListener("click", startTimer);
document.getElementById("btn-pause").addEventListener("click", pauseTimer);
document.getElementById("btn-reset").addEventListener("click", resetTimer);

updateDisplay();
