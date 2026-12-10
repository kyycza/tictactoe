import { closeAllPopups, setupButton } from "../utils/helpers.js";
import { getRoleName } from "../services/game-controller.js";
import { clearCurrentSeat } from "../services/storage.js";
import { Modal } from "./modal.js";
import { goTo } from "../main.js";

export class ConfirmModal {
  constructor(options) {
    this.options = options;
    const hasButtons = Boolean(options.confirmText || options.cancelText);
    this.modal = new Modal({
      ...options,
      dismissible: !hasButtons || Boolean(options.cancelText),
      showClose: !hasButtons,
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.message = document.createElement("p");
    this.details = document.createElement("div");
    this.detailLines = (this.options.details || []).map(() =>
      document.createElement("p"),
    );
    this.cancelButton = document.createElement("button");
    this.confirmButton = document.createElement("button");
  }

  setAttributes() {
    this.message.classList.add("modal-message");
    this.message.textContent = this.options.message;
    this.details.classList.add("modal-details");
    this.detailLines.forEach(
      (line, index) => (line.textContent = this.options.details[index]),
    );

    const confirmStyle = this.options.danger ? "btn-danger" : "btn-primary";
    setupButton(
      this.confirmButton,
      this.options.confirmText || "",
      [confirmStyle],
      () => {
        this.modal.close();
        this.options.onConfirm();
      },
    );
    setupButton(
      this.cancelButton,
      this.options.cancelText || "",
      ["btn-secondary"],
      () => this.modal.close(),
    );
  }

  appendElements() {
    this.details.append(...this.detailLines);
    this.modal.body.append(this.message);
    if (this.detailLines.length) this.modal.body.append(this.details);
    if (this.options.cancelText)
      this.modal.setActions(this.cancelButton, this.confirmButton);
    else if (this.options.confirmText)
      this.modal.setActions(this.confirmButton);
    else this.modal.actions.remove(); // no buttons: the × in the corner closes it
  }

  open() {
    this.modal.open();
  }
}

export function showRoomEnded(id, title, message, details) {
  clearCurrentSeat();
  closeAllPopups();
  const popup = new ConfirmModal({
    id,
    title,
    message,
    details,
  });
  popup.modal.card.classList.add("ended-card");

  if (window.location.hash === "#home") {
    goTo("home");
    popup.open();
  } else {
    window.addEventListener("hashchange", () => popup.open(), { once: true });
    goTo("home");
  }
}

export function finalScoreDetails(room) {
  const { scores } = room;
  return [
    "FINAL SCORE",
    `${getRoleName(room, "X")} ${scores.X} – ${scores.O} ${getRoleName(room, "O")}`,
    `Draws: ${scores.draw}`,
  ];
}
