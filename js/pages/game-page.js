// game-page.js — the game room: round, turn pill, the two players,
// the board, Restart round, Quit and the scoreboard

import { applyPlayerColors } from "../utils/characters.js";
import { isBoardEmpty } from "../utils/game-logic.js";
import { setStatusText, setupIconButton, setupRoomChip, tryAction } from "../utils/helpers.js";
import { icon } from "../utils/icons.js";
import { exitToHome, getRoleName, getRoom, leaveRoom, makeMove, requestRematch, restartRound, showNewNotice, watchRoom } from "../utils/room-store.js";
import { ConfirmModal, finalScoreDetails, showRoomEnded } from "../components/confirm-modal.js";
import { GameBoard } from "../components/game-board.js";
import { GamePlayerCard } from "../components/game-player-card.js";
import { ResultModal } from "../components/result-modal.js";
import { Scoreboard } from "../components/scoreboard.js";
import { SpectatorResultModal } from "../components/spectator-result-modal.js";
import { showToast } from "../components/toast.js";
import { goTo } from "../main.js";

export class GamePage {
  constructor() {
    this.room = getRoom();
    this.role = this.room.role;
    this.isSpectator = this.role === "spectator";
    this.lastNoticeAt = this.room.notice ? this.room.notice.at : 0;
    this.resultModal = null;
    this.announcedBoard = 0;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("main");
    this.topBar = document.createElement("div");
    this.quitButton = document.createElement("button");
    this.roundPill = document.createElement("h1");
    this.roomChip = document.createElement("button");
    this.turnPill = document.createElement("p");
    this.middle = document.createElement("div");
    this.cardX = new GamePlayerCard("X");
    this.cardO = new GamePlayerCard("O");
    this.boardFrame = document.createElement("div");
    this.board = new GameBoard((index) => this.handleSquareClick(index));
    this.restartButton = document.createElement("button");
    this.watchingChip = document.createElement("span");
    this.scoreboard = new Scoreboard();
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "game-container";
    this.container.classList.add("screen");
    this.topBar.id = "topbar-game";
    this.topBar.classList.add("top-bar");

    setupIconButton(this.quitButton, "quit", this.isSpectator ? "STOP WATCHING" : "QUIT", ["btn-glass"], () => this.confirmQuit());
    this.quitButton.id = "quit-game";
    this.roundPill.id = "round-game";
    this.roundPill.classList.add("title-pill");
    setupRoomChip(this.roomChip, "room-game", this.room.code);

    this.turnPill.id = "turn-game";
    this.turnPill.classList.add("turn-pill");
    this.turnPill.setAttribute("aria-live", "polite");

    this.middle.id = "middle-game";
    this.middle.classList.add("game-middle");
    this.boardFrame.classList.add("grid-frame");

    setupIconButton(this.restartButton, "restart", "Restart round", ["btn-outline"], () => this.confirmRestart());
    this.restartButton.id = "restart-game";
    this.watchingChip.id = "watching-game";
    this.watchingChip.classList.add("btn-outline", "watching-chip");
    this.watchingChip.append(icon("eye"), "You're watching");
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.topBar.append(this.quitButton, this.roundPill, this.roomChip);
    this.boardFrame.append(this.board.container);
    this.middle.append(this.cardX.container, this.boardFrame, this.cardO.container);
    this.container.append(this.topBar, this.turnPill, this.middle, this.isSpectator ? this.watchingChip : this.restartButton, this.scoreboard.container);
  }

  // Render the component to a target element
  render(target) {
    const parent = document.getElementById(target);
    if (!parent) return console.error("Target element not found");
    parent.append(this.container);
    this.stopWatching = watchRoom((room) => this.update(room));
    this.update(this.room);
  }

  destroy() {
    if (this.stopWatching) this.stopWatching();
    this.stopWatching = null;
  }

  // Runs every time the room changes (this window or the other player)
  update(room) {
    if (!room || room.status === "closed") return this.showGameEnded(room);
    if (room.status === "waiting") return goTo("lobby");
    this.room = room;
    applyPlayerColors(room);

    const myTurn = !this.isSpectator && room.status === "playing" && room.synced && room.turn === this.role;
    this.roundPill.textContent = `ROUND ${room.round}`;
    this.cardX.update(room);
    this.cardO.update(room);
    this.board.update(room, myTurn);
    this.scoreboard.update(room);
    this.updateTurnPill(room, myTurn);
    this.restartButton.classList.toggle("is-grey", room.status !== "playing" || !room.synced || isBoardEmpty(room.board));

    showNewNotice(this, room);
    this.updateResult(room);
  }

  updateTurnPill(room, myTurn) {
    let text;
    let role = room.turn;
    if (room.status === "finished") {
      text = room.winner === "draw" ? "It's a draw!" : `${getRoleName(room, room.winner)} wins this round!`;
      role = "";
    } else if (!room.synced) {
      text = "Getting the next round ready…";
      role = "";
    } else if (myTurn) {
      text = "Your turn!";
    } else if (this.isSpectator) {
      text = `${getRoleName(room, room.turn)}'s turn`;
    } else {
      text = `Waiting for ${getRoleName(room, room.turn)}…`;
    }
    setStatusText(this.turnPill, text);
    this.turnPill.dataset.role = role;
  }

  // Players get the result pop-up (Play again / Quit); spectators get a winner pop-up
  updateResult(room) {
    if (this.isSpectator) return this.updateSpectatorResult(room);
    if (room.status === "finished") {
      if (!this.resultModal) {
        this.resultModal = new ResultModal(room, () => this.handlePlayAgain(), () => this.confirmQuit());
        setTimeout(() => this.resultModal && this.resultModal.open(), 900); // show the winning line first
      } else {
        this.resultModal.update(room);
      }
    } else if (this.resultModal) {
      if (this.resultModal.isOpen()) this.resultModal.close();
      this.resultModal = null;
    }
  }

  // Shown once per finished round; closes by itself when the next round starts
  updateSpectatorResult(room) {
    if (room.status === "finished") {
      if (this.announcedBoard === room.boardNo) return;
      this.announcedBoard = room.boardNo;
      this.resultModal = new SpectatorResultModal(room, () => this.confirmQuit());
      const modal = this.resultModal;
      setTimeout(() => this.resultModal === modal && modal.open(), 900); // show the winning line first
    } else if (this.resultModal) {
      if (this.resultModal.isOpen()) this.resultModal.close();
      this.resultModal = null;
    }
  }

  // A wrong click shows why in a toast and shakes the square
  handleSquareClick(index) {
    tryAction(() => makeMove(index), () => this.board.shake(index));
  }

  handlePlayAgain() {
    tryAction(requestRematch);
  }

  confirmRestart() {
    if (this.restartButton.classList.contains("is-grey")) {
      return showToast(isBoardEmpty(this.room.board) ? "The board is already empty." : "You can only restart while a round is being played.", "error");
    }
    new ConfirmModal({
      id: "restart-modal",
      title: "RESTART THIS ROUND?",
      message: "The board will be cleared for both players and the round starts over. Scores stay the same.",
      confirmText: "RESTART",
      cancelText: "CANCEL",
      onConfirm: () => tryAction(async () => {
        await restartRound();
        showToast("Round restarted.", "success");
      }),
    }).open();
  }

  // The browser's Back button: same as pressing QUIT (once, even if pressed twice)
  confirmExit() {
    if (!document.getElementById("quit-modal")) this.confirmQuit();
  }

  confirmQuit() {
    new ConfirmModal({
      id: "quit-modal",
      title: this.isSpectator ? "STOP WATCHING?" : "QUIT THE GAME?",
      message: this.isSpectator
        ? "You'll leave this room. The players can keep playing."
        : "This ends the game for both players. You'll see the final score before you go home.",
      confirmText: this.isSpectator ? "LEAVE" : "QUIT GAME",
      cancelText: "STAY",
      danger: true,
      onConfirm: () => (this.isSpectator ? exitToHome(this) : this.leaveWithFinalScore()),
    }).open();
  }

  // A player quit on purpose: end the game on the server, but show the final score first
  leaveWithFinalScore() {
    const room = this.room;
    this.destroy(); // stop watching first, so this page doesn't show "Game ended" for its own quitting
    leaveRoom();
    showRoomEnded("gameLeft-modal", "GAME ENDED", "You left the game, so the game has ended.", finalScoreDetails(room));
  }

  // The other player quit or closed their window
  showGameEnded(room) {
    this.destroy();
    const who = room && room.leftBy ? room.leftBy : "A player";
    showRoomEnded("gameEnded-modal", "GAME ENDED", `${who} left the game, so the game has ended.`, finalScoreDetails(this.room));
  }
}
