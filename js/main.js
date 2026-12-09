// main.js — shows the right page (only the landing page for now)

import { closeAllPopups } from "./utils/helpers.js";
import { HomePage } from "./pages/home-page.js";

const pages = {
  home: HomePage,
};

let currentPage = null;

export function goTo(pageName) {
  if (window.location.hash === "#" + pageName) showPage();
  else window.location.hash = pageName;
}

function showPage() {
  let name = window.location.hash.slice(1);
  if (!pages[name]) name = "home";

  if (currentPage) currentPage.destroy();
  document.getElementById("app").replaceChildren();
  closeAllPopups();

  currentPage = new pages[name]();
  currentPage.render("app");
}

window.addEventListener("hashchange", showPage);
showPage();
