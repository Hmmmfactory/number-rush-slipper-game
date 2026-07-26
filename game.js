const board = document.querySelector("#numberBoard");
const startLayer = document.querySelector("#startLayer");
const timerDisplay = document.querySelector("#timer");
const nextDisplay = document.querySelector("#nextNumber");
const progressCopy = document.querySelector("#progressCopy");
const timerProgress = document.querySelector("#timerProgress");
const bestDisplay = document.querySelector("#bestTime");
const dialog = document.querySelector("#completeDialog");

let expected = 1;
let startedAt = 0;
let elapsed = 0;
let rafId = 0;
let isRunning = false;
let isArmed = false;
let bestTime = null;

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(milliseconds) {
  const totalHundredths = Math.floor(milliseconds / 10);
  const minutes = Math.floor(totalHundredths / 6000);
  const seconds = Math.floor((totalHundredths % 6000) / 100);
  const hundredths = totalHundredths % 100;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

function updateTimer(now) {
  if (!isRunning) return;
  elapsed = now - startedAt;
  const formatted = formatTime(elapsed);
  timerDisplay.textContent = formatted;
  timerDisplay.dateTime = `PT${(elapsed / 1000).toFixed(2)}S`;
  rafId = requestAnimationFrame(updateTimer);
}

function beginTimer() {
  startedAt = performance.now();
  elapsed = 0;
  isRunning = true;
  rafId = requestAnimationFrame(updateTimer);
}

function renderNumbers() {
  board.querySelectorAll(".number-key").forEach((button) => button.remove());
  const numbers = shuffle(Array.from({ length: 50 }, (_, index) => index + 1));

  numbers.forEach((number) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "number-key";
    button.dataset.number = String(number);
    button.textContent = String(number).padStart(2, "0");
    button.setAttribute("aria-label", `숫자 ${number}`);
    button.addEventListener("click", () => handleNumber(button, number));
    board.append(button);
  });

  markNext();
}

function markNext() {
  board.querySelectorAll(".number-key").forEach((button) => {
    button.classList.toggle("is-next", Number(button.dataset.number) === expected);
  });
  nextDisplay.textContent = String(expected).padStart(2, "0");
  progressCopy.textContent = `${String(expected - 1).padStart(2, "0")} HIT / 50`;
  timerProgress.style.width = `${((expected - 1) / 50) * 100}%`;
}

function handleNumber(button, number) {
  if (isArmed && expected === 1 && number === 1) {
    isArmed = false;
    beginTimer();
  }

  if (!isRunning || number !== expected) {
    if (isRunning) {
      button.classList.remove("wrong");
      requestAnimationFrame(() => button.classList.add("wrong"));
      setTimeout(() => button.classList.remove("wrong"), 300);
    }
    return;
  }

  button.classList.remove("is-next");
  button.classList.add("hit", "pop");
  button.disabled = true;

  if (expected === 50) {
    finishGame();
    return;
  }

  expected += 1;
  markNext();
}

function startGame() {
  cancelAnimationFrame(rafId);
  expected = 1;
  elapsed = 0;
  isRunning = false;
  isArmed = true;
  timerDisplay.textContent = "00:00.00";
  timerProgress.style.width = "0%";
  startLayer.classList.add("hidden");
  renderNumbers();
  board.querySelector('[data-number="1"]')?.focus({ preventScroll: true });
}

function resetGame(showLayer = true) {
  cancelAnimationFrame(rafId);
  expected = 1;
  elapsed = 0;
  isRunning = false;
  isArmed = false;
  timerDisplay.textContent = "00:00.00";
  nextDisplay.textContent = "01";
  progressCopy.textContent = "READY / 50";
  timerProgress.style.width = "0%";
  renderNumbers();
  startLayer.classList.toggle("hidden", !showLayer);
}

function finishGame() {
  elapsed = performance.now() - startedAt;
  isRunning = false;
  isArmed = false;
  cancelAnimationFrame(rafId);
  timerDisplay.textContent = formatTime(elapsed);
  timerProgress.style.width = "100%";
  progressCopy.textContent = "50 HIT / COMPLETE";
  nextDisplay.textContent = "✓";

  if (bestTime === null || elapsed < bestTime) {
    bestTime = elapsed;
    bestDisplay.textContent = formatTime(bestTime);
  }

  const result = formatTime(elapsed);
  document.querySelector("#finalTime").textContent = result;
  document.querySelector("#recordTime").textContent = result;
  setTimeout(() => dialog.showModal(), 350);
}

document.querySelector("#startButton").addEventListener("click", startGame);
document.querySelector("#resetButton").addEventListener("click", () => resetGame(true));
document.querySelector("#brand").addEventListener("click", (event) => {
  event.preventDefault();
  resetGame(true);
});
document.querySelector("#closeDialog").addEventListener("click", () => dialog.close());
document.querySelector("#playAgain").addEventListener("click", () => {
  dialog.close();
  startGame();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelector("#recoveryForm").addEventListener("submit", (event) => {
  event.preventDefault();
  event.currentTarget.innerHTML = `
    <div class="signup-done">
      회복 준비 완료! 가장 편안한 소식을 보내드릴게요. →
    </div>
  `;
});

renderNumbers();
