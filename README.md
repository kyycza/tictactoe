# Tic-Tac-Toe: Inside Out

**UI/UX — HTML / CSS / JavaScript**
By: Kyle Arcega

A two-player Tic-Tac-Toe game that runs in the browser. Two players on different
windows or devices play against each other through the instructor's servlet
(`TicTacToeServer.war`). Instead of X and O, each player picks one of the nine
Inside Out emotions as their mark.

Every page is built with **JavaScript classes**. `index.html` only has one empty
container (`<div id="app">`). Each class follows the same steps:

1. `initializeElements()` — create the elements with `document.createElement`
2. `setAttributes()` — set ids, classes, text and events
3. `appendElements()` — put the elements together
4. `render(target)` — add it to the page

No `alert()` and no `innerHTML` are used. Messages are shown with pop-ups and toasts.

---

## How to run

The game needs the servlet, so start **Payara** first and deploy `TicTacToeServer.war`.
To check it, open `http://localhost:8080/TicTacToeServer/tictactoeserver/check?key=test`.
It should show `false`.

Then open the game in one of these ways:

1. **Payara:** deploy `TicTacToeUI.war` (context root `TicTacToeUI`) and open
   `http://localhost:8080/TicTacToeUI/`
2. **VS Code:** right-click index.html → Open with Live Server.

Open the game in **two windows** (or two devices) to play. Each window or tab is its own
player. A third window can watch the game.

The game finds the servlet by itself. It tries the address the page was opened from,
then `localhost` and `127.0.0.1`, with the deployment names `TicTacToeServer` and
`tictactoe` (see `SERVER_PATHS` in `js/services/api.js`).

**Playing on a phone:** the phone must be on the same Wi-Fi as the computer running
Payara, and Windows Firewall must allow port 8080. Open
`http://<computer's IP>:8080/TicTacToeUI/` (find the IP with `ipconfig`).

---

## How to play

1. Press **CREATE ROOM** and type your name. You get a 5-character room code.
   Copy it and send it to the other player, then press **ENTER LOBBY**.
2. The other player presses **JOIN A ROOM**, types their name and the room code.
3. In the lobby, each player picks a character and presses **Ready**.
   The host (Player 1) presses **START GAME**.
4. Take turns clicking an empty square. The first to get three in a row
   (across, down or diagonally) wins. A full board with no line is a draw.
5. After a round, both players press **PLAY AGAIN** for a rematch.
   **QUIT** ends the game for both players.

To only watch, press **SPECTATE** on the landing page and type the room code.
The same steps are in **HOW TO PLAY** on the landing page.

---

## Features

**Rooms**
- Room code made from a UUID (`crypto.randomUUID()`), 5 characters, without 0/O and 1/I
- Copy button for the room code
- Join with a name and the code; a specific error under each field
  (blank, too short, wrong characters, wrong code, name already in the room)
- If the room is already full, joining makes you a spectator

**Lobby**
- The game doesn't start until two players are in and both are ready
- Each player picks one of 9 characters; two players can't pick the same one
- Only the host can start the game
- If the host leaves, the room closes for everyone; if Player 2 leaves, the seat opens again

**Game**
- Room code, round number and whose turn it is are always shown
- The card of the player whose turn it is glows
- Hovering an empty square shows a preview of your mark
- Wrong moves (not your turn, square taken) shake the square and show why
- The winning line is highlighted
- Pop-ups for YOU WIN!, YOU LOSE!, YOU LOSE AGAIN! (3 losses in a row) and IT'S A DRAW.
- PLAY AGAIN starts a new round when both players press it; the first player switches every round
- Restart round (with a confirmation) clears the board for both players
- QUIT asks first, then shows the final score

**Leaving**
- QUIT in the game ends it for both players, with the final score
- The browser's Back button asks before leaving, like the QUIT button
- Refreshing the page doesn't end the game. A player who closes the window and
  doesn't come back within 10 seconds ends the game for everyone

**Optional features**
- **Spectator view:** watch a game with only the room code, in the lobby or during
  the game. Spectators see their own result pop-up and can't place marks
- **Scoreboard:** wins and draws for each player, kept until someone leaves

**Design**
- One color palette in `css/base.css`: yellow = main action, white = secondary,
  green = ready / success, red = errors and leaving
- Roboto font saved in `assets/fonts`
- Hover effects on buttons, character tiles and squares
- Responsive: desktop, tablet (768px), phone (480px), small phone (360px) and
  phones held sideways. No page scrolls

---

## How the servlet is used

The servlet only keeps rooms: a key, the number of players (1 or 2) and a 3×3 board.
So the game uses a few extra rooms that share the room code to save everything else.
For a room with the code `JOY26`:

| Key | What it holds |
|---|---|
| `JOY26` | The round 1 board (also the room the players join) |
| `JOY26-B2`, `JOY26-B3`… | The board after each Play again or Restart |
| `JOY26-NAMES` | The players' names: (0,0) = Player 1, (0,1) = Player 2 |
| `JOY26-PX`, `JOY26-PO` | Each player's character and Ready |
| `JOY26-START` | The host pressed Start game |
| `JOY26-AGAIN2X`, `JOY26-AGAIN2O` | That player pressed Play again after board 2 |
| `JOY26-RESTART2` | Someone restarted board 2 |
| `JOY26-AWAYX`, `JOY26-AWAYO` | That player's window was closed or refreshed |
| `JOY26-BACKX`, `JOY26-BACKO` | That player came back after a refresh |

A yes/no flag (like START) is saved by calling `createGame` twice on its key, so
`check` answers `true`.

Every window asks the servlet for changes once a second.

| What the game does | Servlet address |
|---|---|
| Create a room, join it, raise a flag | `createGame?key=` |
| Place a mark, write a name or a character | `move?key=&tile=&y=&x=` |
| Is the room full? Is a flag up? | `check?key=` |
| Read the board | `board?key=` |
| Leave, remove a room | `reset?key=` |

---

## Folder structure

```
index.html                     The only HTML file: <div id="app"> + main.js
css/
  base.css                     Font, color palette, page basics
  components.css               Buttons, pills, character grid, fields, toasts
  popups.css                   All pop-ups
  home.css                     Landing page
  lobby.css                    Lobby
  game.css                     Game page and board
  responsive.css               Media queries
assets/                        Fonts, characters, mascots, logo, background
js/
  main.js                      Shows the right page (#home, #lobby, #game)
  pages/
    home-page.js               HomePage
    lobby-page.js              LobbyPage
    game-page.js               GamePage
  components/
    modal.js                   Modal: the base pop-up
    confirm-modal.js           ConfirmModal: Quit / Leave / Restart, Game ended, Room closed
    create-room-modal.js       CreateRoomModal
    join-room-modal.js         JoinRoomModal
    spectate-modal.js          SpectateModal
    how-to-play-modal.js       HowToPlayModal
    result-modal.js            ResultModal: win, lose, draw
    spectator-result-modal.js  SpectatorResultModal
    game-board.js              GameBoard: the 9 squares
    game-player-card.js        GamePlayerCard
    lobby-player-card.js       LobbyPlayerCard
    scoreboard.js              Scoreboard
    character-picker.js        CharacterPicker: the 3×3 character grid
    code-boxes.js              CodeBoxes: the 5 room code boxes
    form-field.js              FormField: label + input + error message
    toast.js                   showToast(): short messages at the top
  services/
    api.js                     Requests to the servlet
    game-controller.js         The room and every action (create, join, move, play again, leave…)
    game-sync.js               Checks the servlet every second; refresh and leaving
    storage.js                 Saving to the browser (sessionStorage)
  utils/
    game-logic.js              checkWin(), isBoardFull()
    validation.js              Checks the name and the room code
    helpers.js                 Room code, buttons, copy, small shared functions
    characters.js              The 9 characters and their colors
    icons.js                   SVG icons
```
