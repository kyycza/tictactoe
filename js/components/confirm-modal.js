// confirm-modal.js — "Are you sure?" pop-ups (quit, leave, restart) and
// one-button pop-ups (game ended, room closed). Leave out cancelText for one button.
// options: { id, title, message, details (extra lines in a box, e.g. the final
//   score), confirmText, cancelText, danger (red button), onConfirm, mascot,
//   mascotPosition, mascotBehind }

import { ASSETS } from "../utils/characters.js";
import { closeAllPopups, setupButton } from "../utils/helpers.js";
import { getRoleName } from "../utils/room-store.js";
import { clearCurrentSeat } from "../utils/storage.js";
import { Modal } from "./modal.js";
import { goTo } from "../main.js";

export class ConfirmModal {
  constructor(options) {
    this.options = options;
    // id, title and the mascot options go straight to the Modal. No ×:
    // the Cancel / Stay button already closes it.
    this.modal = new Modal({ ...options, dismissible: Boolean(options.cancelText), showClose: false });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.message = document.createElement("p");
    this.details = document.createElement("div");
    this.detailLines = (this.options.details || []).map(() => document.createElement("p"));
    this.cancelButton = document.createElement("button");
    this.confirmButton = document.createElement("button");
  }

  setAttributes() {
    this.message.classList.add("modal-message");
    this.message.textContent = this.options.message;
    this.details.classList.add("modal-details");
    this.detailLines.forEach((line, index) => (line.textContent = this.options.details[index]));

    const confirmStyle = this.options.danger ? "btn-danger" : "btn-primary";
    setupButton(this.confirmButton, this.options.confirmText, [confirmStyle], () => {
      this.modal.close();
      this.options.onConfirm();
    });
    setupButton(this.cancelButton, this.options.cancelText || "", ["btn-secondary"], () => this.modal.close());
  }

  appendElements() {
    this.details.append(...this.detailLines);
    this.modal.body.append(this.message);
    if (this.detailLines.length) this.modal.body.append(this.details);
    if (this.options.cancelText) this.modal.setActions(this.cancelButton, this.confirmButton);
    else this.modal.setActions(this.confirmButton);
  }

  open() {
    this.modal.open();
  }
}

// The pop-up when a room is over because the other player left (Game ended,
// Room closed). Sadness peeks from behind the card; the only button goes home.
export function showRoomEnded(id, title, message, details) {
  clearCurrentSeat();
  closeAllPopups();
  new ConfirmModal({
    id,
    title,
    message,
    details,
    confirmText: "BACK TO HOME",
    mascot: ASSETS.mascots.lose,
    mascotPosition: "right",
    mascotBehind: true,
    onConfirm: () => goTo("home"),
  }).open();
}

// The FINAL SCORE lines for a Game ended pop-up (when a player quits or the other player leaves)
export function finalScoreDetails(room) {
  const { scores } = room;
  return [
    "FINAL SCORE",
    `${getRoleName(room, "X")} ${scores.X} – ${scores.O} ${getRoleName(room, "O")}`,
    `Draws: ${scores.draw}`,
  ];
}
