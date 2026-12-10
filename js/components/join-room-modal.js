// join-room-modal.js — Join a Room pop-up: your name + the 5-box room code → JOIN ROOM.
// You join as Player 2. If the room filled up before you, you watch it instead
// (a toast tells you). To only watch, use the Spectate pop-up.

import { ASSETS } from "../utils/characters.js";
import { ROOM_CODE_LENGTH, setFieldError, setStatusText, setupButton } from "../utils/helpers.js";
import { joinRoom } from "../utils/room-store.js";
import { checkPlayerName, checkRoomCode, validateInput } from "../utils/validation.js";
import { CodeBoxes } from "./code-boxes.js";
import { FormField } from "./form-field.js";
import { Modal } from "./modal.js";
import { showToast } from "./toast.js";
import { goTo } from "../main.js";

export class JoinRoomModal {
  constructor() {
    this.modal = new Modal({
      id: "joinRoom-modal",
      title: "JOIN A ROOM",
      mascot: ASSETS.mascots.join,
      mascotPosition: "right",
      mascotBehind: true,
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.nameField = new FormField({ label: "Your name", id: "playerName-joinRoom", placeholder: "Enter your name", maxLength: 12 });
    this.codeBoxes = new CodeBoxes("roomCode-joinRoom", true);
    this.codeField = new FormField({ label: "Room code", id: "roomCode-joinRoom-first", control: this.codeBoxes.container });
    this.message = document.createElement("p");
    this.joinButton = document.createElement("button");
  }

  setAttributes() {
    this.message.classList.add("form-message");
    setupButton(this.joinButton, "JOIN ROOM", ["btn-primary"], () => this.handleJoin());
    this.nameField.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.codeBoxes.input.focus(); // name done: go to the code
    });
    this.codeBoxes.boxes[ROOM_CODE_LENGTH - 1].addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.handleJoin();
    });
  }

  appendElements() {
    this.modal.body.append(this.nameField.container, this.codeField.container, this.message);
    this.modal.setActions(this.joinButton);
  }

  async handleJoin() {
    if (this.joinButton.disabled) return;
    const nameValid = validateInput(this.nameField.input, checkPlayerName);
    const codeValid = validateInput(this.codeBoxes.input, checkRoomCode);
    if (!nameValid) return this.nameField.input.focus();
    if (!codeValid) return this.codeBoxes.input.focus();

    this.joinButton.disabled = true;
    setStatusText(this.message, "Joining the room…");
    try {
      const room = await joinRoom(this.codeBoxes.getValue(), this.nameField.input.value.trim(), false);
      this.modal.close();
      if (room.role === "spectator") showToast("This room is full, so you're watching the game.", "success");
      goTo(room.status === "waiting" ? "lobby" : "game");
    } catch (error) {
      setStatusText(this.message, "");
      if (error.field === "name") setFieldError(this.nameField.input, error.message);
      else if (error.field === "code") setFieldError(this.codeBoxes.input, error.message);
      else showToast(error.message, "error");
    }
    this.joinButton.disabled = false;
  }

  open() {
    this.modal.open();
    this.nameField.input.focus();
  }
}
