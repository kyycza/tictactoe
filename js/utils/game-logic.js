// game-logic.js — the rules of Tic-Tac-Toe

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

export function createEmptyBoard() {
  return Array(9).fill("");
}

// Returns { winner: "X" or "O", line: [a, b, c] } or null
export function checkWin(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

export function isBoardFull(board) {
  return board.every((tile) => tile !== "");
}

export function isBoardEmpty(board) {
  return board.every((tile) => tile === "");
}

export function otherRole(role) {
  return role === "X" ? "O" : "X";
}

// Square 0–8 to the x / y the servlet expects
export function indexToPosition(index) {
  return { x: index % 3, y: Math.floor(index / 3) };
}
