// main.js - Version 1.0.1

let board;
let canvasRenderer;
let gameAudio; // Global audio manager
let selectedNumber = 0; 
let gameTimeSeconds = 0;
let timerInterval;
let resizeTimeout; 
const VERSION = "1.0.1"; // *** UPDATED VERSION NUMBER ***

// Game State Management
let isGameInProgress = false;

// Settings State (Default values)
let settings = {
    musicOn: true,
    audioFxOn: true, // Game Audio Effects
    uiFxOn: true, // NEW: UI Audio Effects
    musicVolume: 50,
    audioVolume: 75, // Game Audio Volume
    uiVolume: 75, // NEW: UI Audio Volume
    difficulty: "Classic" 
};


// ----------------------------------------------------------------------
// --- Utility Functions for Encrypted Console Data ---
// ----------------------------------------------------------------------

/**
 * Formats and Encodes game stats data using Base64 encoding for console logging.
 * @returns {string} The Base64 encoded game data string.
 */
function encodeGameData() {
    const stats = {
        score: board.score,
        lives: board.lives,
        mistakes: board.mistakes,
        combo: board.combo,
        time: formatTime(gameTimeSeconds),
        version: VERSION,
        difficulty: settings.difficulty
    };
    
    const dataString = 
`
// -- ENCRYPTED GAME STATS --
// Score:     ${stats.score}
// Lives:     ${stats.lives}
// Mistakes:  ${stats.mistakes}
// Combo:     ${stats.combo}
// Time:      ${stats.time}
// Version:   ${stats.version}
// Diff:      ${stats.difficulty}
// --------------------------
`;
    
    // Base64 encode and then URI encode for a "url type" look
    const encoded = btoa(dataString);
    const urlEncoded = encodeURIComponent(encoded);
    
    return urlEncoded;
}

/**
 * Logs the encrypted game data to the console.
 */
// Added a static variable to only log the header once.
let hasLoggedEncryptedHeader = false;
function logEncryptedStats() {
    const encodedData = encodeGameData();
    
    // Only log the header text once on the first call
    if (!hasLoggedEncryptedHeader) {
        console.log("-----------------------------------------");
        console.log(`[Encrypted Stats Data] (Updates per move/second):`);
        hasLoggedEncryptedHeader = true;
    }
    
    // We log the current state on a single line for easy copying
    console.log(encodedData);
}

/**
 * Calls the board's saveState method to persist the game.
 * We save less frequently than logging stats to reduce I/O overhead.
 */
function saveGameProgress() {
    // Only save if a game is actually in progress
    if (isGameInProgress && board) {
        board.saveState(gameTimeSeconds);
    }
}

/**
 * Helper function to detect touch-enabled devices.
 */
function isTouchDevice() {
    return ('ontouchstart' in window) || 
           (navigator.maxTouchPoints > 0) || 
           (navigator.msMaxTouchPoints > 0);
}


// ----------------------------------------------------------------------
// --- Initialization and Loading Screen Control ---
// ----------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
    // Initial console output
    console.log(`Powered by T4 STUDIO -- Version ${VERSION}`);
    
    // Update the visual version text
    const versionElement = document.getElementById('version-text');
    if (versionElement) {
        versionElement.textContent = `Powered by T4 STUDIO -- Version ${VERSION}`;
    }
    
    loadSettings();
    setupUIEventHandlers(); // Sets up listeners for settings (which exist before GameAudio)
});

window.onload = () => {
    // Hide loading screen and show Home Screen
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) loadingOverlay.classList.remove('active');
    
    const homeOverlay = document.getElementById('home-screen-overlay');
    if (homeOverlay) homeOverlay.classList.add('active');
    
    // Initialize required external objects
    board = new SudokuBoard();
    canvasRenderer = new SudokuCanvas('sudokuCanvas');
    // Instantiate GameAudio and pass the settings object
    gameAudio = new GameAudio(settings); 

    // --- Responsive Setup ---
    const canvas = canvasRenderer.canvas;
    const canvasContainer = canvas ? canvas.parentElement : null;
    let resizeTarget = document.getElementById('board-section');

    if (!resizeTarget) {
        console.error("Board section element not found. Falling back to direct canvas parent for ResizeObserver.");
        resizeTarget = canvasContainer; 
    }

    // Initial resize and start listening
    resizeCanvas(); 
    window.onresize = () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(resizeCanvas, 50); 
    };
    
    if (resizeTarget) {
        new ResizeObserver(resizeCanvas).observe(resizeTarget);
    } else {
        console.error("No valid element found for ResizeObserver. Resizing will only occur on window.onresize.");
    }

    setupActionButtons();
    setupCanvasInput();
    setupKeyboardInput();
    updateHomeButtons();
};

/**
 * Sets up listeners for all new UI elements (Home, Settings, End Screen).
 * NOTE: The general button click handler for UI audio is added in setupActionButtons().
 */
function setupUIEventHandlers() {
    // Home Screen Handlers 
    document.getElementById('home-new-game-btn')?.addEventListener('click', () => {
        hideHomeScreen();
        startGame(true); // True to force new puzzle
    });
    document.getElementById('home-continue-btn')?.addEventListener('click', () => {
        hideHomeScreen();
        startGame(false); // False to attempt to load saved game
    });
    document.getElementById('home-settings-btn')?.addEventListener('click', showSettings);

    // Settings Screen Handlers
    document.getElementById('settings-close-btn')?.addEventListener('click', hideSettings);
    
    // --- Music Toggle & Volume Control ---
    const musicToggle = document.getElementById('music-toggle');
    const musicVolumeSlider = document.getElementById('music-volume');
    const musicVolumeGroup = musicVolumeSlider?.closest('.volume-group'); 
    
    if (musicToggle && musicVolumeGroup) { 
        // Music switch logic: Enables/disables the music volume group
        musicToggle.addEventListener('change', () => {
            settings.musicOn = musicToggle.checked;
            musicVolumeGroup.classList.toggle('disabled', !settings.musicOn);
            saveSettings();
            if (gameAudio) gameAudio.updateVolume(); 
        });
    }

    if (musicVolumeSlider) {
        musicVolumeSlider.addEventListener('input', (e) => {
            settings.musicVolume = parseInt(e.target.value);
            saveSettings();
            if (gameAudio) gameAudio.updateVolume(); 
        });
    }
    
    // --- Audio FX Toggle & Volume Control (Game FX) ---
    const audioFxToggle = document.getElementById('audio-fx-toggle');
    const audioVolumeSlider = document.getElementById('audio-volume');
    const audioVolumeGroup = audioVolumeSlider?.closest('.volume-group');
    
    if (audioFxToggle && audioVolumeGroup) { 
        // Game Audio FX switch logic
        audioFxToggle.addEventListener('change', () => {
            settings.audioFxOn = audioFxToggle.checked;
            audioVolumeGroup.classList.toggle('disabled', !settings.audioFxOn);
            saveSettings();
            if (gameAudio) gameAudio.updateVolume(); 
        });
    }

    if (audioVolumeSlider) {
        audioVolumeSlider.addEventListener('input', (e) => {
            settings.audioVolume = parseInt(e.target.value);
            saveSettings();
            if (gameAudio) gameAudio.updateVolume(); 
        });
    }
    
    // --- UI FX Toggle & Volume Control ---
    const uiFxToggle = document.getElementById('ui-fx-toggle');
    const uiVolumeSlider = document.getElementById('ui-volume');
    const uiVolumeGroup = uiVolumeSlider?.closest('.volume-group');
    
    if (uiFxToggle && uiVolumeGroup) { 
        // UI Audio FX switch logic
        uiFxToggle.addEventListener('change', () => {
            settings.uiFxOn = uiFxToggle.checked;
            uiVolumeGroup.classList.toggle('disabled', !settings.uiFxOn);
            saveSettings();
            // Call the correct update volume method for UI audio
            if (gameAudio) gameAudio.updateUIVolume(); 
        });
    }

    if (uiVolumeSlider) {
        uiVolumeSlider.addEventListener('input', (e) => {
            settings.uiVolume = parseInt(e.target.value);
            saveSettings();
            // Call the correct update volume method for UI audio
            if (gameAudio) gameAudio.updateUIVolume(); 
        });
    }

    // In-Game Settings Button
    document.getElementById('game-settings-btn')?.addEventListener('click', showSettings);
    
    // In-Game Home Button (Confirmation Logic)
    document.getElementById('game-home-btn')?.addEventListener('click', showHomeConfirmDialog);

    // Home Confirmation Dialog Handlers
    document.getElementById('confirm-save-home-btn')?.addEventListener('click', () => {
        hideHomeConfirmDialog();
        saveGameProgress();
        returnToHome();
    });
    document.getElementById('confirm-exit-home-btn')?.addEventListener('click', () => {
        hideHomeConfirmDialog();
        returnToHome();
    });
    document.getElementById('confirm-cancel-btn')?.addEventListener('click', hideHomeConfirmDialog);
    
    // NEW GAME Confirmation Dialog Handlers
    document.getElementById('confirm-new-game-btn')?.addEventListener('click', () => {
        hideNewGameConfirmDialog();
        startGame(true); // Confirmed, start new game
    });
    document.getElementById('new-game-cancel-btn')?.addEventListener('click', hideNewGameConfirmDialog);


    // Stage End Screen Handlers
    document.getElementById('end-new-game-btn')?.addEventListener('click', () => {
        closeStageEndScreen();
        startGame(true); // Force new game
    });
    document.getElementById('end-return-home-btn')?.addEventListener('click', () => {
        closeStageEndScreen();
        showHomeScreen();
    });
}


// ----------------------------------------------------------------------
// --- Screen Flow Logic ---
// ----------------------------------------------------------------------

function showHomeScreen() {
    document.getElementById('app-container')?.classList.add('hidden-content');
    document.getElementById('home-screen-overlay')?.classList.add('active');
    updateHomeButtons();
}

function hideHomeScreen() {
    document.getElementById('home-screen-overlay')?.classList.remove('active');
    document.getElementById('app-container')?.classList.remove('hidden-content');
}

function showSettings() {
    document.getElementById('settings-overlay')?.classList.add('active');
    // Play UI click sound when opening settings
    if (gameAudio && settings.uiFxOn) gameAudio.playUIClick();
}

function hideSettings() {
    document.getElementById('settings-overlay')?.classList.remove('active');
    // Play UI click sound when closing settings
    if (gameAudio && settings.uiFxOn) gameAudio.playUIClick();
}

/**
 * Shows the Home/Save confirmation dialog.
 */
function showHomeConfirmDialog() {
    if (isGameInProgress) {
        document.getElementById('home-confirm-overlay')?.classList.add('active');
        stopTimer(); 
    } else {
        // If no game is running, just return to home
        returnToHome(); 
    }
}

function hideHomeConfirmDialog() {
    document.getElementById('home-confirm-overlay')?.classList.remove('active');
    // Restart timer if the game was in progress before showing the dialog
    if (isGameInProgress) startTimer();
}

/**
 * Shows the New Game confirmation dialog.
 */
function showNewGameConfirmDialog() {
    if (isGameInProgress) {
        document.getElementById('new-game-confirm-overlay')?.classList.add('active');
        stopTimer(); 
    } else {
        // If no game is running, start a new one directly
        startGame(true); 
    }
}

function hideNewGameConfirmDialog() {
    document.getElementById('new-game-confirm-overlay')?.classList.remove('active');
    // Restart timer if the game was in progress before showing the dialog
    if (isGameInProgress) startTimer();
}


/**
 * Handles the logic for the in-game 'Home' button.
 */
function returnToHome() {
    stopTimer();
    isGameInProgress = false;
    showHomeScreen();
}

/**
 * Checks for a saved game state and toggles the 'Continue Game' button visibility.
 */
function updateHomeButtons() {
    // Check for a saved game state
    const savedGameExists = localStorage.getItem('sudokuSavedState'); 
    
    const continueBtn = document.getElementById('home-continue-btn');
    if (continueBtn) {
        if (savedGameExists) {
            // Show the button
            continueBtn.classList.remove('hidden-content');
        } else {
            // Hide the button
            continueBtn.classList.add('hidden-content');
        }
    }
}

/**
 * Starts or continues the game.
 * @param {boolean} forceNew - If true, ignores saved state and generates new puzzle.
 */
function startGame(forceNew) {
    if (forceNew) {
        board.generateNewPuzzle(settings.difficulty);
        gameTimeSeconds = 0; // Reset timer for new game
        console.log(`Starting New Sudoku game (${settings.difficulty})!`);
        // Remove saved state when starting a new game
        localStorage.removeItem('sudokuSavedState');
    } else {
        // --- LOGIC FOR LOADING GAME STATE ---
        const savedState = localStorage.getItem('sudokuSavedState');
        if (savedState) {
            try {
                const parsedState = JSON.parse(savedState);
                board.loadState(parsedState);
                // Set the global timer variable from the loaded board state
                gameTimeSeconds = board.savedTime; 
                console.log(`Continuing Saved Sudoku game! Time: ${formatTime(gameTimeSeconds)}`);
            } catch (e) {
                console.error("Failed to load saved game state:", e);
                // Fallback to new game if load fails
                board.generateNewPuzzle(settings.difficulty);
                gameTimeSeconds = 0;
                localStorage.removeItem('sudokuSavedState'); 
                console.log(`Starting New Sudoku game (Load failed, starting new)!`);
            }
        } else {
            // Fallback if 'Continue' button was somehow pressed without a saved state
            board.generateNewPuzzle(settings.difficulty);
            gameTimeSeconds = 0;
            console.log(`Starting New Sudoku game (No saved state found)!`);
        }
    }

    board.selectedCell = null; 
    
    selectNumber(0); 
    updateNumberButtons(); 
    canvasRenderer.draw(board, selectedNumber); 
    updateInfoDisplay();
    startTimer(); 
    isGameInProgress = true;
}

function closeStageEndScreen() {
    const overlay = document.getElementById('stage-end-overlay');
    const card = document.getElementById('end-stage-card');
    
    const canvas = document.getElementById('sudokuCanvas');
    if (canvas) canvas.style.pointerEvents = 'auto';

    if (!card || !overlay) return;

    // Start the 'hide' animation
    card.classList.remove('show');
    card.classList.add('hide'); 

    // Wait for the slide-out-fade animation to complete
    const handler = function() {
        if (card.classList.contains('hide')) {
            overlay.classList.remove('active'); 
            card.classList.remove('hide'); 
            card.removeEventListener('animationend', handler);
        }
    };
    card.addEventListener('animationend', handler);

    // Fallback safety
    setTimeout(() => {
        if (overlay.classList.contains('active')) {
            overlay.classList.remove('active');
            card.classList.remove('hide');
            card.removeEventListener('animationend', handler); // Clean up fallback
        }
    }, 500);
}


// ----------------------------------------------------------------------
// --- Settings Management ---
// ----------------------------------------------------------------------

function loadSettings() {
    const storedSettings = localStorage.getItem('sudokuSettings');
    if (storedSettings) {
        settings = { ...settings, ...JSON.parse(storedSettings) };
    }
    
    // Apply loaded settings to UI
    const musicToggle = document.getElementById('music-toggle');
    const audioFxToggle = document.getElementById('audio-fx-toggle');
    const uiFxToggle = document.getElementById('ui-fx-toggle'); // NEW
    
    const musicVolumeSlider = document.getElementById('music-volume');
    const audioVolumeSlider = document.getElementById('audio-volume');
    const uiVolumeSlider = document.getElementById('ui-volume'); // NEW
    
    const difficultyDisplay = document.getElementById('difficulty-display');

    if (musicToggle) musicToggle.checked = settings.musicOn;
    if (audioFxToggle) audioFxToggle.checked = settings.audioFxOn;
    if (uiFxToggle) uiFxToggle.checked = settings.uiFxOn; // NEW
    
    if (musicVolumeSlider) musicVolumeSlider.value = settings.musicVolume;
    if (audioVolumeSlider) audioVolumeSlider.value = settings.audioVolume;
    if (uiVolumeSlider) uiVolumeSlider.value = settings.uiVolume; // NEW
    
    if (difficultyDisplay) difficultyDisplay.textContent = settings.difficulty;
    
    // Disable volume sliders if off
    const musicVolumeGroup = musicVolumeSlider?.closest('.volume-group');
    if (musicVolumeGroup) musicVolumeGroup.classList.toggle('disabled', !settings.musicOn);
    
    const audioVolumeGroup = audioVolumeSlider?.closest('.volume-group');
    if (audioVolumeGroup) audioVolumeGroup.classList.toggle('disabled', !settings.audioFxOn);
    
    const uiVolumeGroup = uiVolumeSlider?.closest('.volume-group'); // NEW
    if (uiVolumeGroup) uiVolumeGroup.classList.toggle('disabled', !settings.uiFxOn); // NEW
}

function saveSettings() {
    localStorage.setItem('sudokuSettings', JSON.stringify(settings));
    // Re-apply difficulty display in case future settings allow changing it
    const difficultyDisplay = document.getElementById('difficulty-display');
    if (difficultyDisplay) difficultyDisplay.textContent = settings.difficulty;
}


// ----------------------------------------------------------------------
// --- Canvas Resize Logic (Unchanged) ---
// ----------------------------------------------------------------------

function resizeCanvas() {
    if (!canvasRenderer || !canvasRenderer.canvas) return;

    const canvas = canvasRenderer.canvas;
    
    const boardSection = document.getElementById('board-section') || canvas.parentElement;
    if (!boardSection) return; 

    let size;
    
    const appContainer = document.getElementById('app-container');
    const isPortraitMode = appContainer ? (window.getComputedStyle(appContainer).flexDirection === 'column') : false;
    
    if (isPortraitMode) {
        size = boardSection.clientWidth; 
    } else {
        size = Math.min(boardSection.clientWidth, boardSection.clientHeight); 
    }
    
    if (size > 0) {
        canvas.width = size;
        canvas.height = size;
        
        canvas.style.width = size + 'px';
        canvas.style.height = size + 'px';

        canvasRenderer.cellSize = canvas.width / canvasRenderer.size;

        if (board) {
            canvasRenderer.draw(board, selectedNumber);
        }
    }
}


// ----------------------------------------------------------------------
// --- Timer Management (Unchanged) ---
// ----------------------------------------------------------------------

function startTimer() {
    clearInterval(timerInterval); 
    
    // gameTimeSeconds is now initialized from board.savedTime in startGame()
    updateTimerDisplay(); 
    
    // Save game state every 10 seconds (in addition to saving on move)
    const SAVE_INTERVAL = 10000; // 10 seconds in milliseconds

    timerInterval = setInterval(() => {
        gameTimeSeconds++;
        updateTimerDisplay();
        logEncryptedStats(); // Update stats every second
        
        // Save state every 10 seconds to catch passive time progress
        if (gameTimeSeconds % 10 === 0) {
            saveGameProgress(); 
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
}

function formatTime(totalSeconds) {
    const min = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const sec = String(totalSeconds % 60).padStart(2, '0');
    return `${min}:${sec}`;
}

function updateTimerDisplay() {
    const timerElement = document.getElementById('timer');
    if (timerElement) timerElement.textContent = formatTime(gameTimeSeconds);
}


// ----------------------------------------------------------------------
// --- Display and Game Flow Management ---
// ----------------------------------------------------------------------

function updateInfoDisplay() {
    if (!board) return;
    
    const mistakesCount = document.getElementById('mistakes-count');
    const livesCount = document.getElementById('lives-count');
    const currentScore = document.getElementById('current-score');
    const bestScore = document.getElementById('best-score');

    if (mistakesCount) mistakesCount.textContent = board.mistakes;
    if (livesCount) livesCount.textContent = board.lives;
    if (currentScore) currentScore.textContent = board.score;
    
    // Check if bestScore is available in localStorage and update the display
    const storedBestScore = localStorage.getItem('sudokuBestScore');
    if (bestScore) bestScore.textContent = storedBestScore ? storedBestScore : 0; // Line 624
    
    // Check for game over condition
    if (board.lives <= 0 && isGameInProgress) {
        stopTimer();
        board.saveBestScore(); 
        
        // **FIX for Uncaught RangeError: Maximum call stack size exceeded**
        // Removed the recursive call updateInfoDisplay() here.
        
        showStageEndScreen(false);
        isGameInProgress = false;
        // Final log of failed state
        logEncryptedStats(); 
        // Remove saved state on failure
        localStorage.removeItem('sudokuSavedState');
        return; 
    }
}

/**
 * Shows the stage end overlay with results (Stage Completed / Failed).
 * @param {boolean} success - True for completion, false for failure.
 */
function showStageEndScreen(success) {
    const overlay = document.getElementById('stage-end-overlay');
    const card = document.getElementById('end-stage-card');
    const title = document.getElementById('end-stage-title');

    if (!card || !overlay) return;

    card.classList.remove('complete', 'failed', 'hide'); 
    
    if (success) {
        if (title) title.textContent = 'Stage Completed! 🤩';
        card.classList.add('complete');
    } else {
        if (title) title.textContent = 'Stage Failed!'; 
        card.classList.add('failed');
    }
    
    document.getElementById('end-time').textContent = formatTime(gameTimeSeconds);
    document.getElementById('end-score').textContent = board.score;

    // Show overlay and trigger bounce-in animation
    overlay.classList.add('active');
    card.classList.add('show');
    
    document.getElementById('sudokuCanvas').style.pointerEvents = 'none';
    
    // Play UI click sound when opening end screen
    if (gameAudio && settings.uiFxOn) gameAudio.playUIClick();
}


// ----------------------------------------------------------------------
// --- Animation Feedback (Unchanged logic) ---
// ----------------------------------------------------------------------

function animateScoreFeedback(value) {
    // Only play audio if enabled
    if (settings.audioFxOn && gameAudio) gameAudio.playScoreGain(); 

    const container = document.getElementById('score-feedback-container');
    if (!container) return;

    const message = document.createElement('div');
    message.className = 'feedback-message';
    message.textContent = `+${value}`;
    
    container.appendChild(message);
    
    message.classList.add('score-feedback-message-animate');

    message.addEventListener('animationend', () => {
        if (container.contains(message)) {
            container.removeChild(message);
        }
    });
}

function animateLivesFeedback(value) {
    // Only play audio if enabled
    if (settings.audioFxOn && gameAudio) gameAudio.playLifeLost(); 

    const container = document.getElementById('lives-feedback-container');
    if (!container) return;

    const message = document.createElement('div');
    message.className = 'feedback-message';
    message.textContent = `${value}`;
    
    container.appendChild(message);
    
    message.classList.add('lives-feedback-message-animate');

    message.addEventListener('animationend', () => {
        if (container.contains(message)) {
            container.removeChild(message);
        }
    });
}

function animateComboFeedback(combo) {
    const scoreContainer = document.querySelector('.timer-stat-container');
    if (!scoreContainer) return;
    
    // Play audio only if enabled
    if (settings.audioFxOn && gameAudio) gameAudio.playCombo(combo);

    const message = document.createElement('div');
    message.className = 'combo-message';
    
    if (combo === 1) {
        message.textContent = `Combo!`;
    } else {
        message.textContent = `Combo x${combo}`;
    }
    
    scoreContainer.appendChild(message);
    
    message.addEventListener('animationend', () => {
        if (scoreContainer.contains(message)) {
            scoreContainer.removeChild(message);
        }
    });
}

// ----------------------------------------------------------------------
// --- Input and Selection Logic ---
// ----------------------------------------------------------------------

function updateNumberButtons() {
    const numberButtonsDiv = document.getElementById('number-buttons-grid');
    if (!numberButtonsDiv) return;

    numberButtonsDiv.innerHTML = ''; 
    
    for (let i = 1; i <= 9; i++) {
        const button = document.createElement('button');
        button.className = 'number-button';
        button.textContent = i;
        button.dataset.value = i;
        
        // Use a single click handler for number buttons (always safe)
        button.addEventListener('click', () => {
            // Play UI click sound for the number buttons
            if (gameAudio && settings.uiFxOn) gameAudio.playUIClick();
            
            selectNumber(i);
            if (board.selectedCell) {
                handleCellInput(i);
            }
        });

        numberButtonsDiv.appendChild(button);
    }
    
    selectNumber(selectedNumber);
}

function selectNumber(num) {
    selectedNumber = num;
    
    document.querySelectorAll('#number-buttons-grid .number-button').forEach(btn => {
        btn.classList.remove('selected');
        if (parseInt(btn.dataset.value) === num) {
            btn.classList.add('selected');
        }
    });

    if (board && canvasRenderer) {
        canvasRenderer.draw(board, selectedNumber);
    }
}

/**
 * Attaches click handler to all primary action buttons and adds the UI sound.
 */
function setupActionButtons() {
    
    // --- New Game Button Logic ---
    // Change to show confirmation dialog if a game is active
    document.getElementById('new-game-btn')?.addEventListener('click', () => {
        showNewGameConfirmDialog();
    });

    // --- Add UI Click Handler to all necessary buttons ---
    // Get all buttons that should have the UI click sound
    const uiButtons = [
        document.getElementById('home-continue-btn'),
        document.getElementById('home-new-game-btn'),
        document.getElementById('home-settings-btn'),
        document.getElementById('settings-close-btn'),
        document.getElementById('new-game-btn'), // Now triggers dialog, still needs sound
        document.getElementById('game-settings-btn'),
        document.getElementById('game-home-btn'), // Dedicated Home button
        document.getElementById('end-new-game-btn'),
        document.getElementById('end-return-home-btn'),
        document.getElementById('confirm-save-home-btn'), 
        document.getElementById('confirm-exit-home-btn'),
        document.getElementById('confirm-cancel-btn'),
        document.getElementById('confirm-new-game-btn'), // Confirmation buttons
        document.getElementById('new-game-cancel-btn'),  // Confirmation buttons
        // Toggles in settings, since they act like buttons
        document.getElementById('music-toggle'),
        document.getElementById('audio-fx-toggle'),
        document.getElementById('ui-fx-toggle'),
    ].filter(el => el != null); // Filter out any null elements

    uiButtons.forEach(btn => {
        // We ensure a single UI click sound is attached to each button
        // We check for the element's ID to prevent double-attaching if the element has other handlers
        if (!btn.hasAttribute('data-ui-sound-attached')) {
            // **FIX for smoother touchscreen input:** Use 'mousedown' event for instant feedback.
            btn.addEventListener('mousedown', (e) => {
                // Prevent default on touchstart if we were using it, but with mousedown, it's safer
                // to just play the sound immediately.
                if (gameAudio && settings.uiFxOn) gameAudio.playUIClick();
            });
            btn.setAttribute('data-ui-sound-attached', 'true');
        }
    });
}

function setupKeyboardInput() {
    document.addEventListener('keydown', (event) => {
        const stageEndOverlay = document.getElementById('stage-end-overlay');
        const homeConfirmOverlay = document.getElementById('home-confirm-overlay');
        const newGameConfirmOverlay = document.getElementById('new-game-confirm-overlay');
        
        // Prevent key input when any overlay is active
        if (stageEndOverlay?.classList.contains('active') || 
            homeConfirmOverlay?.classList.contains('active') ||
            newGameConfirmOverlay?.classList.contains('active') ||
            !isGameInProgress) {
            return;
        }
        
        const key = event.key;
        
        const num = parseInt(key);
        if (num >= 1 && num <= 9) {
            // Play UI click sound for keyboard input
            if (gameAudio && settings.uiFxOn) gameAudio.playUIClick(); 
            
            selectNumber(num);
            if (board.selectedCell) {
                handleCellInput(num);
            }
            event.preventDefault(); 
        } 
        else if (key === 'Delete' || key === 'Backspace' || key === '0') {
            // Play UI click sound for keyboard clear input
            if (gameAudio && settings.uiFxOn) gameAudio.playUIClick();
            
            selectNumber(0);
            if (board.selectedCell) {
                handleCellInput(0);
            }
            event.preventDefault();
        }
    });
}

/**
 * Handles input on the canvas, using only one event type (click or touchstart)
 * to prevent double-clicking issues.
 */
function setupCanvasInput() {
    if (!canvasRenderer || !canvasRenderer.canvas) return;

    const canvas = canvasRenderer.canvas;
    
    // **FIX for smoother touchscreen input:** Use 'mousedown' for instant click response
    // If it's a touch device, we'll use 'touchstart' and prevent default to block the synthetic click.
    const inputEventType = isTouchDevice() ? 'touchstart' : 'mousedown'; 

    const handleInput = (event) => {
        // Prevent default on touch events (to prevent the synthetic click event)
        if (event.type.startsWith('touch')) {
            event.preventDefault(); 
        }
        
        const homeConfirmOverlay = document.getElementById('home-confirm-overlay');
        const newGameConfirmOverlay = document.getElementById('new-game-confirm-overlay');

        // Block canvas interaction if a confirmation dialog is visible
        if (homeConfirmOverlay?.classList.contains('active') ||
            newGameConfirmOverlay?.classList.contains('active') ||
            !isGameInProgress) {
            return;
        }

        // Get coordinates based on event type
        const clientX = event.clientX || (event.changedTouches?.[0]?.clientX);
        const clientY = event.clientY || (event.changedTouches?.[0]?.clientY);
        
        if (clientX === undefined || clientY === undefined) return; 

        const cell = canvasRenderer.getCellCoords(clientX, clientY);
        
        if (cell) {
            handleCellSelection(cell);
            // Play a distinct game audio click for cell selection on the board
            if (gameAudio && settings.audioFxOn) gameAudio.playClick(); 
            
            if (selectedNumber !== 0) {
                 handleCellInput(selectedNumber);
            }
        }
    };

    // Attach only the appropriate event listener
    canvas.addEventListener(inputEventType, handleInput);
    
    // Cleanup/Debugging log
    console.log(`Canvas input set to: ${inputEventType}`);
}

function handleCellSelection(cell) {
    // If selecting the *same* cell, deselect the number
    if (board.selectedCell && board.selectedCell.row === cell.row && board.selectedCell.col === cell.col) {
        // Deselect the cell if it's the same one clicked (toggle behavior)
        board.selectedCell = null; 
        selectNumber(0);
    } else if (board.selectedCell && (board.selectedCell.row !== cell.row || board.selectedCell.col !== cell.col)) {
        // If selecting a *different* cell, keep the selected number
        // No action needed here, just ensures selectNumber(0) is skipped
    }
    
    // Update the selected cell to the new cell
    board.selectedCell = cell;

    canvasRenderer.draw(board, selectedNumber);
    selectNumber(selectedNumber); 
}

function handleCellInput(num) {
    if (!board.selectedCell) return;
    
    const result = board.setCellValue(num);

    if (result.placed) {
        // Game click sound is handled in handleCellSelection/setupCanvasInput, 
        // so we only need to handle the unique result sounds here.

        if (result.lostLife) {
            animateLivesFeedback(-1);
        }
        
        if (result.isCorrect) {
            animateScoreFeedback(result.scoreGained); 
            
            if (board.combo > 0) {
                animateComboFeedback(board.combo); 
            }
            
            if (result.isCombo) {
                console.log("3x3 Block Completed!");
            }

            board.selectedCell = null; 
            selectNumber(0); 
            
            // --- PERSISTENCE UPDATE: Save state immediately after a correct placement ---
            saveGameProgress(); 
        }
        
        canvasRenderer.draw(board, selectedNumber); 
        updateInfoDisplay();
        
        // Update the encrypted console data after every move
        logEncryptedStats(); 

        if (board.isFull()) {
            const isSolved = board.board.every((row, r) => row.every((val, c) => val === board.solutionBoard[r][c]));
            if (isSolved) {
                 stopTimer(); 
                 board.saveBestScore(); 
                 updateInfoDisplay();
                 showStageEndScreen(true);
                 isGameInProgress = false;
                 // Final log of completed state
                 logEncryptedStats();
                 // Remove saved state on completion
                 localStorage.removeItem('sudokuSavedState');
            }
        }
    } else if (num !== 0 && board.initialBoard[board.selectedCell.row][board.selectedCell.col] !== 0) {
          console.log("Cannot change fixed starting number.");
    }
}