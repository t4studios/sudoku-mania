# 🧩 Sudoku Mania: The Digital Zen Master

**Version: 1.0.2 - The Patch Update**
**Release Date: October 17, 2025**

---

## 🌟 Overview: What is Sudoku Mania?

**Sudoku Mania** is not just another number puzzle; it's a meticulously crafted, fully featured digital adaptation of the classic logic game designed for speed, precision, and pure focus. We've stripped away distractions and focused on creating the most responsive and aesthetically pleasing Sudoku experience possible.

Forget the frustrating pencil marks, the crumpled papers, and the tired, grey interfaces. This is Sudoku revitalized, built from the ground up to be a snappy, satisfying, and strategic experience whether you're relaxing with a 'Classic' puzzle or pushing your limits in a 'Hardcore' mode.

### 💡 Core Philosophy: Flow and Feedback

Our primary goal was to achieve **Flow State**. Every feature—from the seamless canvas rendering to the instant audio-visual feedback—is designed to minimize friction between your mind and the grid. You think, you tap, you solve. The game reacts instantly with satisfying combo chains, score indicators, and encouraging audio effects, turning every correct placement into a small victory.

---

## ✨ Features That Set the Mania Apart

### 1. The Dynamic Digital Canvas

The game board is rendered entirely on a Canvas element, providing buttery-smooth performance and infinite scalability.

* **Real-time Conflict Highlighting:** Instantly highlights conflicting numbers in the row, column, and $3\times3$ box the moment you select a cell or a number button.
* **Intuitive Cell Selection:** Easily toggle between cells and select numbers with a single tap or click.
* **Touchscreen Priority:** Optimized with **`mousedown`** and **`touchstart`** handlers for zero input lag on mobile devices, making inputs feel crisp and immediate.

### 2. Deep Game Mechanics & Scoring

Sudoku Mania features robust systems that reward careful play and efficiency.

* **Lives & Mistakes:** Tracked separately. While you can accumulate mistakes, running out of **Lives** is the ultimate fail condition, forcing strategic risk-assessment.
* **Combo System:** Successfully place multiple correct numbers in a row to initiate and build a combo multiplier, significantly boosting your score.
* **Best Score Persistence:** Your top score is saved locally, constantly challenging you to return and shave minutes off your best time and maximize your points.
* **Difficulty Modes (Coming Soon):** Ready for expansion with various difficulty levels, ensuring the challenge never stops.

### 3. Comprehensive Persistence & Quality of Life

* **Game State Saving:** Progress is automatically saved every few seconds and upon every correct move, meaning you can close the browser or app and pick up exactly where you left off via the **"Continue Game"** button on the Home Screen.
* **Settings Overhaul (v1.0.2):** Fine-tune your experience with granular volume controls for **Music**, **Game Audio Effects** (hits, misses, combos), and **UI Effects** (button clicks), allowing for perfect audio balancing.
* **Confirmation Dialogs:** Safeguards against accidental progress loss, requiring confirmation before starting a new game or returning home without saving.

---

## 🛠️ Technical Specifications (The Engine Room)

Sudoku Mania is a pure HTML5/JavaScript/CSS application built for maximum compatibility and minimal footprint.

### 📂 Project Structure

This release incorporates a clean, compartmentalized asset structure:

| Directory | Purpose |
| :--- | :--- |
| `assets/web/css/` | Holds all cascading stylesheet files (e.g., `style.css`). |
| `assets/web/js/` | Holds all core JavaScript logic files (`main.js`, `board.js`, etc.). |
| `assets/fonts/` | Hosts locally served font files, eliminating external API calls. |

### 🎨 Fonts

We rely on carefully selected, clear typography to enhance readability:

* **'Inter'** (Regular): Used for body text and functional statistics.
* **'Plus Jakarta Sans'** (Regular & Bold): Used for primary headings and key information displays, providing a modern, clean aesthetic.

### 💻 Development Notes (v1.0.2)

This patch primarily focused on:

1.  **Code Stability:** Fixed the critical `Uncaught RangeError: Maximum call stack size exceeded` infinite recursion bug in `main.js`.
2.  **Input Responsiveness:** Switched key UI handlers from `click` to `mousedown`/`touchstart` for an instant, non-delayed input experience on touchscreens.
3.  **Asset Migration:** Fully migrated all CSS and JS files into dedicated `assets/web/` subdirectories.

---

## 📝 How to Play

1.  **Start:** Click **"New Game"** from the home screen or **"Continue Game"** to load your last session.
2.  **Select a Cell:** Tap or click an empty cell on the board. The selected cell will be highlighted.
3.  **Select a Number:** Tap or click one of the **Number Buttons (1-9)** on the control panel, or press the corresponding number key on your keyboard.
4.  **Input:** If a cell is selected, the number will be placed.
    * **Correct Placement:** You gain score, the combo increases, and the cell remains highlighted for the next move.
    * **Incorrect Placement:** A mistake is recorded, and a life may be lost. The conflicting numbers will flash with error feedback.
5.  **Clear/Deselect:** Press the **'0'**, **'Delete'**, or **'Backspace'** key to clear the selected cell's input or tap the number button **'0'** (if implemented) or the selected number button again.

**The Goal:** Fill the entire $9\times9$ grid such that every row, every column, and every one of the nine $3\times3$ subgrids contains all of the digits from 1 to 9.

---

## 📞 Support & Contribution

Sudoku Mania is a solo project developed by T4Studio. For support, bug reports, or feature suggestions, please contact the developer through appropriate channels.

**Enjoy the Mania!**

***
_Copyright © 2025 T4Studio. All Rights Reserved._