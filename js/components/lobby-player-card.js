// lobby-player-card.js — a player's card in the lobby:
// picture box (? or the picked character), name + YOU, HOST / PLAYER 2,
// and the READY pill (a button on your own card).

import { ASSETS, createCharacterImage, getCharacter } from "../utils/characters.js";
import { createImage, setStatusText } from "../utils/helpers.js";
import { icon } from "../utils/icons.js";
import { showToast } from "./toast.js";

export class LobbyPlayerCard {
  constructor(role, onReady) {
    this.role = role;
    this.onReady = onReady;
    this.shownCharacter = null;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("section");
    this.pictureBox = document.createElement("div");
    this.nameRow = document.createElement("div");
    this.name = document.createElement("strong");
    this.youBadge = document.createElement("span");
    this.label = document.createElement("span");
    this.readyPill = document.createElement("button");
  }

  setAttributes() {
    this.container.id = `playerCard${this.role}-lobby`;
    this.container.classList.add("lobby-card");
    this.pictureBox.classList.add("picture-box");
    this.nameRow.classList.add("name-row");
    this.name.classList.add("player-name");
    this.youBadge.classList.add("you-badge");
    this.youBadge.textContent = "YOU";
    this.label.classList.add("player-label");
    this.label.textContent = this.role === "X" ? "HOST" : "PLAYER 2";

    this.readyPill.type = "button";
    this.readyPill.classList.add("ready-pill");
    // Your own pill is the Ready button; the other player's pill only explains
    this.readyPill.addEventListener("click", () => {
      if (this.isMine) this.onReady();
      else if (this.player) showToast(`Only ${this.player.name} can press their Ready button.`, "error");
      else showToast("Waiting for a player to join.", "error");
    });
  }

  appendElements() {
    this.nameRow.append(this.name, this.youBadge);
    this.container.append(this.pictureBox, this.nameRow, this.label, this.readyPill);
  }

  update(room) {
    const player = room.players[this.role];
    this.player = player;
    this.isMine = room.role === this.role;
    const character = player && player.character ? getCharacter(player.character) : null;

    this.container.classList.toggle("is-empty", !player);
    this.container.classList.toggle("is-mine", this.isMine);
    this.container.classList.toggle("is-ready", Boolean(player && player.ready));
    this.youBadge.hidden = !this.isMine;
    this.name.textContent = player ? player.name : "Player name";

    // Picture: the picked character on its color, or the question mark
    const pictureKey = character ? character.id : "none";
    if (this.shownCharacter !== pictureKey) {
      this.pictureBox.replaceChildren(character ? createCharacterImage(character.id) : createImage(ASSETS.questionMark, "Not picked yet", "question-mark"));
      this.pictureBox.style.setProperty("--tile-color", character ? character.color : "");
      this.pictureBox.classList.toggle("has-character", Boolean(character));
      this.shownCharacter = pictureKey;
    }

    // READY pill: dashed = not ready, solid green = ready. Only your own is a button.
    this.readyPill.setAttribute("aria-disabled", this.isMine ? "false" : "true");
    this.readyPill.replaceChildren();
    this.readyPill.classList.remove("loading-dots");
    if (!player) setStatusText(this.readyPill, "WAITING FOR PLAYER…");
    else if (player.ready) this.readyPill.append(icon("check"), "READY");
    else setStatusText(this.readyPill, "READY");
    this.readyPill.setAttribute("aria-label", this.isMine ? (player.ready ? "Ready. Press to change your character" : "Press when ready") : this.readyPill.textContent);
  }
}
