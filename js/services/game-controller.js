import {
  SERVER,
  checkGame,
  createGame,
  getBoard,
  resetGame,
  sendMove,
} from "./api.js";
import { clearCurrentSeat, saveCurrentSeat, saveGameInfo } from "./storage.js";
import { saveMove } from "./history-api.js";
import { startSync, stopSync } from "./game-sync.js";
import { ROLE_LABELS, getCharacter } from "../utils/characters.js";
import {
  checkWin,
  createEmptyBoard,
  indexToPosition,
  isBoardFull,
  otherRole,
} from "../utils/game-logic.js";
import { generateRoomCode } from "../utils/helpers.js";
import { formatDateSave, makeGameId, makePlayerId } from "../utils/game-record.js";
import { showToast } from "../components/toast.js";
import { goTo } from "../main.js";

export const roomKeys = {
  board: (code, number) => (number === 1 ? code : `${code}-B${number}`),
  names: (code) => `${code}-NAMES`,
  player: (code, role) => `${code}-P${role}`,
  start: (code) => `${code}-START`,
  again: (code, number, role) => `${code}-AGAIN${number}${role}`,
  restart: (code, number) => `${code}-RESTART${number}`,
  away: (code, role) => `${code}-AWAY${role}`,
  back: (code, role) => `${code}-BACK${role}`,
};

export function getRoom() {
  const saved = sessionStorage.getItem("room");
  return saved ? JSON.parse(saved) : null;
}

export function saveRoom(room) {
  sessionStorage.setItem("room", JSON.stringify(room));
  window.dispatchEvent(new CustomEvent("roomchange", { detail: room }));
}

export function watchRoom(onChange) {
  const handler = (event) => onChange(event.detail);
  window.addEventListener("roomchange", handler);
  return () => window.removeEventListener("roomchange", handler);
}

function newRoom(code, role) {
  return {
    code,
    role,
    status: "waiting",
    players: { X: null, O: null },
    board: createEmptyBoard(),
    boardNo: 1,
    synced: true,
    turn: "X",
    starter: "X",
    round: 1,
    winner: "",
    winLine: [],
    scores: { X: 0, O: 0, draw: 0 },
    rematch: { X: false, O: false },
    loseStreak: 0,
    leftBy: "",
    notice: null,
    awaySince: { X: 0, O: 0 },
    backStamp: { X: null, O: null },
  };
}

export function newPlayer(name) {
  return { name, character: "", ready: false };
}

export function setNotice(room, text, type = "success") {
  room.notice = { text, type, at: Date.now() };
}

export function showNewNotice(page, room) {
  if (room.notice && room.notice.at > page.lastNoticeAt)
    showToast(room.notice.text, room.notice.type);
  if (room.notice) page.lastNoticeAt = room.notice.at;
}

export function getRoleName(room, role) {
  return room.players[role] ? room.players[role].name : ROLE_LABELS[role];
}

export function getOpponentName(room) {
  return room.role === "spectator"
    ? "A player"
    : getRoleName(room, otherRole(room.role));
}

function gameError(message, field = "") {
  const error = new Error(message);
  error.field = field;
  return error;
}

export async function raiseFlag(key) {
  await createGame(key);
  await createGame(key);
}

export function parseBoard(text) {
  if (!text.includes(":")) return null;
  return text.split(":").slice(0, 9);
}

export function writeName(code, name, x) {
  return sendMove(roomKeys.names(code), name, 0, x);
}

export async function writePlayerState(code, role, character, ready) {
  const key = roomKeys.player(code, role);
  await resetGame(key);
  await raiseFlag(key);
  if (character) await sendMove(key, character, 0, 0);
  if (character && ready) await sendMove(key, "ready", 0, 1);
}

export async function readPlayerState(room, role) {
  const cells = parseBoard(await getBoard(roomKeys.player(room.code, role)));
  if (!cells || !room.players[role]) return;
  room.players[role].character = cells[0] || "";
  room.players[role].ready = cells[1] === "ready";
}

let queue = Promise.resolve();
export function runInOrder(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

export function applyBoard(room, board) {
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
    if (room.role !== "spectator")
      room.loseStreak = result.winner === room.role ? 0 : room.loseStreak + 1;
  } else if (isBoardFull(board)) {
    room.status = "finished";
    room.winner = "draw";
    room.scores.draw++;
    room.loseStreak = 0;
  }
}

export async function goToNextBoard(room, isRematch) {
  room.boardNo++;
  if (isRematch) {
    room.starter = otherRole(room.starter);
    room.round++;
  }
  room.board = createEmptyBoard();
  room.turn = room.starter;
  room.winner = "";
  room.winLine = [];
  room.rematch = { X: false, O: false };
  room.status = "playing";
  room.synced = false; // true once both players created the new board
  if (room.role !== "spectator")
    await createGame(roomKeys.board(room.code, room.boardNo));
}

export function closeRoom(room, leftBy) {
  room.status = "closed";
  room.leftBy = leftBy;
  saveRoom(room);
  stopSync();
}

export async function createRoom(playerName) {
  let code = "";
  for (let attempt = 0; attempt < 10 && !code; attempt++) {
    const candidate = generateRoomCode();
    const taken =
      parseBoard(await getBoard(roomKeys.names(candidate))) ||
      (await checkGame(candidate));
    if (!taken) code = candidate;
  }
  if (!code || (await createGame(code)) !== "X")
    throw gameError("Couldn't create a room. Please try again.");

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

export async function joinRoom(roomCode, playerName, asSpectator) {
  const code = roomCode.trim().toUpperCase();
  const names = parseBoard(await getBoard(roomKeys.names(code)));
  if (!names) throw gameError("No room found. Please try again.", "code");

  let role = "spectator";
  if (!asSpectator) {
    if (names[0].toLowerCase() === playerName.toLowerCase()) {
      throw gameError(
        `"${playerName}" is already in this room. Please use another name.`,
        "name",
      );
    }
    const answer = await createGame(code);
    if (answer !== SERVER.ALREADY_STARTED) {
      if (answer !== "O") {
        await resetGame(code);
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

async function catchUpAsSpectator(room) {
  if (!(await checkGame(roomKeys.start(room.code)))) return;
  room.status = "playing";

  while (await checkGame(roomKeys.board(room.code, room.boardNo + 1))) {
    const oldBoard =
      parseBoard(await getBoard(roomKeys.board(room.code, room.boardNo))) || [];
    const wasRestarted = await checkGame(
      roomKeys.restart(room.code, room.boardNo),
    );
    const result = checkWin(oldBoard);
    if (!wasRestarted && result) room.scores[result.winner]++;
    else if (!wasRestarted && isBoardFull(oldBoard)) room.scores.draw++;
    await goToNextBoard(room, !wasRestarted);
  }
  room.synced = true;
  const board = parseBoard(
    await getBoard(roomKeys.board(room.code, room.boardNo)),
  );
  if (board) applyBoard(room, board);
}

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
  const keys =
    room.role === "O" && wasInLobby
      ? [code, roomKeys.player(code, "O"), roomKeys.away(code, "O")]
      : allRoomKeys(room);
  keys.forEach((key) => resetGame(key, true).catch(() => {}));
}

export function allRoomKeys(room) {
  const code = room.code;
  return [
    code,
    roomKeys.names(code),
    roomKeys.start(code),
    roomKeys.player(code, "X"),
    roomKeys.player(code, "O"),
    roomKeys.board(code, room.boardNo),
    roomKeys.board(code, room.boardNo + 1),
    roomKeys.away(code, "X"),
    roomKeys.away(code, "O"),
    roomKeys.back(code, "X"),
    roomKeys.back(code, "O"),
  ];
}

export function exitToHome(page) {
  page.destroy();
  leaveRoom();
  clearCurrentSeat();
  goTo("home");
}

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

    if (room.role === "spectator")
      throw gameError(
        "You're watching this room, so you can't pick a character.",
      );
    if (me.ready)
      throw gameError(
        "You're ready. Press Ready again to change your character.",
      );
    if (opponent && opponent.character === characterId) {
      throw gameError(
        `${opponent.name} already picked ${character.name}. Choose another character.`,
      );
    }
    if (me.character === characterId) return;

    await writePlayerState(room.code, room.role, characterId, false);
    me.character = characterId;
  });
}

export function toggleReady() {
  return changeRoom(async (room) => {
    const me = room.players[room.role];
    if (!me.character)
      throw gameError("Pick your character first, then press Ready.");

    if (me.ready)
      await writePlayerState(room.code, room.role, me.character, false);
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
    if (!guest)
      throw gameError(
        `Waiting for Player 2 to join. Share room code ${room.code}.`,
      );
    if (!me.ready)
      throw gameError("Pick your character and press Ready first.");
    if (!guest.ready) throw gameError(`${guest.name} isn't ready yet.`);

    await raiseFlag(roomKeys.start(room.code));
    room.status = "playing";
  });
}

export function makeMove(index) {
  return changeRoom(async (room) => {
    if (room.role === "spectator")
      throw gameError("You're watching this game, so you can't place a mark.");
    if (room.status !== "playing")
      throw gameError(
        "This round is over. Press Play again to start a new one.",
      );
    if (!room.synced)
      throw gameError(
        `Waiting for ${getOpponentName(room)} to get the new board ready.`,
      );
    if (room.turn !== room.role)
      throw gameError(
        `It's ${getRoleName(room, room.turn)}'s turn. Please wait.`,
      );
    if (room.board[index] !== "")
      throw gameError("That square is already taken. Pick an empty one.");

    const { x, y } = indexToPosition(index);
    const answer = await sendMove(
      roomKeys.board(room.code, room.boardNo),
      room.role,
      y,
      x,
    );
    if (answer === SERVER.TAKEN)
      throw gameError("That square is already taken. Pick an empty one.");
    const board = parseBoard(answer);
    if (!board)
      throw gameError("Your move didn't go through. Please try again.");

    applyBoard(room, board);
    await saveMoveToHistory(room, index);
  });
}

async function saveMoveToHistory(room, index) {
  const me = room.players[room.role];
  const gameid = makeGameId(room);
  saveGameInfo(gameid, {
    room: room.code,
    players: {
      X: { name: room.players.X.name, character: room.players.X.character },
      O: { name: room.players.O.name, character: room.players.O.character },
    },
  });
  try {
    await saveMove({
      gameid,
      playerid: makePlayerId(me.name),
      playerName: me.name,
      symbol: room.role,
      location: index,
      datesave: formatDateSave(new Date()),
    });
  } catch (error) {
    showToast(`Your move wasn't saved to the history. ${error.message}`, "error");
  }
}

export function requestRematch() {
  return changeRoom(async (room) => {
    if (room.status !== "finished" || room.rematch[room.role]) return;
    await raiseFlag(roomKeys.again(room.code, room.boardNo, room.role));
    room.rematch[room.role] = true;
  });
}

export function restartRound() {
  return changeRoom(async (room) => {
    if (room.status !== "playing" || !room.synced)
      throw gameError("You can only restart while a round is being played.");
    await raiseFlag(roomKeys.restart(room.code, room.boardNo));
    await goToNextBoard(room, false);
  });
}