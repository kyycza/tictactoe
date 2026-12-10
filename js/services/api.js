import { showToast } from "../components/toast.js";

const SERVER_URL = "http://localhost:8080/TicTacToeServer/tictactoeserver";
const SERVER_PORT = 8080;
const SERVER_PATHS = [];
const ALLOW_OFFLINE_MODE = false;

export const SERVER = {
  NOT_STARTED: "[GAME NOT YET STARTED]",
  ALREADY_STARTED: "[GAME ALREADY STARTED]",
  TAKEN: "[TAKEN]",
};

let serverMode = "";
let serverBaseUrl = "";
let detecting = null;

async function callServer(action, params, keepalive = false) {
  if (serverMode === "") await detectServer();
  if (serverMode === "offline") return callOfflineServer(action, params);

  const url = `${serverBaseUrl}/${action}?${new URLSearchParams(params)}`;
  let response;
  try {
    response = await fetch(url, { cache: "no-store", keepalive });
  } catch (error) {
    throw new Error(
      "Lost connection to the game server. Make sure Payara is running.",
    );
  }
  if (!response.ok)
    throw new Error("The game server returned an error. Please try again.");
  return (await response.text()).trim();
}

function getServerCandidates() {
  if (SERVER_URL) return [SERVER_URL];
  const hosts = [
    ...new Set(
      [window.location.hostname, "localhost", "127.0.0.1"].filter(Boolean),
    ),
  ];
  const candidates = [];
  for (const host of hosts) {
    for (const path of SERVER_PATHS)
      candidates.push(`http://${host}:${SERVER_PORT}/${path}/tictactoeserver`);
  }
  return candidates;
}

async function servletAnswers(baseUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(`${baseUrl}/check?key=connection-test`, {
      cache: "no-store",
      signal: controller.signal,
    });
    const text = (await response.text()).trim();
    return response.ok && (text === "true" || text === "false");
  } catch (error) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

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
    throw new Error(
      "Could not reach the game server. Make sure Payara is running.",
    );
  }
  serverMode = "offline";
  showOfflineBadge();
  showToast(
    "Game server not found: offline mode. Only windows of this browser can play together.",
    "error",
  );
}

function showOfflineBadge() {
  if (document.getElementById("offline-badge")) return;
  const badge = document.createElement("p");
  badge.id = "offline-badge";
  badge.textContent =
    "Offline mode: Payara not found. Only windows of this browser can play together.";
  document.body.append(badge);
  document.body.classList.add("is-offline");
}

export function createGame(key, keepalive = false) {
  return callServer("createGame", { key }, keepalive);
}

export function sendMove(key, tile, y, x) {
  return callServer("move", { key, tile, y, x });
}

export function resetGame(key, keepalive = false) {
  return callServer("reset", { key }, keepalive);
}

export async function checkGame(key) {
  return (await callServer("check", { key })) === "true";
}

export function getBoard(key) {
  return callServer("board", { key });
}

function callOfflineServer(action, params) {
  const storageKey = `offline-game-${params.key}`;
  const saved = localStorage.getItem(storageKey);
  const game = saved ? JSON.parse(saved) : null;
  const boardText = (board) => board.map((tile) => tile + ":").join("");
  const save = (value) =>
    localStorage.setItem(storageKey, JSON.stringify(value));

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
  if (action === "board")
    return game && game.players === 2
      ? boardText(game.board)
      : SERVER.NOT_STARTED;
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
