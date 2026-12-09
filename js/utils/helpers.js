// helpers.js — small functions used by many classes

import { icon } from "./icons.js";
import { showToast } from "../components/toast.js";

export function setFieldError(input, text) {
  const field = input.closest(".field");
  if (!field) return;
  field.querySelector(".field-error").textContent = text;
  field.classList.toggle("invalid", text !== "");
}

export function setupButton(button, text, classNames, onClick) {
  button.type = "button";
  button.classList.add("btn", ...classNames);
  button.textContent = text;
  if (onClick) button.addEventListener("click", onClick);
}

// Sets a text that may still be waiting or loading (it ends with "…", e.g.
// "Waiting for Cza…"). The "…" becomes three dots that animate (CSS .loading-dots).
export function setStatusText(element, text) {
  const isWaiting = text.endsWith("…");
  element.textContent = isWaiting ? text.slice(0, -1) : text;
  element.classList.toggle("loading-dots", isWaiting);
}

// Button with an icon in front of the text
export function setupIconButton(button, iconName, text, classNames, onClick) {
  setupButton(button, "", classNames, onClick);
  const label = document.createElement("span");
  label.textContent = text;
  button.setAttribute("aria-label", text);
  button.append(icon(iconName), label);
}

// Button with only an icon (the ← and × on pop-ups)
export function setupIconOnlyButton(button, iconName, label, onClick) {
  button.type = "button";
  button.classList.add("modal-icon-button");
  button.setAttribute("aria-label", label);
  button.append(icon(iconName));
  button.addEventListener("click", onClick);
}

// The "ROOM: JOY26" chip at the top of the lobby and the game. Clicking copies the code.
export function setupRoomChip(chip, id, code) {
  const label = document.createElement("span");
  const codeText = document.createElement("strong");
  label.textContent = "ROOM:";
  codeText.textContent = code;
  chip.type = "button";
  chip.id = id;
  chip.classList.add("room-chip");
  chip.setAttribute("aria-label", `Copy room code ${code}`);
  chip.append(label, codeText, icon("copy"));
  chip.addEventListener("click", () => copyRoomCode(code));
}

// Runs a game action (pick, ready, move…). If it isn't allowed, the reason
// is shown in a red toast and onError runs (e.g. the square shakes).
export async function tryAction(action, onError) {
  try {
    await action();
  } catch (error) {
    showToast(error.message, "error");
    if (onError) onError();
  }
}

// UUID. crypto.randomUUID() only works on https / localhost,
// so there is a backup for when index.html is opened by double-clicking.
function generateUUID() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Room code: 5 characters made from a UUID, so it's easy to type and share.
// Each of the UUID's first 5 random bytes picks one character from this list
// (no 0/O or 1/I, which look alike). 32 characters → each one is equally likely.
export const ROOM_CODE_LENGTH = 5;
const ROOM_CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode() {
  const hex = generateUUID().replace(/-/g, "");
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const randomByte = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    code += ROOM_CODE_CHARACTERS[randomByte % ROOM_CODE_CHARACTERS.length];
  }
  return code;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Backup for browsers that block the clipboard
    const box = document.createElement("textarea");
    box.value = text;
    box.classList.add("visually-hidden");
    document.body.append(box);
    box.select();
    const copied = document.execCommand("copy");
    box.remove();
    return copied;
  }
}

export async function copyRoomCode(code) {
  const copied = await copyText(code);
  showToast(copied ? "Room code copied successfully!" : "Couldn't copy. Select the code and copy it yourself.", copied ? "success" : "error");
}

export function closeAllPopups() {
  document.querySelectorAll(".overlay").forEach((popup) => popup.remove());
}

export function createImage(src, alt, className) {
  const image = document.createElement("img");
  image.src = src;
  image.alt = alt;
  if (className) image.classList.add(className);
  return image;
}
