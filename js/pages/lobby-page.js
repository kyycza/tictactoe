// lobby-page.js — both players pick a character (their mark), press READY,
// then the host presses START GAME

import { otherRole } from "../utils/game-logic.js";
import { setStatusText, setupButton, setupIconButton, setupRoomChip, tryAction } from "../utils/helpers.js";
import { exitToHome, getRoom, pickCharacter, showNewNotice, startGame, toggleReady, watchRoom } from "../utils/room-store.js";
import { CharacterPicker } from "../components/character-picker.js";
import { ConfirmModal, showRoomEnded } from "../components/confirm-modal.js";
import { LobbyPlayerCard } from "../components/lobby-player-card.js";
import { showToast } from "../components/toast.js";
import { goTo } from "../main.js";

export class LobbyPage {
  constructor() {
    this.room = getRoom();
    this.role = this.room.role;
    this.lastNoticeAt = this.room.notice ? this.room.notice.at : 0;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("main");
    this.topBar = document.createElement("div");
    this.backButton = document.createElement("button");
    this.roomChip = document.createElement("button");
    this.title = document.createElement("h1");
    this.middle = document.createElement("div");
    this.cardX = new LobbyPlayerCard("X", () => this.handleReady());
    this.cardO = new LobbyPlayerCard("O", () => this.handleReady());
    this.picker = new CharacterPicker("characters-lobby", (id) => this.handlePick(id));
    this.pickerFrame = document.createElement("div");
    this.hint = document.createElement("p");
    this.startButton = document.createElement("button");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "lobby-container";
    this.container.classList.add("screen");
    this.topBar.id = "topbar-lobby";
    this.topBar.classList.add("top-bar");

    setupIconButton(this.backButton, "back", "BACK", ["btn-glass"], () => this.confirmLeave());
    this.backButton.id = "back-lobby";
    setupRoomChip(this.roomChip, "room-lobby", this.room.code);

    this.title.id = "title-lobby";
    this.title.classList.add("title-pill");
    this.title.textContent = "GAME LOBBY";

    this.middle.id = "middle-lobby";
    this.middle.classList.add("lobby-middle");
    this.pickerFrame.classList.add("grid-frame");
    this.hint.id = "hint-lobby";
    this.hint.classList.add("hint");
    this.hint.setAttribute("aria-live", "polite");

    setupButton(this.startButton, "START GAME", ["btn-primary", "btn-large"], () => this.handleStart());
    this.startButton.id = "start-lobby";
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.topBar.append(this.backButton, this.title, this.roomChip);
    this.pickerFrame.append(this.picker.container);
    this.middle.append(this.cardX.container, this.pickerFrame, this.cardO.container);
    this.container.append(this.topBar, this.middle, this.hint, this.startButton);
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
    if (!room || room.status === "closed") return this.showRoomClosed(room);
    if (room.status !== "waiting") return goTo("game");
    this.room = room;

    this.cardX.update(room);
    this.cardO.update(room);

    // Your pick has a white border, the other player's pick is locked.
    // Spectators didn't pick anything: both players' picks get the white border, none locked.
    if (this.role === "spectator") {
      const picks = ["X", "O"].map((role) => (room.players[role] ? room.players[role].character : ""));
      this.picker.update(picks, [], true);
    } else {
      const me = room.players[this.role];
      const opponent = room.players[otherRole(this.role)];
      this.picker.update(me.character, opponent ? opponent.character : "", me.ready);
    }

    this.updateStartButton(room);
    showNewNotice(this, room);
  }

  // START GAME is grey until both players are ready; only the host can press it
  updateStartButton(room) {
    const host = room.players.X;
    const guest = room.players.O;
    const me = room.players[this.role];
    let hint;
    let canStart = false;

    if (this.role === "spectator") {
      hint = "You're watching this room. The game starts when the host presses Start.";
    } else if (!guest) {
      hint = `Share the room code ${room.code}. Waiting for a player to join…`;
    } else if (!me.ready) {
      hint = "Pick your mark, then press Ready.";
    } else if (this.role === "X" && !guest.ready) {
      hint = `Waiting for ${guest.name} to press Ready…`;
    } else if (this.role === "O" && !host.ready) {
      hint = `Waiting for ${host.name} to press Ready…`;
    } else if (this.role === "X") {
      hint = "Everyone's ready! Press Start game.";
      canStart = true;
    } else {
      hint = `Waiting for ${host.name} to start the game…`;
    }

    setStatusText(this.hint, hint);
    setStatusText(this.startButton, this.role === "X" ? "START GAME" : "WAITING FOR HOST…");
    this.startButton.classList.toggle("is-grey", !canStart);
    this.startButton.setAttribute("aria-disabled", canStart ? "false" : "true");
  }

  handlePick(characterId) {
    tryAction(() => pickCharacter(characterId));
  }

  handleReady() {
    tryAction(async () => {
      const isReady = await toggleReady();
      if (!isReady) showToast("You can pick a different character now.", "success");
    });
  }

  // The button looks grey but still explains why it can't start
  handleStart() {
    tryAction(startGame);
  }

  // The browser's Back button: same as pressing BACK (once, even if pressed twice)
  confirmExit() {
    if (!document.getElementById("leave-modal")) this.confirmLeave();
  }

  confirmLeave() {
    const messages = {
      X: `You're the host. Leaving closes room ${this.room.code} for everyone.`,
      O: `You can join again with code ${this.room.code} while the room is open.`,
      spectator: "You'll stop watching this room.",
    };
    new ConfirmModal({
      id: "leave-modal",
      title: "LEAVE THE LOBBY?",
      message: messages[this.role],
      confirmText: "LEAVE",
      cancelText: "STAY",
      danger: true,
      onConfirm: () => exitToHome(this),
    }).open();
  }

  // The host left while this player was in the lobby
  showRoomClosed(room) {
    this.destroy();
    let message = "This room no longer exists.";
    if (room && room.leftBy) {
      message = this.role === "spectator"
        ? `${room.leftBy} closed the room, so there's no game to watch. You can join another room.`
        : `${room.leftBy} closed the room. You can create a new room or join another one.`;
    }
    showRoomEnded("roomClosed-modal", "ROOM CLOSED", message);
  }
}
