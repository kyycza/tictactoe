// create-room-modal.js — Create Room pop-up with two steps:
// 1. Your name → CREATE ROOM (the room is made on the server)
// 2. Shows the 5-character room code → Copy room code / ENTER LOBBY

import { ASSETS } from "../utils/characters.js";
import { copyRoomCode, setStatusText, setupButton, setupIconButton } from "../utils/helpers.js";
import { icon } from "../utils/icons.js";
import { createRoom, leaveRoom } from "../utils/room-store.js";
import { clearCurrentSeat } from "../utils/storage.js";
import { checkPlayerName, validateInput } from "../utils/validation.js";
import { CodeBoxes } from "./code-boxes.js";
import { FormField } from "./form-field.js";
import { Modal } from "./modal.js";
import { showToast } from "./toast.js";
import { goTo } from "../main.js";

export class CreateRoomModal {
  constructor() {
    this.room = null;
    this.modal = new Modal({
      id: "createRoom-modal",
      title: "CREATE ROOM",
      mascot: ASSETS.mascots.create,
      mascotPosition: "top-right",
      mascotBehind: true,
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    // Step 1
    this.nameField = new FormField({ label: "Your name", id: "playerName-createRoom", placeholder: "Enter your name", maxLength: 12 });
    this.createButton = document.createElement("button");
    this.message = document.createElement("p");
    // Step 2
    this.codeLabel = document.createElement("p");
    this.codeBoxes = new CodeBoxes("roomCode-createRoom", false);
    this.copyRow = document.createElement("div");
    this.copyButton = document.createElement("button");
    this.enterButton = document.createElement("button");
  }

  setAttributes() {
    this.nameField.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.handleCreate();
    });
    setupButton(this.createButton, "CREATE ROOM", ["btn-primary", "btn-block"], () => this.handleCreate());
    this.message.classList.add("form-message");

    this.codeLabel.classList.add("field-label");
    this.codeLabel.textContent = "Room code";
    this.copyRow.classList.add("copy-row");
    setupIconButton(this.copyButton, "copy", "Copy room code", ["btn-chip"], () => copyRoomCode(this.room.code));
    setupButton(this.enterButton, "ENTER LOBBY", ["btn-primary", "btn-block"], () => this.handleEnterLobby());
    this.enterButton.append(icon("arrowRight"));
  }

  appendElements() {
    this.copyRow.append(this.copyButton);
    this.showStepOne();
  }

  showStepOne() {
    this.modal.setHead("CREATE ROOM", null, true);
    this.modal.body.replaceChildren(this.nameField.container, this.message);
    this.modal.setActions(this.createButton);
  }

  showStepTwo() {
    this.codeBoxes.setValue(this.room.code);
    // Step 2 closes only with ← (cancels the room) or ENTER LOBBY
    this.modal.setHead("CREATE ROOM", () => this.handleCancel(), false);
    this.modal.body.replaceChildren(this.codeLabel, this.codeBoxes.container, this.copyRow);
    this.modal.setActions(this.enterButton);
    this.modal.card.focus({ preventScroll: true });
  }

  async handleCreate() {
    if (!validateInput(this.nameField.input, checkPlayerName)) return this.nameField.input.focus();
    const name = this.nameField.input.value.trim();

    this.createButton.disabled = true;
    setStatusText(this.message, "Creating your room…");
    try {
      this.room = await createRoom(name);
      setStatusText(this.message, "");
      this.showStepTwo();
    } catch (error) {
      setStatusText(this.message, "");
      showToast(error.message, "error");
    }
    this.createButton.disabled = false;
  }

  handleCancel() {
    leaveRoom();
    clearCurrentSeat();
    showToast(`Room ${this.room.code} was cancelled.`, "error");
    this.room = null;
    this.showStepOne();
  }

  handleEnterLobby() {
    this.modal.close();
    goTo("lobby");
  }

  open() {
    this.modal.open();
  }
}
