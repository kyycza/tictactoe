// modal.js — the pop-up card used by every pop-up in the game.
// options: {
//   id, title, mascot (image path), mascotPosition ("top-right", "right",
//   "left", "bottom-left"), dismissible (Esc / outside click / × closes it),
//   onBack (shows a ← arrow before the title), onClose,
//   showClose (false hides the ×), mascotBehind (true puts the mascot behind the card)
// }

import { createImage, setupIconOnlyButton } from "../utils/helpers.js";

export class Modal {
  constructor(options) {
    this.options = options;
    this.dismissible = options.dismissible !== false;
    this.handleKey = (event) => {
      if (event.key === "Escape" && this.dismissible) this.close();
    };
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.overlay = document.createElement("div");
    this.wrapper = document.createElement("div");
    this.card = document.createElement("div");
    this.head = document.createElement("div");
    this.backButton = document.createElement("button");
    this.title = document.createElement("h2");
    this.closeButton = document.createElement("button");
    this.body = document.createElement("div");
    this.actions = document.createElement("div");
    this.mascot = this.options.mascot ? createImage(this.options.mascot, "", "modal-mascot") : null;
  }

  setAttributes() {
    this.overlay.classList.add("overlay");
    if (this.options.id) this.overlay.id = this.options.id;
    this.overlay.addEventListener("click", (event) => {
      if (event.target === this.overlay && this.dismissible) this.close();
    });

    this.wrapper.classList.add("modal-wrapper");
    if (this.mascot) {
      this.mascot.classList.add(`mascot-${this.options.mascotPosition || "top-right"}`);
      this.mascot.classList.toggle("mascot-behind", Boolean(this.options.mascotBehind));
    }

    this.card.classList.add("modal-card");
    this.card.setAttribute("role", "dialog");
    this.card.setAttribute("aria-modal", "true");
    this.card.tabIndex = -1;

    this.head.classList.add("modal-head");
    this.title.classList.add("modal-title");
    this.title.textContent = this.options.title;

    setupIconOnlyButton(this.backButton, "arrowLeft", "Back", () => this.options.onBack());
    setupIconOnlyButton(this.closeButton, "close", "Close", () => this.close());

    this.body.classList.add("modal-body");
    this.actions.classList.add("modal-actions");
  }

  appendElements() {
    this.appendHead();
    this.card.append(this.head, this.body, this.actions);
    this.wrapper.append(this.card);
    if (this.mascot) this.wrapper.append(this.mascot);
    this.overlay.append(this.wrapper);
  }

  // Used by pop-ups with two steps (Create Room)
  setHead(title, onBack, dismissible) {
    this.options.title = title;
    this.options.onBack = onBack;
    this.dismissible = dismissible;
    this.title.textContent = title;
    this.appendHead();
  }

  appendHead() {
    this.head.replaceChildren();
    if (this.options.onBack) this.head.append(this.backButton);
    this.head.append(this.title);
    if (this.dismissible && !this.options.onBack && this.options.showClose !== false) this.head.append(this.closeButton);
  }

  setActions(...buttons) {
    this.actions.replaceChildren(...buttons);
  }

  isOpen() {
    return this.overlay.isConnected;
  }

  // behind: true puts it under a pop-up that is already open
  open(behind = false) {
    const openPopup = document.querySelector(".overlay");
    if (behind && openPopup) openPopup.before(this.overlay);
    else document.body.append(this.overlay);
    document.addEventListener("keydown", this.handleKey);
    // Focus the first empty field; otherwise the card itself, so no button
    // (like QUIT) looks pre-selected
    const firstInput = this.body.querySelector("input:not([readonly])");
    if (firstInput) firstInput.focus();
    else this.card.focus({ preventScroll: true });
  }

  close() {
    this.overlay.remove();
    document.removeEventListener("keydown", this.handleKey);
    if (this.options.onClose) this.options.onClose();
  }
}
