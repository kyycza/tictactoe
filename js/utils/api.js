// api.js — requests to the instructor's servlet (TicTacToeServer.war on Payara)
// Both players use the servlet, so the game works between different browsers
// and different devices.
//
// Where is the servlet? Payara names the app after the .war file, so
// TicTacToeServer_3.war runs at http://localhost:8080/TicTacToeServer_3/...
// The game tries the usual names by itself (SERVER_PATHS). If yours is different,
// put the full address in SERVER_URL, e.g. "http://localhost:8080/MyGame/tictactoeserver".
//
// Offline mode: if no servlet answers, the game uses a copy of the servlet saved
// in this browser (localStorage). Then only windows of the SAME browser can play
// together. Set ALLOW_OFFLINE_MODE to false to always require the servlet.

import { showToast } from "../components/toast.js";

const SERVER_URL = "http://localhost:8080/TicTacToeServer/tictactoeserver";
const SERVER_PORT = 8080;
const SERVER_PATHS = [];
const ALLOW_OFFLINE_MODE = false;

// What the servlet sends back
export const SERVER = {
  NOT_STARTED: "[GAME NOT YET STARTED]",
  ALREADY_STARTED: "[GAME ALREADY STARTED]",
  TAKEN: "[TAKEN]",
};

let serverMode = "";       // "online", "offline" or "" (not checked yet)
let serverBaseUrl = "";    // the servlet address that answered
let detecting = null;

async function callServer(action, params, keepalive = false) {
  if (serverMode === "") await detectServer();
  if (serverMode === "offline") return callOfflineServer(action, params);

  const url = `${serverBaseUrl}/${action}?${new URLSearchParams(params)}`;
  let response;
  try {
    response = await fetch(url, { cache: "no-store", keepalive });
  } catch (error) {
    throw new Error("Lost connection to the game server. Make sure Payara is running.");
  }
  if (!response.ok) throw new Error("The game server returned an error. Please try again.");
  return (await response.text()).trim();
}

// All the addresses where the servlet could be
function getServerCandidates() {
  if (SERVER_URL) return [SERVER_URL];
  const hosts = [...new Set([window.location.hostname, "localhost", "127.0.0.1"].filter(Boolean))];
  const candidates = [];
  for (const host of hosts) {
    for (const path of SERVER_PATHS) candidates.push(`http://${host}:${SERVER_PORT}/${path}/tictactoeserver`);
  }
  return candidates;
}

// The servlet's check answers exactly "true" or "false"
async function servletAnswers(baseUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(`${baseUrl}/check?key=connection-test`, { cache: "no-store", signal: controller.signal });
    const text = (await response.text()).trim();
    return response.ok && (text === "true" || text === "false");
  } catch (error) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Finds the servlet once (every request waits for the same check)
function detectServer() {
  if (!detecting) detecting = findServer();
  return detecting;
}

async function findServer() {
  for (const candidate of getServerCandidates()) {
    if (await servletAnswers(candidate)) {
      serverBaseUrl = candidate;
      serverMode = "online";
      return;
    }
  }
  if (!ALLOW_OFFLINE_MODE) {
    detecting = null;
    throw new Error("Could not reach the game server. Make sure Payara is running.");
  }
  serverMode = "offline";
  showOfflineBadge();
  showToast("Game server not found: offline mode. Only windows of this browser can play together.", "error");
}

// A small label at the bottom while in offline mode, so it's never a surprise
function showOfflineBadge() {
  if (document.getElementById("offline-badge")) return;
  const badge = document.createElement("p");
  badge.id = "offline-badge";
  badge.textContent = "Offline mode: Payara not found. Only windows of this browser can play together.";
  document.body.append(badge);
  document.body.classList.add("is-offline");
}

// Create new game: "X" (new room), "O" (2nd player joined) or "[GAME ALREADY STARTED]"
export function createGame(key, keepalive = false) {
  return callServer("createGame", { key }, keepalive);
}

// Add a new move: the new board, or "[TAKEN]"
export function sendMove(key, tile, y, x) {
  return callServer("move", { key, tile, y, x });
}

// Reset/remove a created game: "[EXIT]" or "[NO GAME TO RESET]"
export function resetGame(key, keepalive = false) {
  return callServer("reset", { key }, keepalive);
}

// true only when the game has 2 players
export async function checkGame(key) {
  return (await callServer("check", { key })) === "true";
}

// The board as "X::O::::::" (row by row), or "[GAME NOT YET STARTED]"
export function getBoard(key) {
  return callServer("board", { key });
}

// ---------- Offline copy of the servlet (same answers, saved in localStorage) ----------

function callOfflineServer(action, params) {
  const storageKey = `offline-game-${params.key}`;
  const saved = localStorage.getItem(storageKey);
  const game = saved ? JSON.parse(saved) : null;
  const boardText = (board) => board.map((tile) => tile + ":").join("");
  const save = (value) => localStorage.setItem(storageKey, JSON.stringify(value));

  if (action === "createGame") {
    if (!game) {
      save({ players: 1, board: Array(9).fill("") });
      return "X";
    }
    if (game.players === 1) {
      game.players = 2;
      save(game);
      return "O";
    }
    return SERVER.ALREADY_STARTED;
  }
  if (action === "check") return game && game.players === 2 ? "true" : "false";
  if (action === "board") return game && game.players === 2 ? boardText(game.board) : SERVER.NOT_STARTED;
  if (action === "move") {
    if (!game || game.players !== 2) return "";
    const index = Number(params.y) * 3 + Number(params.x);
    if (game.board[index] !== "") return SERVER.TAKEN;
    game.board[index] = params.tile;
    save(game);
    return boardText(game.board);
  }
  if (action === "reset") {
    if (!game) return "[NO GAME TO RESET]";
    localStorage.removeItem(storageKey);
    return "[EXIT]";
  }
  return "";
}
