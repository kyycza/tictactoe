// confirm-modal.js — "Are you sure?" pop-ups (quit, leave, restart) and
// one-button pop-ups (game ended, room closed). Leave out cancelText for one button.
// options: { id, title, message, confirmText, cancelText, danger (red button),
//   onConfirm, mascot, mascotPosition, mascotBehind }

import { ASSETS } from "../utils/characters.js";
import { closeAllPopups, setupButton } from "../utils/helpers.js";
import { clearCurrentSeat } from "../utils/storage.js";
import { Modal } from "./modal.js";
import { goTo } from "../main.js";

export class ConfirmModal {
  constructor(options) {
    this.options = options;
    // id, title and the mascot options go straight to the Modal
    this.modal = new Modal({ ...options, dismissible: Boolean(options.cancelText) });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.message = document.createElement("p");
    this.cancelButton = document.createElement("button");
    this.confirmButton = document.createElement("button");
  }

  setAttributes() {
    this.message.classList.add("modal-message");
    this.message.textContent = this.options.message;

    const confirmStyle = this.options.danger ? "btn-danger" : "btn-primary";
    setupButton(this.confirmButton, this.options.confirmText, [confirmStyle], () => {
      this.modal.close();
      this.options.onConfirm();
    });
    setupButton(this.cancelButton, this.options.cancelText || "", ["btn-secondary"], () => this.modal.close());
  }

  appendElements() {
    this.modal.body.append(this.message);
    if (this.options.cancelText) this.modal.setActions(this.cancelButton, this.confirmButton);
    else this.modal.setActions(this.confirmButton);
  }

  open() {
    this.modal.open();
  }
}

// The pop-up when a room is over because the other player left (Game ended,
// Room closed). Sadness peeks from behind the card; the only button goes home.
export function showRoomEnded(id, title, message) {
  clearCurrentSeat();
  closeAllPopups();
  new ConfirmModal({
    id,
    title,
    message,
    confirmText: "BACK TO HOME",
    mascot: ASSETS.mascots.lose,
    mascotPosition: "right",
    mascotBehind: true,
    onConfirm: () => goTo("home"),
  }).open();
}
