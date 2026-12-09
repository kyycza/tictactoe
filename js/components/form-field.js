// form-field.js — label + input (or any control) + error message under it

import { setFieldError } from "../utils/helpers.js";

export class FormField {
  constructor(options) {
    this.options = options;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.label = document.createElement("label");
    this.input = this.options.control ? null : document.createElement("input");
    this.error = document.createElement("p");
  }

  setAttributes() {
    this.container.classList.add("field");
    this.label.classList.add("field-label");
    this.label.textContent = this.options.label;
    this.label.htmlFor = this.options.id;

    if (this.input) {
      this.input.id = this.options.id;
      this.input.type = "text";
      this.input.classList.add("field-input");
      this.input.placeholder = this.options.placeholder || "";
      this.input.maxLength = this.options.maxLength || 50;
      this.input.autocomplete = "off";
      this.input.value = this.options.value || "";
      this.input.addEventListener("input", () => setFieldError(this.input, ""));
    }

    this.error.classList.add("field-error");
    this.error.setAttribute("aria-live", "polite");
  }

  appendElements() {
    this.container.append(this.label, this.input || this.options.control, this.error);
  }
}
