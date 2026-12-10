// confirm-modal.js — "Are you sure?" pop-ups (quit, leave, restart) and
// one-button pop-ups. Leave out cancelText for one button; leave out confirmText too
// for a pop-up closed only by its × (game ended, room closed).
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
    // the Cancel / Stay button already closes it (unless there are no buttons at all).
    const hasButtons = Boolean(options.confirmText || options.cancelText);
    this.modal = new Modal({ ...options, dismissible: !hasButtons || Boolean(options.cancelText), showClose: !hasButtons });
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
    setupButton(this.confirmButton, this.options.confirmText || "", [confirmStyle], () => {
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
    else if (this.options.confirmText) this.modal.setActions(this.confirmButton);
    else this.modal.actions.remove(); // no buttons: the × in the corner closes it
  }

  open() {
    this.modal.open();
  }
}

// The pop-up when a room is over (Game ended, Room closed). The home page is already
// behind it, so the only control is the × in the corner. Sadness peeks from behind the card.
export function showRoomEnded(id, title, message, details) {
  clearCurrentSeat();
  closeAllPopups();
  const popup = new ConfirmModal({
    id,
    title,
    message,
    details,
    mascot: ASSETS.mascots.lose,
    mascotPosition: "right",
    mascotBehind: true,
  });
  // Go home first (changing the page closes pop-ups), then show the pop-up on top of it
  if (window.location.hash === "#home") {
    goTo("home");
    popup.open();
  } else {
    window.addEventListener("hashchange", () => popup.open(), { once: true });
    goTo("home");
  }
}

// The FINAL SCORE lines for a Game ended pop-up (used when someone leaves a game)
export function finalScoreDetails(room) {
  const { scores } = room;
  return [
    "FINAL SCORE",
    `${getRoleName(room, "X")} ${scores.X} – ${scores.O} ${getRoleName(room, "O")}`,
    `Draws: ${scores.draw}`,
  ];
}
