// main.js — shows the right page: #home, #lobby or #game

import { closeAllPopups } from "./utils/helpers.js";
import { getRoom, leaveRoom, startSync } from "./utils/room-store.js";
import { clearCurrentSeat, getCurrentSeat, savePendingMessage, takePendingMessage } from "./utils/storage.js";
import { showToast } from "./components/toast.js";
import { GamePage } from "./pages/game-page.js";
import { HomePage } from "./pages/home-page.js";
import { LobbyPage } from "./pages/lobby-page.js";

const pages = {
  home: HomePage,
  lobby: LobbyPage,
  game: GamePage,
};

let currentPage = null;

export function goTo(pageName) {
  if (window.location.hash === "#" + pageName) showPage();
  else window.location.hash = pageName;
}

// Sends the player to the page that matches their room
function getAllowedPage() {
  const seat = getCurrentSeat();
  const room = seat ? getRoom() : null;

  if (seat && (!room || room.status === "closed")) {
    const message = room && room.leftBy === "You" ? "You left, so the game ended." : "That room has ended.";
    clearCurrentSeat();
    savePendingMessage(message);
    return "home";
  }
  if (!room) return "home";
  if (room.status === "waiting") return "lobby";
  return "game";
}

function showPage() {
  let name = window.location.hash.slice(1);
  if (!pages[name]) name = "home";

  const allowed = getAllowedPage();
  if (allowed !== name) {
    window.location.hash = allowed;
    return;
  }

  if (currentPage) currentPage.destroy();
  document.getElementById("app").replaceChildren();
  closeAllPopups();

  currentPage = new pages[name]();
  currentPage.render("app");

  const message = takePendingMessage();
  if (message) showToast(message, "error");
}

// Closing the window counts as quitting: the other player is told the game ended
window.addEventListener("pagehide", () => {
  if (getCurrentSeat()) leaveRoom();
});

window.addEventListener("hashchange", showPage);
if (getCurrentSeat()) startSync();
showPage();
