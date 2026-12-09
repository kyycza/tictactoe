// storage.js — saving to the browser
// sessionStorage is separate for every tab, so each tab is its own player.

// seat = { roomCode, role } where role is "X", "O" or "spectator"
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

// A message to show on the next page (used after a room ends)
export function savePendingMessage(text) {
  sessionStorage.setItem("pendingMessage", text);
}

export function takePendingMessage() {
  const text = sessionStorage.getItem("pendingMessage");
  sessionStorage.removeItem("pendingMessage");
  return text;
}
