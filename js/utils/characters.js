// characters.js — the 9 characters (colors from the Canva palette)
// textColor is the text that is readable on top of that color.

import { createImage } from "./helpers.js";

export const CHARACTERS = [
  { id: "joy", name: "Joy", color: "#FFF22D", textColor: "#191B56" },
  { id: "sadness", name: "Sadness", color: "#79A8E8", textColor: "#191B56" },
  { id: "anger", name: "Anger", color: "#F70909", textColor: "#FFFFFF" },
  { id: "fear", name: "Fear", color: "#C2B2DE", textColor: "#191B56" },
  { id: "disgust", name: "Disgust", color: "#309B4B", textColor: "#FFFFFF" },
  { id: "embarrassment", name: "Embarrassment", color: "#F8B6DA", textColor: "#191B56" },
  { id: "envy", name: "Envy", color: "#5CE1E6", textColor: "#191B56" },
  { id: "anxiety", name: "Anxiety", color: "#F3A86E", textColor: "#191B56" },
  { id: "ennui", name: "Ennui", color: "#D248FF", textColor: "#FFFFFF" },
];

export const ASSETS = {
  logo: "assets/logo.png",
  questionMark: "assets/question-mark.png",
  mascots: {
    howToPlay: "assets/mascots/mascot-howtoplay.png",
    create: "assets/mascots/mascot-create.png",
    join: "assets/mascots/mascot-join.png",
    win: "assets/mascots/mascot-win.png",
    lose: "assets/mascots/mascot-lose.png",
    loseStreak: "assets/mascots/mascot-losestreak.png",
    draw: "assets/mascots/mascot-draw.png",
  },
};

export const ROLE_LABELS = { X: "Player 1", O: "Player 2" };

export function getCharacter(id) {
  return CHARACTERS.find((character) => character.id === id) || null;
}

function getCharacterImage(id) {
  return `assets/characters/${id}.png`;
}

export function createCharacterImage(id) {
  const character = getCharacter(id);
  return createImage(getCharacterImage(id), character ? character.name : "", "character-image");
}

// Gives the CSS the players' colors: --x-color, --o-color (and their text colors)
export function applyPlayerColors(room) {
  const style = document.documentElement.style;
  for (const role of ["X", "O"]) {
    const player = room && room.players[role];
    const character = player && player.character ? getCharacter(player.character) : null;
    const prefix = role.toLowerCase();
    style.setProperty(`--${prefix}-color`, character ? character.color : "#F4F6FC");
    style.setProperty(`--${prefix}-text`, character ? character.textColor : "#191B56");
    style.setProperty(`--${prefix}-image`, character ? `url("${new URL(getCharacterImage(character.id), document.baseURI).href}")` : "none");
  }
}
