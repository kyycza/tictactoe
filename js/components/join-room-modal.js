// join-room-modal.js — Join a Room pop-up: ONE button, two steps.
//   1. Enter the room code, press JOIN ROOM
//      → no room:   "No room found" under the code
//      → free seat: the name field appears ("Room found! Enter your name…")
//      → room full: you watch the game as a spectator (no name needed)
//   2. Enter your name, press JOIN ROOM again → you join as Player 2
// Changing the code after step 1 hides the name field again.

import { ASSETS } from "../utils/characters.js";
import { ROOM_CODE_LENGTH, setFieldError, setStatusText, setupButton } from "../utils/helpers.js";
import { joinRoom, lookupRoom } from "../utils/room-store.js";
import { checkPlayerName, checkRoomCode, validateInput } from "../utils/validation.js";
import { CodeBoxes } from "./code-boxes.js";
import { FormField } from "./form-field.js";
import { Modal } from "./modal.js";
import { showToast } from "./toast.js";
import { goTo } from "../main.js";

const FULL_ROOM_TOAST = "This room is full, so you're watching the game.";

export class JoinRoomModal {
  constructor() {
    this.modal = new Modal({
      id: "joinRoom-modal",
      title: "JOIN A ROOM",
      mascot: ASSETS.mascots.join,
      mascotPosition: "right",
      mascotBehind: true,
    });
    this.foundCode = ""; // the code that was found with a free seat ("" = not looked up yet)
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.codeBoxes = new CodeBoxes("roomCode-joinRoom", true);
    this.codeField = new FormField({ label: "Room code", id: "roomCode-joinRoom-first", control: this.codeBoxes.container });
    this.nameField = new FormField({ label: "Your name", id: "playerName-joinRoom", placeholder: "Enter your name", maxLength: 12 });
    this.message = document.createElement("p");
    this.joinButton = document.createElement("button");
  }

  setAttributes() {
    this.message.classList.add("form-message");
    this.nameField.container.hidden = true;
    setupButton(this.joinButton, "JOIN ROOM", ["btn-primary"], () => this.handleJoin());

    // Editing the code means it's a different room: hide the name step again
    this.codeBoxes.boxes.forEach((box) => box.addEventListener("input", () => this.hideNameStep()));
    this.codeBoxes.boxes[ROOM_CODE_LENGTH - 1].addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.handleJoin();
    });
    this.nameField.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.handleJoin();
    });
  }

  appendElements() {
    this.modal.body.append(this.codeField.container, this.nameField.container, this.message);
    this.modal.setActions(this.joinButton);
  }

  showNameStep(code) {
    this.foundCode = code;
    this.nameField.container.hidden = false;
    setStatusText(this.message, "Room found! Enter your name to join the game.");
    this.nameField.input.focus();
  }

  hideNameStep() {
    if (!this.foundCode) return;
    this.foundCode = "";
    this.nameField.container.hidden = true;
    setFieldError(this.nameField.input, "");
    setStatusText(this.message, "");
  }

  setBusy(isBusy, text) {
    this.joinButton.disabled = isBusy;
    setStatusText(this.message, text);
  }

  async handleJoin() {
    if (this.joinButton.disabled) return;
    if (!validateInput(this.codeBoxes.input, checkRoomCode)) return this.codeBoxes.input.focus();
    const code = this.codeBoxes.getValue();

    if (this.foundCode === code) return this.joinAsPlayer(code);
    return this.findRoom(code);
  }

  // Step 1: look the room up
  async findRoom(code) {
    this.setBusy(true, "Finding the room…");
    try {
      const { exists, full } = await lookupRoom(code);
      this.setBusy(false, "");
      if (!exists) return setFieldError(this.codeBoxes.input, "No room found. Check the code and try again.");
      if (full) return this.enter(code, "", true);
      this.showNameStep(code);
    } catch (error) {
      this.setBusy(false, "");
      showToast(error.message, "error");
    }
  }

  // Step 2: join with a name
  async joinAsPlayer(code) {
    if (!validateInput(this.nameField.input, checkPlayerName)) return this.nameField.input.focus();
    await this.enter(code, this.nameField.input.value.trim(), false);
  }

  async enter(code, name, asSpectator) {
    this.setBusy(true, asSpectator ? "Finding the game…" : "Joining the room…");
    try {
      const room = await joinRoom(code, name, asSpectator);
      this.modal.close();
      if (room.role === "spectator") showToast(FULL_ROOM_TOAST, "success");
      goTo(room.status === "waiting" ? "lobby" : "game");
    } catch (error) {
      this.setBusy(false, "");
      if (error.field === "name") setFieldError(this.nameField.input, error.message);
      else if (error.field === "code") setFieldError(this.codeBoxes.input, error.message);
      else showToast(error.message, "error");
      return;
    }
    this.joinButton.disabled = false;
  }

  open() {
    this.modal.open();
  }
}
