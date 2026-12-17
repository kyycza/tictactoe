import { generateUUID } from "../utils/helpers.js";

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

// One playerid per name on this browser, so the same name keeps its history
export function getPlayerId(name) {
  const key = name.trim().toLowerCase();
  const ids = JSON.parse(localStorage.getItem("playerIds") || "{}");
  const names = JSON.parse(localStorage.getItem("playerNames") || "{}");
  if (!ids[key]) {
    ids[key] = generateUUID();
    localStorage.setItem("playerIds", JSON.stringify(ids));
  }
  if (!names[key]) {
    names[key] = name.trim();
    localStorage.setItem("playerNames", JSON.stringify(names));
  }
  return ids[key];
}

// The players who played on this browser: [{ name, playerid }]
export function getSavedPlayers() {
  const ids = JSON.parse(localStorage.getItem("playerIds") || "{}");
  const names = JSON.parse(localStorage.getItem("playerNames") || "{}");
  return Object.keys(ids).map((key) => ({
    name: names[key] || key,
    playerid: ids[key],
  }));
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
