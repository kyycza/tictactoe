// scoreboard.js — the bar at the bottom: Player 1 | Draws | Player 2.
// The half of the player whose turn it is stays bright; the other fades.

import { getRoleName } from "../utils/room-store.js";

export class Scoreboard {
  constructor() {
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.sides = { X: document.createElement("div"), O: document.createElement("div") };
    this.nameGroups = { X: document.createElement("span"), O: document.createElement("span") };
    this.names = { X: document.createElement("span"), O: document.createElement("span") };
    this.youBadges = { X: document.createElement("span"), O: document.createElement("span") };
    this.scores = { X: document.createElement("strong"), O: document.createElement("strong") };
    this.drawSection = document.createElement("div");
    this.drawLabel = document.createElement("span");
    this.drawScore = document.createElement("strong");
  }

  setAttributes() {
    this.container.id = "scoreboard-game";
    this.container.classList.add("scoreboard");
    for (const role of ["X", "O"]) {
      this.sides[role].classList.add("score-side");
      this.sides[role].dataset.role = role;
      this.nameGroups[role].classList.add("score-name-group");
      this.names[role].classList.add("score-name");
      this.youBadges[role].classList.add("you-badge", "you-badge-dark");
      this.youBadges[role].textContent = "YOU";
    }
    this.drawSection.classList.add("score-draws");
    this.drawLabel.textContent = "DRAWS";
  }

  appendElements() {
    // Mirrored: "Riley YOU   1" | DRAWS 0 | "1   YOU Cza"
    this.nameGroups.X.append(this.names.X, this.youBadges.X);
    this.nameGroups.O.append(this.youBadges.O, this.names.O);
    this.sides.X.append(this.nameGroups.X, this.scores.X);
    this.sides.O.append(this.scores.O, this.nameGroups.O);

    this.drawSection.append(this.drawLabel, this.drawScore);
    this.container.append(this.sides.X, this.drawSection, this.sides.O);
  }

  update(room) {
    for (const role of ["X", "O"]) {
      this.names[role].textContent = getRoleName(room, role);
      this.youBadges[role].hidden = room.role !== role;
      this.scores[role].textContent = room.scores[role];
      const isDim = room.status === "playing" && room.synced && room.turn !== role;
      this.sides[role].classList.toggle("is-dim", isDim);
    }
    this.drawScore.textContent = room.scores.draw;
  }
}
