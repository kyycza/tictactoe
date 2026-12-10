export function saveCurrentSeat(seat) {
  sessionStorage.setItem("currentSeat", JSON.stringify(seat));
}

export function getCurrentSeat() {
  const saved = sessionStorage.getItem("currentSeat");
  return saved ? JSON.parse(saved) : null;
}

export function clearCurrentSeat() {
  sessionStorage.removeItem("currentSeat");
  sessionStorage.removeItem("room");
}

export function savePendingMessage(text) {
  sessionStorage.setItem("pendingMessage", text);
}

export function takePendingMessage() {
  const text = sessionStorage.getItem("pendingMessage");
  sessionStorage.removeItem("pendingMessage");
  return text;
}
