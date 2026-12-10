import { ASSETS, createCharacterImage } from "../utils/characters.js";
import { otherRole } from "../utils/game-logic.js";
import { setStatusText, setupButton } from "../utils/helpers.js";
import { getOpponentName } from "../services/game-controller.js";
import { Modal } from "./modal.js";

const RESULT_TYPES = {
  win: {
    title: "YOU WIN!",
    mascot: ASSETS.mascots.win,
    position: "left",
    behind: false,
  },
  lose: {
    title: "YOU LOSE!",
    mascot: ASSETS.mascots.lose,
    position: "right",
    behind: true,
  },
  loseStreak: {
    title: "YOU LOSE AGAIN!",
    mascot: ASSETS.mascots.loseStreak,
    position: "left",
    behind: false,
  },
  draw: {
    title: "IT'S A DRAW.",
    mascot: ASSETS.mascots.draw,
    position: "left",
    behind: false,
  },
};

const LOSE_STREAK = 3;

export class ResultModal {
  constructor(room, onPlayAgain, onQuit) {
    this.type = this.getType(room);
    this.onPlayAgain = onPlayAgain;
    this.onQuit = onQuit;
    const settings = RESULT_TYPES[this.type];
    this.modal = new Modal({
      id: "result-modal",
      title: settings.title,
      mascot: settings.mascot,
      mascotPosition: settings.position,
      mascotBehind: settings.behind,
      dismissible: false,
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements(room);
  }

  getType(room) {
    if (room.winner === "draw") return "draw";
    if (room.winner === room.role) return "win";
    return room.loseStreak >= LOSE_STREAK ? "loseStreak" : "lose";
  }

  initializeElements() {
    this.pictures = document.createElement("div");
    this.message = document.createElement("p");
    this.status = document.createElement("p");
    this.quitButton = document.createElement("button");
    this.playAgainButton = document.createElement("button");
  }

  setAttributes() {
    this.modal.card.classList.add("result-card");
    this.pictures.classList.add("result-pictures");
    this.message.classList.add("modal-message", "result-message");
    this.status.classList.add("result-status");
    this.status.setAttribute("aria-live", "polite");
    setupButton(this.quitButton, "QUIT", ["btn-secondary"], () =>
      this.onQuit(),
    );
    setupButton(this.playAgainButton, "PLAY AGAIN", ["btn-primary"], () =>
      this.onPlayAgain(),
    );
  }

  appendElements(room) {
    const messages = {
      win: "Nice one!",
      lose: "Better luck next round!",
      loseStreak: "Anger has taken the controls!",
      draw: "Meh.",
    };
    this.message.textContent = messages[this.type];

    if (room.winner === "draw") {
      this.pictures.append(
        createCharacterImage(room.players.X.character),
        createCharacterImage(room.players.O.character),
      );
    } else {
      this.pictures.append(
        createCharacterImage(room.players[room.role].character),
      );
    }

    this.modal.body.append(this.pictures, this.message, this.status);
    this.modal.setActions(this.quitButton, this.playAgainButton);
    this.update(room);
  }

  update(room) {
    const opponentName = getOpponentName(room);
    const iAmReady = room.rematch[room.role];
    const opponentReady = room.rematch[otherRole(room.role)];

    let button = "PLAY AGAIN";
    let status = "";
    if (iAmReady && opponentReady) {
      button = "STARTING…";
      status = "Both players are ready! Starting the next round…";
    } else if (iAmReady) {
      button = "WAITING…";
      status = `Waiting for ${opponentName} to press Play again…`;
    } else if (opponentReady) {
      status = `${opponentName} wants a rematch!`;
    }
    this.playAgainButton.disabled = iAmReady;
    setStatusText(this.playAgainButton, button);
    setStatusText(this.status, status);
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
