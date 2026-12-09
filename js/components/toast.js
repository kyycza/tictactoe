// toast.js — small message at the top of the screen (used instead of alert)
// type: "success" (green bar: it worked / good news) or "error" (red bar: blocked / bad news)

class Toast {
  constructor(text, type) {
    this.text = text;
    this.type = type;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("div");
    this.bar = document.createElement("span");
    this.message = document.createElement("p");
  }

  setAttributes() {
    this.container.classList.add("toast", `toast-${this.type}`);
    this.container.setAttribute("role", "status");
    this.bar.classList.add("toast-bar");
    this.message.classList.add("toast-message");
    this.message.textContent = this.text;
  }

  appendElements() {
    this.container.append(this.bar, this.message);
  }

  render() {
    let stack = document.getElementById("toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.append(stack);
    }
    stack.append(this.container);
    while (stack.children.length > 2) stack.firstElementChild.remove();

    setTimeout(() => {
      this.container.classList.add("toast-hide");
      setTimeout(() => this.container.remove(), 300);
    }, 2800);
  }
}

export function showToast(text, type = "success") {
  new Toast(text, type === "error" ? "error" : "success").render();
}
