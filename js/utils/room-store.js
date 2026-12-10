// room-store.js — keeps the game in sync with the servlet.
//
// The servlet only knows rooms (keys), how many players joined (1 or 2) and a
// 3×3 board. So the game uses a few extra rooms to share everything else:
//
//   JOY26            round 1 board (also the room the players join)
//   JOY26-B2, -B3    the board after each "Play again" / "Restart"
//   JOY26-NAMES      a board holding the names: (0,0) = Player 1, (0,1) = Player 2
//   JOY26-PX / -PO   each player's lobby state: (0,0) = character, (0,1) = "ready"
//   JOY26-START      "flag": the host pressed Start game
//   JOY26-AGAIN2X    "flag": Player 1 pressed Play again after board 2
//   JOY26-RESTART2   "flag": someone restarted board 2
//   JOY26-AWAYX / -AWAYO  "flag": that player's window was closed or refreshed. The
//                    page clears it when it comes back (a refresh). If it stays up for
//                    AWAY_GRACE_MS, the others end the game (the window was really closed).
//   JOY26-BACKX / -BACKO  a board with a timestamp at (0,0), written when that player's
//                    window comes back from a refresh. Others compare it to the last one
//                    they saw, so the "is back!" toast never depends on catching the flag.
//
// A flag is raised by calling createGame twice on that key, so check() becomes
// "true" for the other player. Every window asks the servlet for changes every
// second (polling).
//
// This window's copy of the game is kept in sessionStorage:
// { code, role, status: "waiting" | "playing" | "finished" | "closed",
//   players: { X: { name, character, ready }, O: {...} or null },
//   board, boardNo, synced, turn, starter, round, winner, winLine, scores,
//   rematch, loseStreak, leftBy, notice }

import { SERVER, checkGame, createGame, getBoard, resetGame, sendMove } from "./api.js";
import { ROLE_LABELS, getCharacter } from "./characters.js";
import { checkWin, createEmptyBoard, indexToPosition, isBoardFull, otherRole } from "./game-logic.js";
import { generateRoomCode } from "./helpers.js";
import { clearCurrentSeat, saveCurrentSeat } from "./storage.js";
import { showToast } from "../components/toast.js";
import { goTo } from "../main.js";

const POLL_MS = 1000;
const AWAY_GRACE_MS = 10000; // how long a refreshing player has to come back

const roomKeys = {
  board: (code, number) => (number === 1 ? code : `${code}-B${number}`),
  names: (code) => `${code}-NAMES`,
  player: (code, role) => `${code}-P${role}`,
  start: (code) => `${code}-START`,
  again: (code, number, role) => `${code}-AGAIN${number}${role}`,
  restart: (code, number) => `${code}-RESTART${number}`,
  away: (code, role) => `${code}-AWAY${role}`,
  back: (code, role) => `${code}-BACK${role}`,
};

// ---------- This window's copy of the room ----------

export function getRoom() {
  const saved = sessionStorage.getItem("room");
  return saved ? JSON.parse(saved) : null;
}

function saveRoom(room) {
  sessionStorage.setItem("room", JSON.stringify(room));
  window.dispatchEvent(new CustomEvent("roomchange", { detail: room }));
}

// Calls onChange(room) every time the room changes. Returns a function to stop.
export function watchRoom(onChange) {
  const handler = (event) => onChange(event.detail);
  window.addEventListener("roomchange", handler);
  return () => window.removeEventListener("roomchange", handler);
}

function newRoom(code, role) {
  return {
    code, role, status: "waiting",
    players: { X: null, O: null },
    board: createEmptyBoard(), boardNo: 1, synced: true,
    turn: "X", starter: "X", round: 1,
    winner: "", winLine: [],
    scores: { X: 0, O: 0, draw: 0 },
    rematch: { X: false, O: false },
    loseStreak: 0,
    leftBy: "", notice: null,
    awaySince: { X: 0, O: 0 },
    backStamp: { X: null, O: null }, // last "I'm back" stamp seen (null = not read yet)
  };
}

function newPlayer(name) {
  return { name, character: "", ready: false };
}

// A message for the page to show as a toast (things the OTHER player did).
// Green ("success") for good or neutral news, red ("error") for bad news.
function setNotice(room, text, type = "success") {
  room.notice = { text, type, at: Date.now() };
}

// The page shows each notice once; page.lastNoticeAt remembers the last one shown
export function showNewNotice(page, room) {
  if (room.notice && room.notice.at > page.lastNoticeAt) showToast(room.notice.text, room.notice.type);
  if (room.notice) page.lastNoticeAt = room.notice.at;
}

export function getRoleName(room, role) {
  return room.players[role] ? room.players[role].name : ROLE_LABELS[role];
}

export function getOpponentName(room) {
  return room.role === "spectator" ? "A player" : getRoleName(room, otherRole(room.role));
}

// An error shown under a form field (field: "name" or "code") or as a red toast
function gameError(message, field = "") {
  const error = new Error(message);
  error.field = field;
  return error;
}

// ---------- Small server helpers ----------

async function raiseFlag(key) {
  await createGame(key);
  await createGame(key);
}

// "X::O::::::" → ["X", "", "O", "", "", "", "", "", ""]  (null if there is no board)
function parseBoard(text) {
  if (!text.includes(":")) return null;
  return text.split(":").slice(0, 9);
}

function writeName(code, name, x) {
  return sendMove(roomKeys.names(code), name, 0, x);
}

// A player's lobby state is rewritten as a whole: (0,0) = character, (0,1) = "ready"
async function writePlayerState(code, role, character, ready) {
  const key = roomKeys.player(code, role);
  await resetGame(key);
  await raiseFlag(key);
  if (character) await sendMove(key, character, 0, 0);
  if (character && ready) await sendMove(key, "ready", 0, 1);
}

async function readPlayerState(room, role) {
  const cells = parseBoard(await getBoard(roomKeys.player(room.code, role)));
  if (!cells || !room.players[role]) return; // being rewritten right now: keep what we had
  room.players[role].character = cells[0] || "";
  room.players[role].ready = cells[1] === "ready";
}

// Runs one change at a time, so a click and the polling never mix
let queue = Promise.resolve();
function runInOrder(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

// Updates turn, win and draw from a board that came from the servlet
function applyBoard(room, board) {
  room.board = board;
  const xCount = board.filter((tile) => tile === "X").length;
  const oCount = board.filter((tile) => tile === "O").length;
  room.turn = xCount === oCount ? room.starter : otherRole(room.starter);
  if (room.status !== "playing") return;

  const result = checkWin(board);
  if (result) {
    room.status = "finished";
    room.winner = result.winner;
    room.winLine = result.line;
    room.scores[result.winner]++;
    // Losses in a row: +1 on a loss, back to 0 on a win or a draw
    if (room.role !== "spectator") room.loseStreak = result.winner === room.role ? 0 : room.loseStreak + 1;
  } else if (isBoardFull(board)) {
    room.status = "finished";
    room.winner = "draw";
    room.scores.draw++;
    room.loseStreak = 0;
  }
}

// Moves both players to a fresh board (after Play again or Restart)
async function goToNextBoard(room, isRematch) {
  room.boardNo++;
  if (isRematch) {
    room.starter = otherRole(room.starter); // take turns going first
    room.round++;
  }
  room.board = createEmptyBoard();
  room.turn = room.starter;
  room.winner = "";
  room.winLine = [];
  room.rematch = { X: false, O: false };
  room.status = "playing";
  room.synced = false; // true once both players created the new board
  if (room.role !== "spectator") await createGame(roomKeys.board(room.code, room.boardNo));
}

function closeRoom(room, leftBy) {
  room.status = "closed";
  room.leftBy = leftBy;
  saveRoom(room);
  stopSync();
}

// ---------- Create / join ----------

export async function createRoom(playerName) {
  let code = "";
  for (let attempt = 0; attempt < 10 && !code; attempt++) {
    const candidate = generateRoomCode();
    const taken = parseBoard(await getBoard(roomKeys.names(candidate))) || (await checkGame(candidate));
    if (!taken) code = candidate;
  }
  if (!code || (await createGame(code)) !== "X") throw gameError("Couldn't create a room. Please try again.");

  await raiseFlag(roomKeys.names(code));
  await writeName(code, playerName, 0);
  await raiseFlag(roomKeys.player(code, "X"));

  const room = newRoom(code, "X");
  room.players.X = newPlayer(playerName);
  saveRoom(room);
  saveCurrentSeat({ roomCode: code, role: "X" });
  startSync();
  return room;
}

// asSpectator: true for the Spectate pop-up (no name needed). If you ask to play but the
// room is already full, you join as a spectator instead. Returns the new room
// (check room.role to see which one you got).
export async function joinRoom(roomCode, playerName, asSpectator) {
  const code = roomCode.trim().toUpperCase();
  const names = parseBoard(await getBoard(roomKeys.names(code)));
  if (!names) throw gameError("No room found. Please try again.", "code");

  let role = "spectator";
  if (!asSpectator) {
    if (names[0].toLowerCase() === playerName.toLowerCase()) {
      throw gameError(`"${playerName}" is already in this room. Please use another name.`, "name");
    }
    const answer = await createGame(code);
    if (answer !== SERVER.ALREADY_STARTED) {
      if (answer !== "O") {
        await resetGame(code); // we just made an empty room by mistake: remove it
        throw gameError("No room found. Please try again.", "code");
      }
      role = "O";
      await writeName(code, playerName, 1);
      await writePlayerState(code, "O", "", false);
    }
  }

  const room = newRoom(code, role);
  room.players.X = newPlayer(names[0]);
  if (role === "O") room.players.O = newPlayer(playerName);
  else if (names[1]) room.players.O = newPlayer(names[1]);

  await readPlayerState(room, "X");
  if (role === "spectator") {
    await readPlayerState(room, "O");
    await catchUpAsSpectator(room);
  }

  saveRoom(room);
  saveCurrentSeat({ roomCode: code, role });
  startSync();
  return room;
}

// A spectator joins late: replay the old boards to find the current board and scores
async function catchUpAsSpectator(room) {
  if (!(await checkGame(roomKeys.start(room.code)))) return; // still in the lobby
  room.status = "playing";

  while (await checkGame(roomKeys.board(room.code, room.boardNo + 1))) {
    const oldBoard = parseBoard(await getBoard(roomKeys.board(room.code, room.boardNo))) || [];
    const wasRestarted = await checkGame(roomKeys.restart(room.code, room.boardNo));
    const result = checkWin(oldBoard);
    if (!wasRestarted && result) room.scores[result.winner]++;
    else if (!wasRestarted && isBoardFull(oldBoard)) room.scores.draw++;
    await goToNextBoard(room, !wasRestarted);
  }
  room.synced = true;
  const board = parseBoard(await getBoard(roomKeys.board(room.code, room.boardNo)));
  if (board) applyBoard(room, board);
}

// Quitting: removes the rooms on the server so the other player sees it ended.
// Uses keepalive so it still works when the window is being closed.
export function leaveRoom() {
  stopSync();
  const room = getRoom();
  if (!room || room.status === "closed") return;
  const wasInLobby = room.status === "waiting";
  room.status = "closed";
  room.leftBy = "You";
  saveRoom(room);
  if (room.role === "spectator") return;

  const code = room.code;
  // Player 2 leaving the lobby only leaves; anyone else ends the game for everyone
  const keys = room.role === "O" && wasInLobby
    ? [code, roomKeys.player(code, "O"), roomKeys.away(code, "O")]
    : allRoomKeys(room);
  keys.forEach((key) => resetGame(key, true).catch(() => {}));
}

function allRoomKeys(room) {
  const code = room.code;
  return [code, roomKeys.names(code), roomKeys.start(code), roomKeys.player(code, "X"), roomKeys.player(code, "O"),
    roomKeys.board(code, room.boardNo), roomKeys.board(code, room.boardNo + 1),
    roomKeys.away(code, "X"), roomKeys.away(code, "O"), roomKeys.back(code, "X"), roomKeys.back(code, "O")];
}

// After a refresh: leave a new timestamp so the others can tell this player came back
async function stampBack(room) {
  const key = roomKeys.back(room.code, room.role);
  await resetGame(key);
  await raiseFlag(key);
  await sendMove(key, String(Date.now()), 0, 0);
}

// The window is closing or refreshing: don't end anything, just raise the "away" flag.
// (Two createGame calls make the flag true; keepalive lets them finish while the page unloads.)
export function markAway() {
  const room = getRoom();
  if (!room || room.status === "closed" || room.role === "spectator") return;
  const key = roomKeys.away(room.code, room.role);
  createGame(key, true).catch(() => {});
  createGame(key, true).catch(() => {});
}

// The other side was away too long: remove the room from the server and close it here
function endRoomBecauseAway(room, name) {
  allRoomKeys(room).forEach((key) => resetGame(key).catch(() => {}));
  closeRoom(room, name);
}

// "" = here, "away" = gone for less than AWAY_GRACE_MS (maybe refreshing), "gone" = too long
async function awayState(room, role) {
  if (!room.awaySince) room.awaySince = { X: 0, O: 0 };
  if (!room.backStamp) room.backStamp = { X: null, O: null };
  const name = getRoleName(room, role);
  if (!room.players[role]) return "";

  // A new stamp means that player refreshed and is back (even if we never saw the flag)
  const cells = parseBoard(await getBoard(roomKeys.back(room.code, role)));
  if (cells) {
    const stamp = cells[0] || "";
    if (room.backStamp[role] !== null && stamp && stamp !== room.backStamp[role]) setNotice(room, `${name} is back!`);
    room.backStamp[role] = stamp;
  } else if (room.backStamp[role] === null) {
    room.backStamp[role] = ""; // nothing there yet: the first stamp we see later is a real "back"
  }

  if (!(await checkGame(roomKeys.away(room.code, role)))) {
    room.awaySince[role] = 0;
    return "";
  }
  if (!room.awaySince[role]) {
    room.awaySince[role] = Date.now();
    setNotice(room, `${name} disconnected. Waiting for them to come back…`, "error");
  }
  return Date.now() - room.awaySince[role] >= AWAY_GRACE_MS ? "gone" : "away";
}

// In a game: ends it when a player (or, for a spectator, either player) stayed away too long.
// Returns true when the room was closed.
async function checkPlayersAway(room) {
  const roles = room.role === "spectator" ? ["X", "O"] : [otherRole(room.role)];
  for (const role of roles) {
    if ((await awayState(room, role)) === "gone") {
      endRoomBecauseAway(room, getRoleName(room, role));
      return true;
    }
  }
  return false;
}

// LEAVE in the lobby / QUIT in the game: leave the room and go to the landing page
export function exitToHome(page) {
  page.destroy(); // first, so this page doesn't show "Room closed" for its own leaving
  leaveRoom();
  clearCurrentSeat();
  goTo("home");
}

// ---------- Lobby actions ----------
// Every button action runs through changeRoom: it waits its turn (runInOrder),
// gets this window's room, lets the action change it, then saves it so the page updates.

function changeRoom(change) {
  return runInOrder(async () => {
    const room = getRoom();
    const result = await change(room);
    saveRoom(room);
    return result;
  });
}

export function pickCharacter(characterId) {
  return changeRoom(async (room) => {
    const me = room.players[room.role];
    const opponent = room.players[otherRole(room.role)];
    const character = getCharacter(characterId);

    if (room.role === "spectator") throw gameError("You're watching this room, so you can't pick a character.");
    if (me.ready) throw gameError("You're ready. Press Ready again to change your character.");
    if (opponent && opponent.character === characterId) {
      throw gameError(`${opponent.name} already picked ${character.name}. Choose another character.`);
    }
    if (me.character === characterId) return;

    await writePlayerState(room.code, room.role, characterId, false);
    me.character = characterId;
  });
}

// Returns true when you are now ready, false when you are not ready anymore
export function toggleReady() {
  return changeRoom(async (room) => {
    const me = room.players[room.role];
    if (!me.character) throw gameError("Pick your character first, then press Ready.");

    if (me.ready) await writePlayerState(room.code, room.role, me.character, false);
    else await sendMove(roomKeys.player(room.code, room.role), "ready", 0, 1);
    me.ready = !me.ready;
    return me.ready;
  });
}

export function startGame() {
  return changeRoom(async (room) => {
    const me = room.players.X;
    const guest = room.players.O;
    if (room.role !== "X") throw gameError("Only the host can start the game.");
    if (!guest) throw gameError(`Waiting for Player 2 to join. Share room code ${room.code}.`);
    if (!me.ready) throw gameError("Pick your character and press Ready first.");
    if (!guest.ready) throw gameError(`${guest.name} isn't ready yet.`);

    await raiseFlag(roomKeys.start(room.code));
    room.status = "playing";
  });
}

// ---------- Game actions ----------

export function makeMove(index) {
  return changeRoom(async (room) => {
    if (room.role === "spectator") throw gameError("You're watching this game, so you can't place a mark.");
    if (room.status !== "playing") throw gameError("This round is over. Press Play again to start a new one.");
    if (!room.synced) throw gameError(`Waiting for ${getOpponentName(room)} to get the new board ready.`);
    if (room.turn !== room.role) throw gameError(`It's ${getRoleName(room, room.turn)}'s turn. Please wait.`);
    if (room.board[index] !== "") throw gameError("That square is already taken. Pick an empty one.");

    const { x, y } = indexToPosition(index);
    const answer = await sendMove(roomKeys.board(room.code, room.boardNo), room.role, y, x);
    if (answer === SERVER.TAKEN) throw gameError("That square is already taken. Pick an empty one.");
    const board = parseBoard(answer);
    if (!board) throw gameError("Your move didn't go through. Please try again.");

    applyBoard(room, board);
  });
}

// Play again: a new round starts once BOTH players pressed it
export function requestRematch() {
  return changeRoom(async (room) => {
    if (room.status !== "finished" || room.rematch[room.role]) return;
    await raiseFlag(roomKeys.again(room.code, room.boardNo, room.role));
    room.rematch[room.role] = true;
  });
}

// Restart: a fresh board for both players (scores are kept)
export function restartRound() {
  return changeRoom(async (room) => {
    if (room.status !== "playing" || !room.synced) throw gameError("You can only restart while a round is being played.");
    await raiseFlag(roomKeys.restart(room.code, room.boardNo));
    await goToNextBoard(room, false);
  });
}

// ---------- Polling ----------

let syncToken = 0;
let isOffline = false;

let backChecks = 0;

let announceBack = false;

// returning: true when the page was refreshed and you are back in a room
export function startSync(returning = false) {
  announceBack = returning;
  backChecks = 3; // after a refresh: clear my own "away" flag (a few times, in case it arrives late)
  const token = ++syncToken;
  const tick = async () => {
    if (token !== syncToken) return;
    try {
      await runInOrder(syncOnce);
      if (isOffline) showToast("Reconnected to the game server.", "success");
      isOffline = false;
    } catch (error) {
      if (!isOffline) showToast("Lost connection to the game server. Retrying…", "error");
      isOffline = true;
    }
    if (token === syncToken) setTimeout(tick, POLL_MS);
  };
  setTimeout(tick, POLL_MS);
}

function stopSync() {
  syncToken++;
}

async function syncOnce() {
  const room = getRoom();
  if (!room || room.status === "closed") return stopSync();

  if (backChecks > 0 && room.role !== "spectator") {
    backChecks--;
    await resetGame(roomKeys.away(room.code, room.role));
  }
  if (announceBack && room.role !== "spectator") {
    announceBack = false;
    await stampBack(room);
  }

  const before = JSON.stringify(room);
  if (room.status === "waiting") await syncLobby(room);
  else await syncGame(room);
  if (room.status !== "closed" && JSON.stringify(room) !== before) saveRoom(room);
}

async function syncLobby(room) {
  const bothJoined = await checkGame(room.code);

  if (room.role === "X") {
    // Player 2 closed their window and didn't come back: treat it like leaving the lobby
    const guestGone = room.players.O && (await awayState(room, "O")) === "gone";
    if (bothJoined && !guestGone) {
      if (!room.players.O) {
        const names = parseBoard(await getBoard(roomKeys.names(room.code))) || [];
        if (!names[1]) return; // Player 2 is still writing their name
        room.players.O = newPlayer(names[1]);
        setNotice(room, `${names[1]} joined the game.`, "success");
      }
      await readPlayerState(room, "O");
    } else if (room.players.O) {
      // Player 2 left the lobby: open the room again for someone else
      setNotice(room, `${room.players.O.name} left the lobby. Waiting for another player…`, "error");
      room.players.O = null;
      room.awaySince.O = 0;
      await resetGame(roomKeys.names(room.code));
      await resetGame(roomKeys.player(room.code, "O"));
      await resetGame(roomKeys.away(room.code, "O"));
      await raiseFlag(roomKeys.names(room.code));
      await writeName(room.code, room.players.X.name, 0);
      await resetGame(room.code); // still has 2 players when Player 2 never said goodbye
      await createGame(room.code);
    }
    await resolveSamePick(room);
    return;
  }

  // Spectators: the room still exists as long as its names room exists.
  // (Player 2 may not have joined yet, so "2 players" can't be used here.)
  if (room.role === "spectator") {
    if ((await awayState(room, "X")) === "gone") return endRoomBecauseAway(room, room.players.X.name);
    const names = parseBoard(await getBoard(roomKeys.names(room.code)));
    if (!names) {
      // Missing twice in a row = the host closed it (once can be the host reopening the room)
      room.missingChecks = (room.missingChecks || 0) + 1;
      if (room.missingChecks >= 2) return closeRoom(room, room.players.X.name);
      return;
    }
    room.missingChecks = 0;
    if (bothJoined && names[1]) {
      if (!room.players.O) room.players.O = newPlayer(names[1]);
      await readPlayerState(room, "O");
    } else {
      room.players.O = null; // Player 2 hasn't joined yet, or left the lobby
    }
    await readPlayerState(room, "X");
    if (await checkGame(roomKeys.start(room.code))) room.status = "playing";
    return;
  }

  // Player 2: the room has 2 players until the host leaves
  if ((await awayState(room, "X")) === "gone") return endRoomBecauseAway(room, room.players.X.name);
  if (!bothJoined) return closeRoom(room, room.players.X.name);
  await readPlayerState(room, "X");
  await resolveSamePick(room);
  if (await checkGame(roomKeys.start(room.code))) room.status = "playing";
}

// Both players clicked the same character at the same moment: one of them picks again.
// A ready player keeps it; if neither is ready, Player 1 keeps it.
async function resolveSamePick(room) {
  if (room.role === "spectator") return;
  const me = room.players[room.role];
  const opponent = room.players[otherRole(room.role)];
  if (!me || !opponent || !me.character || me.character !== opponent.character) return;

  const iGiveWay = !me.ready && (opponent.ready || room.role === "O");
  if (!iGiveWay) return;
  const name = getCharacter(me.character).name;
  await writePlayerState(room.code, room.role, "", false);
  me.character = "";
  me.ready = false;
  setNotice(room, `${opponent.name} picked ${name} first. Choose another character.`, "error");
}

async function syncGame(room) {
  if (await checkPlayersAway(room)) return;
  const boardKey = roomKeys.board(room.code, room.boardNo);

  if (!room.synced) {
    if (await checkGame(boardKey)) room.synced = true;
    else if (!(await checkGame(roomKeys.names(room.code)))) closeRoom(room, getOpponentName(room)); // they quit
    return;
  }

  const board = parseBoard(await getBoard(boardKey));
  if (!board) return closeRoom(room, getOpponentName(room));
  if (board.join() !== room.board.join()) applyBoard(room, board);

  if (room.status === "playing") {
    if (await checkGame(roomKeys.restart(room.code, room.boardNo))) {
      setNotice(room, `${getOpponentName(room)} restarted the round.`, "error");
      await goToNextBoard(room, false);
    }
    return;
  }

  // Round finished: watch for Play again from both players
  for (const role of ["X", "O"]) {
    if (!room.rematch[role] && (await checkGame(roomKeys.again(room.code, room.boardNo, role)))) {
      room.rematch[role] = true;
      if (role !== room.role) setNotice(room, `${getRoleName(room, role)} wants a rematch!`);
    }
  }
  if (room.rematch.X && room.rematch.O) {
    await goToNextBoard(room, true);
    setNotice(room, `Round ${room.round}! ${getRoleName(room, room.starter)} goes first.`);
  }
}
