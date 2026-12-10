import { checkGame, createGame, getBoard, resetGame, sendMove } from "./api.js";
import {
  allRoomKeys,
  applyBoard,
  closeRoom,
  getOpponentName,
  getRoleName,
  getRoom,
  goToNextBoard,
  newPlayer,
  parseBoard,
  raiseFlag,
  readPlayerState,
  roomKeys,
  runInOrder,
  saveRoom,
  setNotice,
  writeName,
  writePlayerState,
} from "./game-controller.js";
import { getCharacter } from "../utils/characters.js";
import { otherRole } from "../utils/game-logic.js";
import { showToast } from "../components/toast.js";

const POLL_MS = 1000;
const AWAY_GRACE_MS = 10000; // how long a refreshing player has to come back

async function stampBack(room) {
  const key = roomKeys.back(room.code, room.role);
  await resetGame(key);
  await raiseFlag(key);
  await sendMove(key, String(Date.now()), 0, 0);
}

export function markAway() {
  const room = getRoom();
  if (!room || room.status === "closed" || room.role === "spectator") return;
  const key = roomKeys.away(room.code, room.role);
  createGame(key, true).catch(() => {});
  createGame(key, true).catch(() => {});
}

function endRoomBecauseAway(room, name) {
  allRoomKeys(room).forEach((key) => resetGame(key).catch(() => {}));
  closeRoom(room, name);
}

async function awayState(room, role) {
  if (!room.awaySince) room.awaySince = { X: 0, O: 0 };
  if (!room.backStamp) room.backStamp = { X: null, O: null };
  const name = getRoleName(room, role);
  if (!room.players[role]) return "";

  const cells = parseBoard(await getBoard(roomKeys.back(room.code, role)));
  if (cells) {
    const stamp = cells[0] || "";
    if (
      room.backStamp[role] !== null &&
      stamp &&
      stamp !== room.backStamp[role]
    )
      setNotice(room, `${name} is back!`);
    room.backStamp[role] = stamp;
  } else if (room.backStamp[role] === null) {
    room.backStamp[role] = "";
  }

  if (!(await checkGame(roomKeys.away(room.code, role)))) {
    room.awaySince[role] = 0;
    return "";
  }
  if (!room.awaySince[role]) {
    room.awaySince[role] = Date.now();
    setNotice(
      room,
      `${name} disconnected. Waiting for them to come back…`,
      "error",
    );
  }
  return Date.now() - room.awaySince[role] >= AWAY_GRACE_MS ? "gone" : "away";
}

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

let syncToken = 0;
let isOffline = false;

let backChecks = 0;

let announceBack = false;

export function startSync(returning = false) {
  announceBack = returning;
  backChecks = 3;
  const token = ++syncToken;
  const tick = async () => {
    if (token !== syncToken) return;
    try {
      await runInOrder(syncOnce);
      if (isOffline) showToast("Reconnected to the game server.", "success");
      isOffline = false;
    } catch (error) {
      if (!isOffline)
        showToast("Lost connection to the game server. Retrying…", "error");
      isOffline = true;
    }
    if (token === syncToken) setTimeout(tick, POLL_MS);
  };
  setTimeout(tick, POLL_MS);
}

export function stopSync() {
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
  if (room.status !== "closed" && JSON.stringify(room) !== before)
    saveRoom(room);
}

async function syncLobby(room) {
  const bothJoined = await checkGame(room.code);

  if (room.role === "X") {
    const guestGone = room.players.O && (await awayState(room, "O")) === "gone";
    if (bothJoined && !guestGone) {
      if (!room.players.O) {
        const names =
          parseBoard(await getBoard(roomKeys.names(room.code))) || [];
        if (!names[1]) return; // Player 2 is still writing their name
        room.players.O = newPlayer(names[1]);
        setNotice(room, `${names[1]} joined the game.`, "success");
      }
      await readPlayerState(room, "O");
    } else if (room.players.O) {
      setNotice(
        room,
        `${room.players.O.name} left the lobby. Waiting for another player…`,
        "error",
      );
      room.players.O = null;
      room.awaySince.O = 0;
      await resetGame(roomKeys.names(room.code));
      await resetGame(roomKeys.player(room.code, "O"));
      await resetGame(roomKeys.away(room.code, "O"));
      await raiseFlag(roomKeys.names(room.code));
      await writeName(room.code, room.players.X.name, 0);
      await resetGame(room.code);
      await createGame(room.code);
    }
    await resolveSamePick(room);
    return;
  }

  if (room.role === "spectator") {
    if ((await awayState(room, "X")) === "gone")
      return endRoomBecauseAway(room, room.players.X.name);
    const names = parseBoard(await getBoard(roomKeys.names(room.code)));
    if (!names) {
      room.missingChecks = (room.missingChecks || 0) + 1;
      if (room.missingChecks >= 2) return closeRoom(room, room.players.X.name);
      return;
    }
    room.missingChecks = 0;
    if (bothJoined && names[1]) {
      if (!room.players.O) room.players.O = newPlayer(names[1]);
      await readPlayerState(room, "O");
    } else {
      room.players.O = null;
    }
    await readPlayerState(room, "X");
    if (await checkGame(roomKeys.start(room.code))) room.status = "playing";
    return;
  }

  if ((await awayState(room, "X")) === "gone")
    return endRoomBecauseAway(room, room.players.X.name);
  if (!bothJoined) return closeRoom(room, room.players.X.name);
  await readPlayerState(room, "X");
  await resolveSamePick(room);
  if (await checkGame(roomKeys.start(room.code))) room.status = "playing";
}

async function resolveSamePick(room) {
  if (room.role === "spectator") return;
  const me = room.players[room.role];
  const opponent = room.players[otherRole(room.role)];
  if (!me || !opponent || !me.character || me.character !== opponent.character)
    return;

  const iGiveWay = !me.ready && (opponent.ready || room.role === "O");
  if (!iGiveWay) return;
  const name = getCharacter(me.character).name;
  await writePlayerState(room.code, room.role, "", false);
  me.character = "";
  me.ready = false;
  setNotice(
    room,
    `${opponent.name} picked ${name} first. Choose another character.`,
    "error",
  );
}

async function syncGame(room) {
  if (await checkPlayersAway(room)) return;
  const boardKey = roomKeys.board(room.code, room.boardNo);

  if (!room.synced) {
    if (await checkGame(boardKey)) room.synced = true;
    else if (!(await checkGame(roomKeys.names(room.code))))
      closeRoom(room, getOpponentName(room)); // they quit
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

  for (const role of ["X", "O"]) {
    if (
      !room.rematch[role] &&
      (await checkGame(roomKeys.again(room.code, room.boardNo, role)))
    ) {
      room.rematch[role] = true;
      if (role !== room.role)
        setNotice(room, `${getRoleName(room, role)} wants a rematch!`);
    }
  }
  if (room.rematch.X && room.rematch.O) {
    await goToNextBoard(room, true);
    setNotice(
      room,
      `Round ${room.round}! ${getRoleName(room, room.starter)} goes first.`,
    );
  }
}
