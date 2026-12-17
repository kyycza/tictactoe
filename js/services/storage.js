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

// The records don't have the room or the characters, so this browser remembers them
export function saveGameInfo(gameid, info) {
  const games = JSON.parse(localStorage.getItem("historyGames") || "{}");
  games[gameid] = info;
  localStorage.setItem("historyGames", JSON.stringify(games));
}

export function getGameInfo(gameid) {
  const games = JSON.parse(localStorage.getItem("historyGames") || "{}");
  return games[gameid] || null;
}

// The rooms played on this browser: [{ code, names, gameids }]
export function getSavedRooms() {
  const games = JSON.parse(localStorage.getItem("historyGames") || "{}");
  const rooms = {};
  for (const gameid of Object.keys(games)) {
    const info = games[gameid];
    if (!rooms[info.room]) {
      rooms[info.room] = {
        code: info.room,
        names: `${info.players.X.name} vs ${info.players.O.name}`,
        gameids: [],
      };
    }
    rooms[info.room].gameids.push(gameid);
  }
  return Object.values(rooms);
}