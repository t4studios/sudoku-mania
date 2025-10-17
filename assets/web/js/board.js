/**
 * Manages the Sudoku game data, including the board state, validation, 
 * scoring, and combo logic.
 */
class SudokuBoard {
    constructor() {
        this.size = 9; 
        this.board = this.createEmptyBoard();
        this.initialBoard = [];
        this.solutionBoard = [];
        this.selectedCell = null;
        this.mistakes = 0;
        this.lives = 3; 
        this.correctCells = {}; // Stores { 'r,c': number } for correct user-placed cells
        this.score = 0; // Current Score
        this.bestScore = 0; // Best Score
        this.SCORE_PER_CELL = 100; // Base value for a correct cell placement
        this.combo = 0; // Combo counter: 0 means no active streak
        this.completedBlocks = new Set(); // Tracks 'br,bc' keys for completed 3x3 blocks
        this.savedTime = 0; // Placeholder for time when the game is saved
        // New property to track the location of the last incorrect input for canvas drawing
        this.lastMistakeCell = null; 
    }

    /**
     * Creates a 9x9 board initialized with zeros.
     * @returns {number[][]} The empty board array.
     */
    createEmptyBoard() {
        return Array.from({ length: this.size }, () => Array(this.size).fill(0));
    }

    /**
     * Generates a complete, valid Sudoku solution.
     */
    generateSolution() {
        // A complete, valid Sudoku solution
        // In a real game, this would be dynamically generated and solved.
        this.solutionBoard = [
            [5, 3, 4, 6, 7, 8, 9, 1, 2],
            [6, 7, 2, 1, 9, 5, 3, 4, 8],
            [1, 9, 8, 3, 4, 2, 5, 6, 7],
            [8, 5, 9, 7, 6, 1, 4, 2, 3],
            [4, 2, 6, 8, 5, 3, 7, 9, 1],
            [7, 1, 3, 9, 2, 4, 8, 5, 6],
            [9, 6, 1, 5, 3, 7, 2, 8, 4],
            [2, 8, 7, 4, 1, 9, 6, 3, 5],
            [3, 4, 5, 2, 8, 6, 1, 7, 9]
        ];
    }

    /**
     * Sets up a new game by generating a puzzle, clearing states, and loading the best score.
     * @param {string} difficulty - The selected difficulty (e.g., 'Classic').
     */
    generateNewPuzzle(difficulty) {
        this.generateSolution();
        
        // Use difficulty to determine cellsToRemove in the future
        const cellsToRemove = 35; // This keeps it at a fixed "Easy" or "Classic" level for now

        const easyPuzzle = this.solutionBoard.map(row => [...row]);

        let removedCount = 0;
        while (removedCount < cellsToRemove) {
            const r = Math.floor(Math.random() * 9);
            const c = Math.floor(Math.random() * 9);
            
            if (easyPuzzle[r][c] !== 0) {
                easyPuzzle[r][c] = 0;
                removedCount++;
            }
        }

        this.board = easyPuzzle.map(row => [...row]);
        this.initialBoard = easyPuzzle.map(row => [...row]);
        this.selectedCell = null;
        this.mistakes = 0;
        this.lives = 3;
        this.correctCells = {}; 
        this.combo = 0; 
        this.completedBlocks = new Set();
        this.savedTime = 0;
        this.lastMistakeCell = null; // Reset mistake tracker
        
        this.score = 0;
        this.loadBestScore();
    }
    
    // ------------------------------------------------------------------
    // --- Save/Load State Methods (New Functionality) ---
    // ------------------------------------------------------------------

    /**
     * Saves the current game state to local storage.
     * @param {number} gameTime - The current elapsed game time in seconds.
     */
    saveState(gameTime) {
        const state = {
            board: this.board,
            initialBoard: this.initialBoard,
            solutionBoard: this.solutionBoard,
            mistakes: this.mistakes,
            lives: this.lives,
            correctCells: this.correctCells,
            score: this.score,
            combo: this.combo,
            completedBlocks: Array.from(this.completedBlocks), // Convert Set to Array for JSON
            gameTime: gameTime,
            // Do not save lastMistakeCell as it's a transient visual state
        };
        localStorage.setItem('sudokuSavedState', JSON.stringify(state));
        console.log("SudokuBoard: Game state saved.");
    }
    
    /**
     * Loads the game state from local storage.
     * @param {Object} state - The parsed state object from local storage.
     */
    loadState(state) {
        this.board = state.board;
        this.initialBoard = state.initialBoard;
        this.solutionBoard = state.solutionBoard;
        this.mistakes = state.mistakes;
        this.lives = state.lives;
        this.correctCells = state.correctCells;
        this.score = state.score;
        this.combo = state.combo;
        this.completedBlocks = new Set(state.completedBlocks); // Convert Array back to Set
        this.savedTime = state.gameTime || 0; // Restore time
        this.selectedCell = null; 
        this.lastMistakeCell = null; // Clear on load

        this.loadBestScore(); // Ensure best score is loaded as well
        console.log("SudokuBoard: Game state loaded.");
    }

    // ------------------------------------------------------------------
    // --- Scoring and Persistence ---
    // ------------------------------------------------------------------
    
    /**
     * Loads the best score from local storage.
     */
    loadBestScore() {
        const storedScore = localStorage.getItem('sudokuBestScore');
        this.bestScore = storedScore ? parseInt(storedScore) : 0;
    }
    
    /**
     * Saves the current score as the best score if it's higher.
     */
    saveBestScore() {
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('sudokuBestScore', this.bestScore.toString());
        }
    }
    
    /**
     * Checks if the number placement matches the solution.
     * @param {number} row 
     * @param {number} col
     * @param {number} num
     * @returns {boolean} True if the number is correct for the cell.
     */
    isCorrectPlacement(row, col, num) {
        return this.solutionBoard[row][col] === num;
    }

    /**
     * Checks if a 3x3 block has been fully completed by the user.
     * @param {number} row - The row of the cell just placed.
     * @param {number} col - The column of the cell just placed.
     * @returns {boolean} True if a block was just completed.
     */
    checkBlockCompleted(row, col) {
        const blockRow = Math.floor(row / 3);
        const blockCol = Math.floor(col / 3);
        const blockKey = `${blockRow},${blockCol}`;

        if (this.completedBlocks.has(blockKey)) {
            return false; // Already marked as complete
        }

        const startRow = blockRow * 3;
        const startCol = blockCol * 3;

        // Check all 9 cells in the block
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
                // If any cell in the block is still 0, the block is not complete
                if (this.board[startRow + r][startCol + c] === 0) {
                    return false;
                }
            }
        }
        
        // Block is complete
        this.completedBlocks.add(blockKey);
        return true;
    }

    /**
     * Attempts to set a number, handles score, mistake, life, and combo updates.
     * * @param {number} num - The number to place (0 for erase).
     * @returns {{placed: boolean, isCorrect: boolean|null, lostLife: boolean, isCombo: boolean, scoreGained: number}} Result of the action.
     */
    setCellValue(num) {
        if (!this.selectedCell) return { placed: false, isCorrect: null, lostLife: false, isCombo: false, scoreGained: 0 };
        
        const { row, col } = this.selectedCell;
        const cellKey = `${row},${col}`;
        
        // Clear last mistake on any new cell input
        this.lastMistakeCell = null;

        // Prevent modification of initial numbers or already confirmed correct user entries
        if (this.initialBoard[row][col] !== 0 || this.correctCells[cellKey]) {
            return { placed: false, isCorrect: null, lostLife: false, isCombo: false, scoreGained: 0 };
        }

        // Handle Erase (0)
        if (num === 0) {
            this.board[row][col] = 0;
            return { placed: true, isCorrect: null, lostLife: false, isCombo: false, scoreGained: 0 };
        }

        let isCorrect = this.isCorrectPlacement(row, col, num);
        let isCombo = false;
        let scoreGained = 0;
        
        if (isCorrect) {
            // Correct placement
            this.board[row][col] = num;
            this.correctCells[cellKey] = num;
            
            // Increment combo streak (starts at 1 for the first correct move)
            this.combo = this.combo + 1; 
            
            // Calculate score based on combo: Base * Combo Multiplier (or 1 if combo somehow reset below 1)
            const comboMultiplier = Math.max(1, this.combo);
            scoreGained = this.SCORE_PER_CELL * comboMultiplier;
            this.score += scoreGained;
            
            // Check for completed block (3x3)
            isCombo = this.checkBlockCompleted(row, col);
            
            return { placed: true, isCorrect: true, lostLife: false, isCombo: isCombo, scoreGained: scoreGained };
        } else {
            // Incorrect placement: decrement life, count mistake, reset combo
            this.mistakes++;
            this.lives--; 
            this.combo = 0; // Reset combo count to 0
            
            // --- NEW: Track the incorrect cell and value for a visual flash ---
            this.lastMistakeCell = { row, col, num };

            // The cell is temporarily set with the wrong number so the canvas can draw it,
            // but is immediately cleared after the next draw call in main.js
            this.board[row][col] = num;
            
            return { placed: true, isCorrect: false, lostLife: true, isCombo: false, scoreGained: 0 };
        }
    }

    /**
     * Checks if the board is completely filled.
     * @returns {boolean} True if no zeros are on the board.
     */
    isFull() {
        return this.board.every(row => row.every(cell => cell !== 0));
    }
    
    /**
     * Placeholder method (not currently used but available for future features).
     */
    getMissingNumbers() {
        const presentNumbers = new Set();
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.board[r][c] !== 0) {
                    presentNumbers.add(this.board[r][c]);
                }
            }
        }
        
        const missing = [];
        for (let i = 1; i <= 9; i++) {
            if (!presentNumbers.has(i)) {
                missing.push(i);
            }
        }
        return missing;
    }
}