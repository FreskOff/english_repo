const GameManager = require('./lib/GameManager');
const boardData = require('./data/board');

class GameState {
  constructor(players, roomCode) {
    this.roomCode = roomCode;
    this.players = players; // Array of player objects
    this.board = JSON.parse(JSON.stringify(boardData)); // Deep copy
    this.turnIndex = 0;
    this.logs = [];
    this.started = true;
    this.winner = null;
    this.dice = [1, 1];

    // Initialize properties ownership
    this.board.forEach(tile => {
      if (['PROPERTY', 'RAILROAD', 'UTILITY'].includes(tile.type)) {
        tile.ownerId = null;
        tile.houses = 0; // 5 = hotel
      }
    });
  }

  log(message) {
    const timestamp = new Date().toLocaleTimeString();
    this.logs.unshift(`[${timestamp}] ${message}`);
    // Keep log size manageable
    if (this.logs.length > 50) this.logs.pop();
  }

  getCurrentPlayer() {
    return this.players[this.turnIndex];
  }

  nextTurn() {
    this.turnIndex = (this.turnIndex + 1) % this.players.length;
    // Skip bankrupt players
    let attempts = 0;
    while (this.players[this.turnIndex].money < 0 && attempts < this.players.length) {
      this.turnIndex = (this.turnIndex + 1) % this.players.length;
      attempts++;
    }

    this.log(`It's ${this.getCurrentPlayer().name}'s turn.`);
  }
}

module.exports = GameState;
