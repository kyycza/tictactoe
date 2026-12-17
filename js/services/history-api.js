const HISTORY_URL = "http://localhost:8080/tictactoe-ws/api/v1";

const STATUS_MESSAGES = {
  400: "Record could not be saved.",
  404: "Record not found.",
  500: "The server ran into an unexpected exception.",
};

async function callHistory(path, options = {}) {
  let response;
  try {
    response = await fetch(`${HISTORY_URL}${path}`, {
      cache: "no-store",
      ...options,
      headers: { Accept: "application/json", ...options.headers },
    });
  } catch (error) {
    throw new Error(
      "Could not reach the history service. Make sure Payara is running.",
    );
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      body.msg || STATUS_MESSAGES[response.status] || "Something went wrong.",
    );
    error.status = response.status;
    throw error;
  }
  return body;
}

export function checkHistoryService() {
  return callHistory("/health");
}

export function saveMove(move) {
  return callHistory("/games/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(move),
  });
}

export function getPlayerGames(playerid) {
  return callHistory(`/players/${encodeURIComponent(playerid)}/games`);
}

export function getAllPlayers() {
  return callHistory("/players");
}

export function getGameMoves(gameid) {
  return callHistory(`/games/${encodeURIComponent(gameid)}`);
}