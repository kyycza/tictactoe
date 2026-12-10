import { createCharacterImage } from "../utils/characters.js";
import { createEmptyBoard } from "../utils/game-logic.js";
import { getRoleName } from "../services/game-controller.js";

export class GameBoard {
  constructor(onSquareClick) {
    this.onSquareClick = onSquareClick;
    this.shownBoard = createEmptyBoard();
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.squares = Array.from({ length: 9 }, () =>
      document.createElement("button"),
    );
  }

  setAttributes() {
    this.container.id = "board-game";
    this.container.classList.add("board");
    this.container.setAttribute("role", "grid");
    this.container.setAttribute("aria-label", "Game board");

    this.squares.forEach((square, index) => {
      square.type = "button";
      square.classList.add("square");
      square.addEventListener("click", () => this.onSquareClick(index));
      square.addEventListener("animationend", () =>
        square.classList.remove("shake"),
      );
    });
  }

  appendElements() {
    this.container.append(...this.squares);
  }

  update(room, canPlay) {
    this.container.classList.toggle("can-play", canPlay);
    this.container.dataset.preview = canPlay ? room.role : "";
    this.container.classList.toggle("has-winner", room.winLine.length > 0);

    room.board.forEach((tile, index) => {
      const square = this.squares[index];
      if (this.shownBoard[index] !== tile) {
        square.replaceChildren();
        if (tile)
          square.append(createCharacterImage(room.players[tile].character));
        square.classList.toggle("just-placed", tile !== "");
      }
      square.dataset.mark = tile;
      square.classList.toggle("is-filled", tile !== "");
      square.classList.toggle("is-win", room.winLine.includes(index));
      square.setAttribute(
        "aria-label",
        `Square ${index + 1}, ${tile ? getRoleName(room, tile) : "empty"}`,
      );
    });
    this.shownBoard = room.board.slice();
  }

  shake(index) {
    const square = this.squares[index];
    square.classList.remove("shake");
    void square.offsetWidth; // restarts the animation
    square.classList.add("shake");
  }
}
