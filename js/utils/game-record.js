import { checkWin, createEmptyBoard, isBoardFull, otherRole } from "./game-logic.js";

const HASH_SEEDS = [0x811c9dc5, 0x01000193, 0x12345678, 0x9e3779b9];

function hashText(text, seed) {
  let hash = seed;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

// The same text always gives the same UUID-shaped ID
function textToId(text) {
  const hex = HASH_SEEDS.map((seed) => hashText(text, seed)).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "4" + hex.slice(13, 16),
    "8" + hex.slice(17, 20),
    hex.slice(20, 32),
  ].join("-");
}

// Both players get the same gameid for a round, without sending it to each other
export function makeGameId(room) {
  return textToId([room.code, room.boardNo, room.players.X.name, room.players.O.name].join("|"));
}

// One name = one player on every browser ("Cha" and "cha" are the same player)
export function makePlayerId(name) {
  return textToId("player|" + name.trim().toLowerCase());
}

function twoDigits(number) {
  return String(number).padStart(2, "0");
}

// 2026-12-16 16:05:09
export function formatDateSave(date) {
  const day = [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join("-");
  const time = [twoDigits(date.getHours()), twoDigits(date.getMinutes()), twoDigits(date.getSeconds())].join(":");
  return `${day} ${time}`;
}

export function buildBoard(moves) {
  const board = createEmptyBoard();
  moves.forEach((move) => (board[move.location] = move.symbol));
  return board;
}

// Who played, and how the game ended: "won", "draw" or "incomplete"
export function getGameSummary(moves) {
  const names = { X: "", O: "" };
  moves.forEach((move) => (names[move.symbol] = move.playerName));

  const board = buildBoard(moves);
  const win = checkWin(board);
  if (win) return { names, result: "won", winner: win.winner, winLine: win.line };
  if (isBoardFull(board)) return { names, result: "draw", winner: "", winLine: [] };
  return { names, result: "incomplete", winner: "", winLine: [] };
}

// The result from one player's side: "Beat Ana", "Lost to Ana", "Draw with Ana" or "Incomplete"
export function describeForPlayer(summary, moves, playerid) {
  const mine = moves.find((move) => move.playerid === playerid);
  if (!mine || summary.result === "incomplete") return { type: "incomplete", text: "Incomplete" };

  const opponent = summary.names[otherRole(mine.symbol)] || "someone";
  if (summary.result === "draw") return { type: "draw", text: `Draw with ${opponent}` };
  if (summary.winner === mine.symbol) return { type: "win", text: `Beat ${opponent}` };
  return { type: "lose", text: `Lost to ${opponent}` };
}

// The result for everyone: "Ana won", "Draw" or "Incomplete"
export function describeResult(summary) {
  if (summary.result === "won") return `${summary.names[summary.winner]} won`;
  if (summary.result === "draw") return "Draw";
  return "Incomplete";
}