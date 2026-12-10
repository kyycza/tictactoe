import { ASSETS } from "../utils/characters.js";
import { setupButton } from "../utils/helpers.js";
import { Modal } from "./modal.js";

const HOW_TO_PLAY_STEPS = [
  {
    title: "1. Enter your name",
    text: "Type a name (2–12 characters) so the other player knows who you are.",
  },
  {
    title: "2. Create or join a room",
    text: "Create a room to get a 5-character room code, then share it. Your friend types the code and presses Join room.",
  },
  {
    title: "3. Pick your mark in the lobby",
    text: "Each player picks one of the 9 characters as their mark, then presses Ready. Two players can't pick the same one. The host (Player 1) starts the game.",
  },
  {
    title: "4. Take turns",
    text: "Player 1 goes first in round 1. Click an empty square to place your mark. The turn pill and the glowing card show whose turn it is.",
  },
  {
    title: "5. Get three in a row",
    text: "Line up three marks across, down or diagonally to win. A full board with no line is a draw.",
  },
  {
    title: "6. Play again or quit",
    text: "After a round, both players press Play again for a rematch. Scores are kept until someone quits. Quitting ends the game for both.",
  },
];

export class HowToPlayModal {
  constructor() {
    this.modal = new Modal({
      id: "howToPlay-modal",
      title: "HOW TO PLAY",
      mascot: ASSETS.mascots.howToPlay,
      mascotPosition: "bottom-left",
      showClose: false, // GOT IT! closes it
    });
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.stepsBox = document.createElement("div");
    this.steps = HOW_TO_PLAY_STEPS.map(() => document.createElement("div"));
    this.stepTitles = HOW_TO_PLAY_STEPS.map(() =>
      document.createElement("strong"),
    );
    this.stepTexts = HOW_TO_PLAY_STEPS.map(() => document.createElement("p"));
    this.note = document.createElement("p");
    this.gotItButton = document.createElement("button");
  }

  setAttributes() {
    this.modal.card.classList.add("modal-wide");
    this.stepsBox.classList.add("steps-box");

    HOW_TO_PLAY_STEPS.forEach((step, index) => {
      this.steps[index].classList.add("step");
      this.stepTitles[index].textContent = step.title;
      this.stepTexts[index].textContent = step.text;
    });

    this.note.classList.add("steps-note");
    this.note.textContent =
      "Note: To watch a game, press Spectate and enter the room code.";

    setupButton(this.gotItButton, "GOT IT!", ["btn-primary", "btn-small"], () =>
      this.modal.close(),
    );
  }

  appendElements() {
    this.steps.forEach((step, index) =>
      step.append(this.stepTitles[index], this.stepTexts[index]),
    );
    this.stepsBox.append(...this.steps, this.note);
    this.modal.body.append(this.stepsBox);
    this.modal.setActions(this.gotItButton);
  }

  open() {
    this.modal.open();
  }
}
