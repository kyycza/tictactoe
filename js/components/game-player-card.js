// game-player-card.js — a player's character beside the board, with a status
// badge. The player whose turn it is glows and bounces; the other one fades.

import { setStatusText } from "../utils/helpers.js";
import { createCharacterImage } from "../utils/characters.js";
import { getRoleName } from "../utils/room-store.js";

export class GamePlayerCard {
  constructor(role) {
    this.role = role;
    this.shownCharacter = null;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("section");
    this.picture = document.createElement("div");
    this.badge = document.createElement("span");
  }

  setAttributes() {
    this.container.id = `playerCard${this.role}-game`;
    this.container.classList.add("game-card");
    this.container.dataset.role = this.role;
    this.picture.classList.add("game-card-picture");
    this.badge.classList.add("status-badge");
  }

  appendElements() {
    this.picture.append(this.badge);
    this.container.append(this.picture);
  }

  update(room) {
    const player = room.players[this.role];
    if (player && this.shownCharacter !== player.character) {
      this.picture.prepend(createCharacterImage(player.character));
      this.shownCharacter = player.character;
    }

    const isTheirTurn = room.status === "playing" && room.synced && room.turn === this.role;
    const isWinner = room.status === "finished" && room.winner === this.role;
    const isYou = room.role === this.role;

    let status = "Waiting…";
    if (isWinner) status = "Winner!";
    else if (room.status === "finished") status = room.winner === "draw" ? "Draw" : "Waiting…";
    else if (isTheirTurn) status = isYou ? "Your turn!" : "Choosing a move…";

    setStatusText(this.badge, status);
    this.container.classList.toggle("is-active", isTheirTurn || isWinner);
    this.container.setAttribute("aria-label", `${getRoleName(room, this.role)}: ${status}`);
  }
}
