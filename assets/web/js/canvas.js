/**
 * Handles all drawing on the HTML Canvas.
 */
class SudokuCanvas {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.size = 9; // 9x9 board
        this.cellSize = this.canvas.width / this.size;
    }

    /**
     * Clears the canvas and draws the entire board state.
     * @param {SudokuBoard} board - The game data object.
     * @param {number} selectedNumber - The currently selected number (1-9).
     */
    draw(board, selectedNumber) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw highlights in order: Number Matches -> Mistake -> Neighbor Cells -> Grid -> Numbers -> Selected Cell
        
        // 1. Highlight all cells matching the selected number
        this.drawNumberHighlights(board, selectedNumber); 

        // 2. Highlight the last mistake cell (Goal 2)
        this.drawMistakeHighlight(board.lastMistakeCell);
        
        // 3. Draw neighbor highlights (row/col/box)
        this.drawNeighborHighlights(board.selectedCell);
        
        this.drawGrid();
        this.drawNumbers(board);
        this.drawSelection(board.selectedCell);

        // 4. Clear the mistake tracker after drawing to ensure it only flashes for a single frame
        this._clearLastMistake(board);
    }
    
    /**
     * Clears the lastMistakeCell property on the board after drawing.
     * @param {SudokuBoard} board - The game data object.
     */
    _clearLastMistake(board) {
        if (board.lastMistakeCell) {
            // Immediately set the board cell back to 0 as intended
            board.board[board.lastMistakeCell.row][board.lastMistakeCell.col] = 0;
            // Clear the mistake tracker itself
            board.lastMistakeCell = null;
        }
    }

    /**
     * Highlights the cell where the last incorrect number was placed.
     * @param {Object} lastMistakeCell - { row, col, num } or null.
     */
    drawMistakeHighlight(lastMistakeCell) {
        if (!lastMistakeCell) return;

        const { row, col } = lastMistakeCell;
        this.ctx.fillStyle = 'rgba(244, 67, 54, 0.4)'; // Red/Error shade

        const x = col * this.cellSize;
        const y = row * this.cellSize;
        this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#616161';

        for (let i = 0; i <= this.size; i++) {
            const pos = i * this.cellSize;
            
            this.ctx.lineWidth = (i % 3 === 0) ? 3 : 1;
            
            this.ctx.beginPath();
            this.ctx.moveTo(pos, 0);
            this.ctx.lineTo(pos, this.canvas.height);
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.moveTo(0, pos);
            this.ctx.lineTo(this.canvas.width, pos);
            this.ctx.stroke();
        }
    }
    
    drawNeighborHighlights(selectedCell) {
        if (!selectedCell) return;
        const { row, col } = selectedCell;
        
        this.ctx.fillStyle = 'rgba(63, 81, 181, 0.1)'; 

        this.ctx.fillRect(0, row * this.cellSize, this.canvas.width, this.cellSize);
        this.ctx.fillRect(col * this.cellSize, 0, this.cellSize, this.canvas.height);

        const startRow = Math.floor(row / 3) * 3;
        const startCol = Math.floor(col / 3) * 3;
        
        this.ctx.fillRect(
            startCol * this.cellSize, 
            startRow * this.cellSize, 
            this.cellSize * 3, 
            this.cellSize * 3
        );
    }

    /**
     * Highlights all cells on the board that contain the currently selected number.
     * @param {SudokuBoard} board - The game data object.
     * @param {number} num - The number to highlight (1-9).
     */
    drawNumberHighlights(board, num) {
        if (num === 0) return;
        
        this.ctx.fillStyle = 'rgba(255, 152, 0, 0.2)'; // Using Orange/Accent color shade for distinction

        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (board.board[r][c] === num) {
                    const x = c * this.cellSize;
                    const y = r * this.cellSize;
                    this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
                }
            }
        }
    }

    drawNumbers(board) {
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        // Setting the canvas font to Plus Jakarta Sans
        this.ctx.font = `bold ${this.cellSize * 0.55}px 'Plus Jakarta Sans', sans-serif`;

        const mistakeCell = board.lastMistakeCell;

        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                const num = board.board[r][c];
                if (num === 0) continue;

                const isInitial = board.initialBoard[r][c] !== 0;
                const isCorrectStatic = board.correctCells[`${r},${c}`];
                const isMistake = mistakeCell && mistakeCell.row === r && mistakeCell.col === c; // Check if current cell is the mistake

                const x = c * this.cellSize + this.cellSize / 2;
                const y = r * this.cellSize + this.cellSize / 2;

                if (isInitial) {
                    this.ctx.fillStyle = '#212121'; 
                } else if (isCorrectStatic) {
                    this.ctx.fillStyle = '#3f51b5'; // Static Blue
                } else if (isMistake) {
                    // NEW: Draw the temporary incorrect number in red
                    this.ctx.fillStyle = '#f44336'; // Red
                } else {
                    this.ctx.fillStyle = '#4CAF50'; 
                }
                
                this.ctx.fillText(num.toString(), x, y);
            }
        }
    }

    drawSelection(selectedCell) {
        if (!selectedCell) return;

        const { row, col } = selectedCell;
        const x = col * this.cellSize;
        const y = row * this.cellSize;

        this.ctx.fillStyle = 'rgba(63, 81, 181, 0.4)'; // Primary Blue highlight
        this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
        
        this.ctx.strokeStyle = '#3f51b5'; 
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, this.cellSize, this.cellSize);
    }
    
    getCellCoords(x, y) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;

        const canvasX = (x - rect.left) * scaleX;
        const canvasY = (y - rect.top) * scaleY;

        const col = Math.floor(canvasX / this.cellSize);
        const row = Math.floor(canvasY / this.cellSize);

        if (row >= 0 && row < this.size && col >= 0 && col < this.size) {
            return { row, col };
        }
        return null;
    }
}