// spectate-modal.js — Spectate pop-up: only the 5-box room code → WATCH GAME.
// Works in the lobby (before the game starts) and during the game. No name needed.

import { ASSETS } from "../utils/characters.js";
import { ROOM_CODE_LENGTH, setFieldError, setStatusText, setupButton } from "../utils/helpers.js";
import { joinRoom } from "../utils/room-store.js";
import { checkRoomCode, validateInput } from "../utils/validation.js";
import { CodeBoxes } from "./code-boxes.js";
import { FormField } from "./form-field.js";
import { Modal } from "./modal.js";
import { showToast } from "./toast.js";
import { goTo } from "../main.js";

export class SpectateModal {
  constructor() {
    this.modal = new Modal({
      id: "spectate-modal",
      title: "SPECTATE",
      mascot: ASSETS.mascots.join,
      mascotPosition: "right",
      mascotBehind: true,
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.hint = document.createElement("p");
    this.codeBoxes = new CodeBoxes("roomCode-spectate", true);
    this.codeField = new FormField({ label: "Room code", id: "roomCode-spectate-first", control: this.codeBoxes.container });
    this.message = document.createElement("p");
    this.watchButton = document.createElement("button");
  }

  setAttributes() {
    this.hint.classList.add("form-message");
    this.hint.textContent = "Enter the room code to watch the game. You don't need a name.";
    this.message.classList.add("form-message");
    setupButton(this.watchButton, "WATCH GAME", ["btn-primary"], () => this.handleWatch());
    this.codeBoxes.boxes[ROOM_CODE_LENGTH - 1].addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.handleWatch();
    });
  }

  appendElements() {
    this.modal.body.append(this.hint, this.codeField.container, this.message);
    this.modal.setActions(this.watchButton);
  }

  async handleWatch() {
    if (this.watchButton.disabled) return;
    if (!validateInput(this.codeBoxes.input, checkRoomCode)) return this.codeBoxes.input.focus();

    this.watchButton.disabled = true;
    setStatusText(this.message, "Finding the game…");
    try {
      const room = await joinRoom(this.codeBoxes.getValue(), "", true);
      this.modal.close();
      showToast("You're watching this game.", "success");
      goTo(room.status === "waiting" ? "lobby" : "game");
    } catch (error) {
      setStatusText(this.message, "");
      if (error.field === "code") setFieldError(this.codeBoxes.input, error.message);
      else showToast(error.message, "error");
    }
    this.watchButton.disabled = false;
  }

  open() {
    this.modal.open();
    this.codeBoxes.input.focus();
  }
}
