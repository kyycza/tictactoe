import { icon } from "../utils/icons.js";

// One row in a history list: a badge, a title, a smaller line, an optional tag and an icon
export class HistoryItem {
  constructor({ badge, type, title, subtitle, tag, trailingIcon, onClick }) {
    this.badgeText = badge;
    this.type = type;
    this.titleText = title;
    this.subtitleText = subtitle || "";
    this.tagText = tag || "";
    this.trailingIcon = trailingIcon || "";
    this.onClick = onClick || null;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement(this.onClick ? "button" : "div");
    this.badge = document.createElement("span");
    this.text = document.createElement("div");
    this.title = document.createElement("p");
    this.subtitle = document.createElement("p");
    this.tag = document.createElement("span");
  }

  setAttributes() {
    this.container.classList.add("history-item");
    if (this.onClick) {
      this.container.type = "button";
      this.container.addEventListener("click", this.onClick);
    }

    this.badge.classList.add("history-badge");
    this.badge.dataset.type = this.type;
    if (this.type === "X" || this.type === "O") this.badge.dataset.mark = this.type;
    this.badge.textContent = this.badgeText;

    this.text.classList.add("history-text");
    this.title.classList.add("history-title");
    this.title.textContent = this.titleText;
    this.subtitle.classList.add("history-subtitle");
    this.subtitle.textContent = this.subtitleText;
    this.tag.classList.add("history-tag");
    this.tag.textContent = this.tagText;
  }

  appendElements() {
    this.text.append(this.title, this.subtitle);
    this.container.append(this.badge, this.text);
    if (this.tagText) this.container.append(this.tag);
    if (this.trailingIcon) this.container.append(icon(this.trailingIcon));
  }

  // Used when the line is filled in later (e.g. "3 games played" after loading)
  setSubtitle(text) {
    this.subtitle.textContent = text;
  }
}