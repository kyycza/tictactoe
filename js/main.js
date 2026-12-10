// main.js — shows the right page: #home, #lobby or #game

import { closeAllPopups } from "./utils/helpers.js";
import { getRoom, markAway, startSync } from "./utils/room-store.js";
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
    // The browser's Back/Forward button in the lobby or game: stay on the page and
    // ask first, the same as pressing the page's own Back / Quit button
    if (currentPage instanceof pages[allowed] && currentPage.confirmExit) {
      history.replaceState(null, "", "#" + allowed);
      currentPage.confirmExit();
      return;
    }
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

// Closing OR refreshing the window fires "pagehide", and the page can't tell which.
// So it only raises an "away" flag. A refresh clears it again when the page is back
// (startSync); if it stays up too long, the other players end the game.
window.addEventListener("pagehide", () => {
  if (getCurrentSeat()) markAway();
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted && getCurrentSeat()) startSync(true);
});

window.addEventListener("hashchange", showPage);
if (getCurrentSeat()) startSync(true);
showPage();
