// join-room-modal.js — Join a Room pop-up: name + 5-box room code,
// JOIN ROOM (play as Player 2) or SPECTATE (watch the game)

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
    this.spectateButton = document.createElement("button");
  }

  setAttributes() {
    this.message.classList.add("form-message");
    setupButton(this.joinButton, "JOIN ROOM", ["btn-primary"], () => this.handleJoin(false));
    setupButton(this.spectateButton, "SPECTATE", ["btn-secondary"], () => this.handleJoin(true));
    this.codeBoxes.boxes[ROOM_CODE_LENGTH - 1].addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.handleJoin(false);
    });
  }

  appendElements() {
    this.modal.body.append(this.nameField.container, this.codeField.container, this.message);
    this.modal.setActions(this.joinButton, this.spectateButton);
  }

  async handleJoin(asSpectator) {
    const nameValid = validateInput(this.nameField.input, checkPlayerName);
    const codeValid = validateInput(this.codeBoxes.input, checkRoomCode);
    if (!nameValid) return this.nameField.input.focus();
    if (!codeValid) return this.codeBoxes.input.focus();

    const name = this.nameField.input.value.trim();
    this.joinButton.disabled = true;
    this.spectateButton.disabled = true;
    setStatusText(this.message, asSpectator ? "Finding the game…" : "Joining the room…");

    try {
      const room = await joinRoom(this.codeBoxes.getValue(), name, asSpectator);
      this.modal.close();
      if (asSpectator) showToast("You're watching this game.", "success");
      goTo(room.status === "waiting" ? "lobby" : "game");
    } catch (error) {
      setStatusText(this.message, "");
      if (error.field === "name") setFieldError(this.nameField.input, error.message);
      else if (error.field === "code") setFieldError(this.codeBoxes.input, error.message);
      else showToast(error.message, "error");
    }
    this.joinButton.disabled = false;
    this.spectateButton.disabled = false;
  }

  open() {
    this.modal.open();
  }
}
