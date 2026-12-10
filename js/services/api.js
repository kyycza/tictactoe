const SERVER_PORT = 8080;
const SERVER_PATHS = ["TicTacToeServer", "tictactoe"];

export const SERVER = {
  NOT_STARTED: "[GAME NOT YET STARTED]",
  ALREADY_STARTED: "[GAME ALREADY STARTED]",
  TAKEN: "[TAKEN]",
};

let serverBaseUrl = "";
let detecting = null;

async function callServer(action, params, keepalive = false) {
  if (!serverBaseUrl) await detectServer();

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
      return;
    }
  }
  detecting = null;
  throw new Error(
    "Could not reach the game server. Make sure Payara is running.",
  );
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
