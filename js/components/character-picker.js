// character-picker.js — the 3×3 grid of characters.
// On the landing page it's only decoration (onPick = null).
// In the lobby: your pick has a white border; the other player's pick is locked.

import { CHARACTERS, createCharacterImage } from "../utils/characters.js";
import { icon } from "../utils/icons.js";

export class CharacterPicker {
  constructor(id, onPick) {
    this.id = id;
    this.onPick = onPick;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.tiles = CHARACTERS.map(() => document.createElement(this.onPick ? "button" : "div"));
    this.locks = CHARACTERS.map(() => document.createElement("span"));
  }

  setAttributes() {
    this.container.id = this.id;
    this.container.classList.add("character-grid");

    CHARACTERS.forEach((character, index) => {
      const tile = this.tiles[index];
      tile.classList.add("character-tile");
      tile.style.setProperty("--tile-color", character.color);
      tile.title = character.name;
      this.locks[index].classList.add("tile-lock");
      this.locks[index].append(icon("lock"));

      if (this.onPick) {
        tile.type = "button";
        tile.setAttribute("aria-label", character.name);
        tile.addEventListener("click", () => this.onPick(character.id));
      }
    });
  }

  appendElements() {
    CHARACTERS.forEach((character, index) => {
      this.tiles[index].append(createCharacterImage(character.id), this.locks[index]);
    });
    this.container.append(...this.tiles);
  }

  // mine: your character id; locked: the other player's character id
  update(mine, locked, disabled) {
    this.container.classList.toggle("is-disabled", disabled);
    CHARACTERS.forEach((character, index) => {
      const tile = this.tiles[index];
      tile.classList.toggle("is-mine", character.id === mine);
      tile.classList.toggle("is-locked", character.id === locked);
      tile.setAttribute("aria-pressed", character.id === mine ? "true" : "false");
    });
  }
}
