import { closeAllPopups } from "./utils/helpers.js";
import { getRoom } from "./services/game-controller.js";
import { markAway, startSync } from "./services/game-sync.js";
import { clearCurrentSeat, getCurrentSeat, savePendingMessage, takePendingMessage } from "./services/storage.js";
import { showToast } from "./components/toast.js";
import { GamePage } from "./pages/game-page.js";
import { HistoryPage } from "./pages/history-page.js";
import { HomePage } from "./pages/home-page.js";
import { LobbyPage } from "./pages/lobby-page.js";

const pages = {
  home: HomePage,
  lobby: LobbyPage,
  game: GamePage,
  history: HistoryPage,
};

let currentPage = null;

export function goTo(pageName) {
  if (window.location.hash === "#" + pageName) showPage();
  else window.location.hash = pageName;
}

// Sends the player to the page that matches their room
function getAllowedPage(name) {
  const seat = getCurrentSeat();
  const room = seat ? getRoom() : null;

  if (seat && (!room || room.status === "closed")) {
    const message =
      room && room.leftBy === "You"
        ? "You left, so the game ended."
        : "That room has ended.";
    clearCurrentSeat();
    savePendingMessage(message);
    return "home";
  }
  if (!room) return name === "history" ? "history" : "home";
  if (room.status === "waiting") return "lobby";
  return "game";
}

function showPage() {
  let name = window.location.hash.slice(1);
  if (!pages[name]) name = "home";

  const allowed = getAllowedPage(name);
  if (allowed !== name) {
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

window.addEventListener("pagehide", () => {
  if (getCurrentSeat()) markAway();
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted && getCurrentSeat()) startSync(true);
});

window.addEventListener("hashchange", showPage);
if (getCurrentSeat()) startSync(true);
showPage();
