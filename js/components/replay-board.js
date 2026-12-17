import { createCharacterImage } from "../utils/characters.js";

// A board that only shows marks (no clicking), used by the replay
export class ReplayBoard {
  constructor(players) {
    this.players = players;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.squares = Array.from({ length: 9 }, () => document.createElement("div"));
  }

  setAttributes() {
    this.container.id = "board-replay";
    this.container.classList.add("board", "replay-board");
    this.container.setAttribute("role", "img");
    this.container.setAttribute("aria-label", "Replay board");
    this.squares.forEach((square) => square.classList.add("square"));
  }

  appendElements() {
    this.container.append(...this.squares);
  }

  // board: 9 tiles ("", "X" or "O"); winLine: the 3 winning cells, or []
  show(board, winLine, lastIndex) {
    this.container.classList.toggle("has-winner", winLine.length > 0);
    board.forEach((tile, index) => {
      const square = this.squares[index];
      if (square.dataset.mark !== tile) {
        square.replaceChildren();
        if (tile) square.append(this.createMark(tile));
      }
      square.dataset.mark = tile;
      square.classList.toggle("is-filled", tile !== "");
      square.classList.toggle("just-placed", index === lastIndex);
      square.classList.toggle("is-win", winLine.includes(index));
    });
  }

  // The character's picture if this browser knows it, otherwise the letter
  createMark(tile) {
    const player = this.players[tile];
    if (player && player.character) return createCharacterImage(player.character);
    const letter = document.createElement("span");
    letter.classList.add("square-letter");
    letter.textContent = tile;
    return letter;
  }
}