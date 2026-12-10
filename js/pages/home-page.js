// home-page.js — landing page: logo, the 9 characters, How to play,
// CREATE ROOM, JOIN A ROOM and SPECTATE

import { ASSETS } from "../utils/characters.js";
import { createImage, setupButton, setupIconButton } from "../utils/helpers.js";
import { CharacterPicker } from "../components/character-picker.js";
import { CreateRoomModal } from "../components/create-room-modal.js";
import { HowToPlayModal } from "../components/how-to-play-modal.js";
import { JoinRoomModal } from "../components/join-room-modal.js";
import { SpectateModal } from "../components/spectate-modal.js";

export class HomePage {
  constructor() {
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  // Step 1: Create and initialize variables
  initializeElements() {
    this.container = document.createElement("main");
    this.logoBlock = document.createElement("div");
    this.logo = createImage(ASSETS.logo, "Tic Tac Toe", "logo");
    this.gridBlock = document.createElement("div");
    this.pillRow = document.createElement("div");
    this.howToPlayButton = document.createElement("button");
    this.characterGrid = new CharacterPicker("characters-home", null);
    this.buttonRow = document.createElement("div");
    this.createButton = document.createElement("button");
    this.joinButton = document.createElement("button");
    this.spectateButton = document.createElement("button");
  }

  // Step 2: Set attributes and properties for elements
  setAttributes() {
    this.container.id = "home-container";
    this.container.classList.add("screen");
    this.logoBlock.id = "logo-home";
    this.gridBlock.id = "grid-home";
    this.buttonRow.id = "buttons-home";
    this.pillRow.id = "pills-home";

    setupIconButton(this.howToPlayButton, "info", "HOW TO PLAY", ["btn-chip"], () => new HowToPlayModal().open());
    this.howToPlayButton.id = "howToPlay-home";
    setupButton(this.createButton, "CREATE ROOM", ["btn-primary", "btn-large"], () => new CreateRoomModal().open());
    this.createButton.id = "createRoom-home";
    setupButton(this.joinButton, "JOIN A ROOM", ["btn-secondary", "btn-large"], () => new JoinRoomModal().open());
    this.joinButton.id = "joinRoom-home";
    // Watching is a smaller choice than playing, so it's a pill next to How to play
    setupIconButton(this.spectateButton, "eye", "SPECTATE", ["btn-chip"], () => new SpectateModal().open());
    this.spectateButton.id = "spectate-home";
  }

  // Step 3: Append elements to build the DOM structure
  appendElements() {
    this.logoBlock.append(this.logo);
    this.pillRow.append(this.spectateButton, this.howToPlayButton);
    this.gridBlock.append(this.pillRow, this.characterGrid.container);
    this.buttonRow.append(this.createButton, this.joinButton);
    this.container.append(this.logoBlock, this.gridBlock, this.buttonRow);
  }

  // Render the component to a target element
  render(target) {
    const parent = document.getElementById(target);
    if (parent) parent.append(this.container);
    else console.error("Target element not found");
  }

  destroy() {}
}
