// DOM helpers for dot count, status overlay, and start gate.

const $dotCount = document.getElementById("dot-count");
const $status = document.getElementById("status");
const $overlay = document.getElementById("overlay");
const $startBtn = document.getElementById("start-btn");

let _lastCount = -1;

export function setDotCount(n) {
  if (_lastCount === n) return;
  _lastCount = n;
  $dotCount.textContent = String(n);
}

export function setStatus(msg) {
  if (!msg) {
    $status.classList.add("hidden");
    $status.textContent = "";
    return;
  }
  $status.textContent = msg;
  $status.classList.remove("hidden");
}

export function hideOverlay() {
  $overlay.classList.add("hidden");
}

export function onStart(handler) {
  $startBtn.addEventListener("click", async () => {
    $startBtn.disabled = true;
    try {
      await handler();
    } catch (err) {
      $startBtn.disabled = false;
      throw err;
    }
  });
}
