// validation.js — checks form fields and returns a message ("" means OK)

import { ROOM_CODE_LENGTH, setFieldError } from "./helpers.js";

const PLAYER_NAME_PATTERN = /^[A-Za-z0-9 _'-]+$/;
const ROOM_CODE_PATTERN = /^[A-Za-z0-9]+$/;

export function checkPlayerName(value) {
  const name = value.trim();
  if (name === "") return "This field cannot be blank.";
  if (name.length < 2) return "Your name must be at least 2 characters.";
  if (name.length > 12) return `Your name must be at most 12 characters (now ${name.length}).`;
  if (!PLAYER_NAME_PATTERN.test(name)) return "Use only letters, numbers, spaces, - _ or '.";
  return "";
}

export function checkRoomCode(value) {
  const code = value.trim();
  if (code === "") return "Please enter the 5-character room code.";
  if (!ROOM_CODE_PATTERN.test(code)) return "The room code has only letters and numbers.";
  if (code.length !== ROOM_CODE_LENGTH) return `The room code has ${ROOM_CODE_LENGTH} characters (now ${code.length}).`;
  return "";
}

// Checks one input and shows the message under it. Returns true when valid.
export function validateInput(input, check) {
  const message = check(input.value);
  setFieldError(input, message);
  return message === "";
}
