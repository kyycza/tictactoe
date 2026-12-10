import { createCharacterImage } from "../utils/characters.js";
import { setupButton } from "../utils/helpers.js";
import { getRoleName } from "../services/game-controller.js";
import { Modal } from "./modal.js";

export class SpectatorResultModal {
  constructor(room, onLeave) {
    this.onLeave = onLeave;
    const isDraw = room.winner === "draw";
    this.modal = new Modal({
      id: "spectatorResult-modal",
      title: isDraw
        ? "IT'S A DRAW."
        : `${getRoleName(room, room.winner).toUpperCase()} WINS!`,
      showClose: false,
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements(room, isDraw);
  }

  initializeElements() {
    this.pictures = document.createElement("div");
    this.message = document.createElement("p");
    this.score = document.createElement("p");
    this.leaveButton = document.createElement("button");
    this.closeButton = document.createElement("button");
  }

  setAttributes() {
    this.modal.card.classList.add("result-card");
    this.pictures.classList.add("result-pictures");
    this.message.classList.add("modal-message", "result-message");
    this.score.classList.add("result-status");
    setupButton(this.leaveButton, "LEAVE", ["btn-secondary"], () =>
      this.onLeave(),
    );
    setupButton(this.closeButton, "KEEP WATCHING", ["btn-primary"], () =>
      this.modal.close(),
    );
  }

  appendElements(room, isDraw) {
    for (const role of ["X", "O"]) {
      const picture = createCharacterImage(room.players[role].character);
      if (!isDraw && room.winner !== role) picture.classList.add("is-loser");
      this.pictures.append(picture);
    }
    this.message.textContent = `Round ${room.round}`;
    this.score.textContent = `${getRoleName(room, "X")} ${room.scores.X} – ${room.scores.O} ${getRoleName(room, "O")} · Draws: ${room.scores.draw}`;
    this.modal.body.append(this.pictures, this.message, this.score);
    this.modal.setActions(this.leaveButton, this.closeButton);
  }

  isOpen() {
    return this.modal.isOpen();
  }

  open() {
    this.modal.open(true);
  }

  close() {
    this.modal.close();
  }
}
