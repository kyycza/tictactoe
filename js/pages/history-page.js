import { applyPlayerColors } from "../utils/characters.js";
import { buildBoard, describeForPlayer, describeResult, getGameSummary } from "../utils/game-record.js";
import { setStatusText, setupButton, setupIconButton } from "../utils/helpers.js";
import { getGameMoves, getPlayerGames } from "../services/history-api.js";
import { getGameInfo, getSavedPlayers, getSavedRooms } from "../services/storage.js";
import { HistoryItem } from "../components/history-item.js";
import { ReplayBoard } from "../components/replay-board.js";
import { goTo } from "../main.js";

const REPLAY_STEP_MS = 2000;

export class HistoryPage {
  constructor() {
    this.views = []; // the screens opened so far, so BACK can return to the last one
    this.listTab = "player";
    this.viewNumber = 0;
    this.replayTimer = null;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement("main");
    this.topBar = document.createElement("div");
    this.backButton = document.createElement("button");
    this.title = document.createElement("h1");
    this.spacer = document.createElement("span");
    this.content = document.createElement("div");
  }

  setAttributes() {
    this.container.id = "history-container";
    this.container.classList.add("screen");
    this.topBar.id = "topbar-history";
    this.topBar.classList.add("top-bar");

    setupIconButton(this.backButton, "back", "BACK", ["btn-glass"], () => this.goBack());
    this.backButton.id = "back-history";
    this.title.id = "title-history";
    this.title.classList.add("title-pill");
    this.content.id = "content-history";
  }

  appendElements() {
    this.topBar.append(this.backButton, this.title, this.spacer);
    this.container.append(this.topBar, this.content);
  }

  render(target) {
    const parent = document.getElementById(target);
    if (!parent) return console.error("Target element not found");
    parent.append(this.container);
    this.openView(() => this.showLists());
  }

  destroy() {
    this.stopReplay();
  }

  // ---------- moving between screens

  openView(view) {
    this.views.push(view);
    this.drawView(view);
  }

  goBack() {
    this.views.pop();
    if (this.views.length === 0) return goTo("home");
    this.drawView(this.views[this.views.length - 1]);
  }

  // Clears the screen and draws a view. The number stops an old, slow load from drawing over a newer screen.
  drawView(view) {
    this.stopReplay();
    this.viewNumber++;
    this.content.replaceChildren();
    view();
  }

  isStillShowing(number) {
    return number === this.viewNumber;
  }

  // ---------- small building blocks

  createList() {
    const list = document.createElement("div");
    list.classList.add("history-list");
    this.content.append(list);
    return list;
  }

  showMessage(target, text, isError = false) {
    const message = document.createElement("p");
    message.classList.add("history-message");
    message.classList.toggle("is-error", isError);
    setStatusText(message, text);
    target.replaceChildren(message);
  }

  createLabel(text) {
    const label = document.createElement("p");
    label.classList.add("history-label");
    label.textContent = text;
    return label;
  }

  // Loads the moves of many games at once. A game that fails keeps its error instead of stopping the others.
  async loadGames(gameids) {
    const games = await Promise.all(
      gameids.map(async (gameid) => {
        try {
          const moves = (await getGameMoves(gameid)).list;
          const started = moves.length > 0 ? moves[0].datesave : "";
          return { gameid, moves, summary: getGameSummary(moves), started };
        } catch (error) {
          return { gameid, error, started: "" };
        }
      }),
    );
    return games.sort((a, b) => b.started.localeCompare(a.started)); // newest first
  }

  // ---------- 1. Match history: BY PLAYER / BY ROOM

  showLists() {
    this.title.textContent = "MATCH HISTORY";

    const tabs = document.createElement("div");
    tabs.classList.add("history-tabs");
    tabs.setAttribute("role", "tablist");
    for (const [tab, text] of [["player", "BY PLAYER"], ["room", "BY ROOM"]]) {
      const button = document.createElement("button");
      setupButton(button, text, ["history-tab"], () => {
        this.listTab = tab;
        this.drawView(this.views[this.views.length - 1]);
      });
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(this.listTab === tab));
      button.classList.toggle("is-active", this.listTab === tab);
      tabs.append(button);
    }
    this.content.append(tabs);

    const list = this.createList();
    if (this.listTab === "player") this.fillPlayers(list);
    else this.fillRooms(list);
  }

  fillPlayers(list) {
    const players = getSavedPlayers();
    if (players.length === 0)
      return this.showMessage(list, "No players on this browser yet. Play a game first!");

    const number = this.viewNumber;
    for (const player of players) {
      const item = new HistoryItem({
        badge: player.name.charAt(0).toUpperCase(),
        type: "player",
        title: player.name,
        subtitle: "Loading…",
        trailingIcon: "chevronRight",
        onClick: () => this.openView(() => this.showPlayer(player)),
      });
      list.append(item.container);

      getPlayerGames(player.playerid)
        .then((answer) => {
          const count = answer.list.length;
          if (this.isStillShowing(number))
            item.setSubtitle(`${count} ${count === 1 ? "game" : "games"} played`);
        })
        .catch((error) => {
          if (this.isStillShowing(number))
            item.setSubtitle(error.status === 404 ? "No games yet" : error.message);
        });
    }
  }

  fillRooms(list) {
    const rooms = getSavedRooms();
    if (rooms.length === 0)
      return this.showMessage(list, "No rooms on this browser yet. Play a game first!");

    for (const room of rooms) {
      const count = room.gameids.length;
      const item = new HistoryItem({
        badge: room.code,
        type: "room",
        title: `Room ${room.code}`,
        subtitle: room.names,
        tag: `${count} ${count === 1 ? "game" : "games"}`,
        trailingIcon: "chevronRight",
        onClick: () => this.openView(() => this.showRoom(room)),
      });
      list.append(item.container);
    }
  }

  // ---------- 2a. One player's games (GET /players/{playerid}/games)

  async showPlayer(player) {
    this.title.textContent = `PLAYER ${player.name}`;
    const list = this.createList();
    this.showMessage(list, "Loading games…");
    const number = this.viewNumber;

    let games;
    try {
      const gameids = (await getPlayerGames(player.playerid)).list.map((game) => game.gameid);
      games = await this.loadGames(gameids);
    } catch (error) {
      if (!this.isStillShowing(number)) return;
      const text =
        error.status === 404
          ? `${error.message} ${player.name} has no saved games yet.`
          : error.message;
      return this.showMessage(list, text, true);
    }
    if (!this.isStillShowing(number)) return;

    list.replaceChildren();
    for (const game of games) {
      if (game.error) {
        list.append(this.createBrokenItem(game).container);
        continue;
      }
      const result = describeForPlayer(game.summary, game.moves, player.playerid);
      const info = getGameInfo(game.gameid);
      const item = new HistoryItem({
        badge: { win: "W", lose: "L", draw: "D", incomplete: "…" }[result.type],
        type: result.type,
        title: result.text,
        subtitle: game.started,
        tag: info ? info.room : "",
        trailingIcon: "play",
        onClick: () => this.openView(() => this.showGame(game)),
      });
      list.append(item.container);
    }
  }

  // ---------- 2b. One room's games (rooms remembered by this browser)

  async showRoom(room) {
    this.title.textContent = `ROOM ${room.code}`;
    const list = this.createList();
    this.showMessage(list, "Loading games…");
    const number = this.viewNumber;

    const games = await this.loadGames(room.gameids);
    if (!this.isStillShowing(number)) return;

    list.replaceChildren();
    for (const game of games) {
      if (game.error) {
        list.append(this.createBrokenItem(game).container);
        continue;
      }
      const winner = game.summary.winner;
      const item = new HistoryItem({
        badge: winner || (game.summary.result === "draw" ? "D" : "…"),
        type: winner || game.summary.result,
        title: describeResult(game.summary),
        subtitle: game.started,
        trailingIcon: "play",
        onClick: () => this.openView(() => this.showGame(game)),
      });
      list.append(item.container);
    }
  }

  // A game that couldn't be loaded shows the server's message (e.g. "Record not found.")
  createBrokenItem(game) {
    return new HistoryItem({
      badge: "!",
      type: "lose",
      title: "This game couldn't be loaded",
      subtitle: game.error.message,
    });
  }

  // ---------- 3. Game details (GET /games/{gameid}), moves in ascending datesave

  showGame(game) {
    const { names } = game.summary;
    const info = getGameInfo(game.gameid);
    applyPlayerColors(info);
    this.title.textContent = `${names.X || "?"} vs ${names.O || "?"}`;

    const winner = game.summary.winner;
    const resultCard = new HistoryItem({
      badge: winner || (game.summary.result === "draw" ? "D" : "…"),
      type: winner || game.summary.result,
      title: describeResult(game.summary),
      subtitle: info ? `Room ${info.room} · ${game.started}` : game.started,
    });
    resultCard.container.classList.add("history-result");
    this.content.append(resultCard.container, this.createLabel("MOVE RECORDS"));

    const list = this.createList();
    game.moves.forEach((move, index) => {
      const item = new HistoryItem({
        badge: move.symbol,
        type: move.symbol,
        title: `${index + 1}. ${move.playerName}`,
        subtitle: `Cell ${move.location} · ${move.datesave.slice(11)}`,
      });
      list.append(item.container);
    });

    const replayButton = document.createElement("button");
    setupIconButton(replayButton, "play", "WATCH REPLAY", ["btn-primary", "btn-large"], () =>
      this.openView(() => this.showReplay(game)),
    );
    replayButton.id = "watchReplay-history";
    this.content.append(replayButton);
  }

  // ---------- 4. Replay (bonus): one move every 2 seconds

  showReplay(game) {
    const info = getGameInfo(game.gameid);
    applyPlayerColors(info);
    const { names } = game.summary;
    this.title.textContent = `${names.X || "?"} vs ${names.O || "?"}`;

    this.turnPill = document.createElement("p");
    this.turnPill.classList.add("turn-pill");
    this.turnPill.setAttribute("aria-live", "polite");

    this.replayBoard = new ReplayBoard(info ? info.players : {});
    const frame = document.createElement("div");
    frame.classList.add("grid-frame");
    frame.append(this.replayBoard.container);

    this.replayButton = document.createElement("button");
    setupIconButton(this.replayButton, "restart", "REPLAY", ["btn-outline"], () =>
      this.startReplay(game),
    );
    this.replayButton.id = "replay-history";

    this.content.append(this.turnPill, frame, this.replayButton);
    this.startReplay(game);
  }

  startReplay(game) {
    this.stopReplay();
    this.replayButton.disabled = true;
    this.replayButton.classList.add("is-grey");
    let step = 0;

    const showStep = () => {
      const moves = game.moves.slice(0, step);
      const lastMove = moves[moves.length - 1];
      const isLast = step === game.moves.length;
      this.replayBoard.show(
        buildBoard(moves),
        isLast ? game.summary.winLine : [],
        lastMove ? lastMove.location : -1,
      );

      if (isLast) {
        this.setReplayPill(game.summary.winner, describeResult(game.summary));
        this.replayButton.disabled = false;
        this.replayButton.classList.remove("is-grey");
        return;
      }
      const next = game.moves[step];
      this.setReplayPill(next.symbol, `${next.playerName}'s turn`);
      step++;
      this.replayTimer = setTimeout(showStep, REPLAY_STEP_MS);
    };
    showStep();
  }

  setReplayPill(mark, text) {
    this.turnPill.textContent = text;
    if (mark) this.turnPill.dataset.mark = mark;
    else delete this.turnPill.dataset.mark;
  }

  stopReplay() {
    clearTimeout(this.replayTimer);
    this.replayTimer = null;
  }
}