// audio.js - Version 0.12.0

/**
 * Manages the loading and playback of all game audio effects.
 */
class GameAudio {
    constructor(settings) {
        this.settings = settings;
        this.audioPath = 'assets/sounds/';
        this.fxCache = {}; // Cache for sound effect Audio objects
        this.loaded = false;

        this.fxToLoad = {
            click: 'click.wav',
            // New sounds to fix the TypeError:
            scoreGain: 'score_gain.wav', // Sound played when score is gained
            lifeLost: 'life_lost.wav',   // Sound played when a life is lost
            
            // Load all combo sounds from 0 to 10
            combo_0: 'combo_0.wav',
            combo_1: 'combo_1.wav',
            combo_2: 'combo_2.wav',
            combo_3: 'combo_3.wav',
            combo_4: 'combo_4.wav',
            combo_5: 'combo_5.wav',
            combo_6: 'combo_6.wav',
            combo_7: 'combo_7.wav',
            combo_8: 'combo_8.wav',
            combo_9: 'combo_9.wav',
            combo_10: 'combo_10.wav',
        };
        
        // NEW: Cache for UI specific sounds (we only need 'click' right now)
        this.uiFxCache = {};

        this.loadAudioEffects();
    }

    /**
     * Loads all defined sound effects into the cache.
     */
    loadAudioEffects() {
        for (const [key, fileName] of Object.entries(this.fxToLoad)) {
            const path = this.audioPath + fileName;
            const audio = new Audio(path);
            
            if (key === 'click') {
                // The 'click' sound is used for both Game FX and UI FX, 
                // but we will cache a separate version for UI to control its volume.
                this.uiFxCache['click'] = audio.cloneNode();
                this.uiFxCache['click'].volume = this.settings.uiVolume / 100; // UI volume
            }

            audio.volume = this.settings.audioVolume / 100; // Game FX volume
            this.fxCache[key] = audio;
        }
        this.loaded = true;
        console.log("GameAudio: Sound effects loaded.");
    }

    /**
     * Updates the volume for all cached Game sound effects based on settings.
     */
    updateVolume() {
        // Game FX Volume
        const volume = this.settings.audioVolume / 100;
        for (const audio of Object.values(this.fxCache)) {
            audio.volume = volume;
        }
        // Music Volume (Assuming you handle music outside this class or in a separate method)
        // If music were handled here: this.musicAudio.volume = this.settings.musicVolume / 100;
    }
    
    /**
     * NEW: Updates the volume for all cached UI sound effects based on settings.
     */
    updateUIVolume() {
        // UI FX Volume
        const volume = this.settings.uiVolume / 100;
        if (this.uiFxCache['click']) {
            this.uiFxCache['click'].volume = volume;
        }
    }

    // ------------------------------------------------------------------
    // --- Public Playback Methods ---
    // ------------------------------------------------------------------
    
    /**
     * Plays a standard click sound (used for board interactions).
     */
    playClick() {
        this.playFx('click');
    }
    
    /**
     * NEW: Plays a UI click sound (used for button presses).
     */
    playUIClick() {
        if (!this.loaded || !this.settings.uiFxOn || !this.uiFxCache['click']) {
            return;
        }
        
        const audio = this.uiFxCache['click'];
        const clone = audio.cloneNode(); 
        clone.volume = this.settings.uiVolume / 100; // Use current UI setting
        clone.currentTime = 0; 
        clone.play().catch(e => console.error(`Audio playback failed for UI click:`, e));
    }


    /**
     * Plays a sound when the player gains score for a correct entry.
     */
    playScoreGain() {
        this.playFx('scoreGain');
    }

    /**
     * Plays a sound when the player loses a life due to an error.
     */
    playLifeLost() {
        this.playFx('lifeLost');
    }

    /**
     * Plays the appropriate combo sound based on the current combo count.
     * Uses the specific combo file (combo_0.wav to combo_10.wav).
     * @param {number} comboCount - The current combo multiplier.
     */
    playCombo(comboCount) {
        let fxKey;

        // Ensure comboCount is within the range [0, 10]
        if (comboCount >= 10) {
            // Use combo_10.wav for 10x and higher combos
            fxKey = 'combo_10';
        } else if (comboCount > 0) {
             // Use specific sound for combos 1 through 9
            fxKey = `combo_${comboCount}`; 
        } else {
            // If combo is 0, play the combo_0.wav (optional, often means 'combo lost')
            fxKey = 'combo_0';
        }

        this.playFx(fxKey);
    }

    // ------------------------------------------------------------------
    // --- Utility Method ---
    // ------------------------------------------------------------------

    /**
     * General function to play a cached sound effect (Game FX).
     * @param {string} key - The key of the sound effect in the fxCache.
     */
    playFx(key) {
        // Use Game FX settings here
        if (!this.loaded || !this.settings.audioFxOn || !this.fxCache[key]) {
            return;
        }

        const audio = this.fxCache[key];
        // Must clone the node to play simultaneous sounds (e.g., rapid clicks or multiple combo events)
        const clone = audio.cloneNode(); 
        clone.volume = this.settings.audioVolume / 100; // Use current Game FX setting
        // The timeOut helps ensure immediate playback
        clone.currentTime = 0; 
        clone.play().catch(e => console.error(`Audio playback failed for ${key}:`, e));
    }
}