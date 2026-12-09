// code-boxes.js — the 5 boxes for the room code.
// editable: true → the player types the code (Join a Room)
// editable: false → shows a code (Create Room)

import { ROOM_CODE_LENGTH, setFieldError } from "../utils/helpers.js";

export class CodeBoxes {
  constructor(id, editable) {
    this.id = id;
    this.editable = editable;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.boxes = Array.from({ length: ROOM_CODE_LENGTH }, () => document.createElement("input"));
  }

  setAttributes() {
    this.container.classList.add("code-boxes");
    this.container.id = this.id;

    this.boxes.forEach((box, index) => {
      box.type = "text";
      box.maxLength = 1;
      box.autocomplete = "off";
      box.spellcheck = false;
      box.classList.add("code-box");
      box.setAttribute("aria-label", `Room code character ${index + 1}`);
      box.readOnly = !this.editable;
      if (index === 0) box.id = `${this.id}-first`;
      if (this.editable) this.addTypingEvents(box, index);
    });
  }

  appendElements() {
    this.container.append(...this.boxes);
  }

  // Typing moves to the next box, Backspace to the previous one, paste fills all
  addTypingEvents(box, index) {
    box.addEventListener("input", () => {
      box.value = box.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
      setFieldError(this.boxes[0], "");
      if (box.value && index < this.boxes.length - 1) this.boxes[index + 1].focus();
    });
    box.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !box.value && index > 0) this.boxes[index - 1].focus();
      if (event.key === "ArrowLeft" && index > 0) this.boxes[index - 1].focus();
      if (event.key === "ArrowRight" && index < this.boxes.length - 1) this.boxes[index + 1].focus();
    });
    box.addEventListener("paste", (event) => {
      event.preventDefault();
      const text = event.clipboardData.getData("text").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
      this.setValue(text);
      this.boxes[Math.min(text.length, this.boxes.length) - 1 || 0].focus();
    });
  }

  getValue() {
    return this.boxes.map((box) => box.value).join("");
  }

  setValue(code) {
    this.boxes.forEach((box, index) => {
      box.value = code[index] || "";
    });
  }

  // validation.js reads the first box; its value is the whole code
  get input() {
    const first = this.boxes[0];
    return { value: this.getValue(), closest: (selector) => first.closest(selector), focus: () => first.focus() };
  }
}
