/**
 * MenuSystem - Handles menu UI and interactions
 */
import { GameStates } from '../core/StateManager.js';

export class MenuSystem {
    constructor(eventSystem, stateManager, storageSystem, audioSystem = null, scoreManager = null) {
        this.eventSystem = eventSystem;
        this.stateManager = stateManager;
        this.storageSystem = storageSystem;
        this.audioSystem = audioSystem;
        this.scoreManager = scoreManager;
        
        this.currentMenu = null;
        this.isTransitioning = false;
        
        this.initializeMenuElements();
        this.setupEventListeners();
    }
    
    /**
     * Initialize menu DOM elements
     */
    initializeMenuElements() {
        this.elements = {
            // Overlays
            menuOverlay: document.getElementById('menuOverlay'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            highScoresOverlay: document.getElementById('highScoresOverlay'),
            settingsOverlay: document.getElementById('settingsOverlay'),
            
            // Main menu buttons
            startGameBtn: document.getElementById('startGameBtn'),
            continueGameBtn: document.getElementById('continueGameBtn'),
            highScoresBtn: document.getElementById('highScoresBtn'),
            settingsBtn: document.getElementById('settingsBtn'),
            
            // Pause menu buttons
            resumeBtn: document.getElementById('resumeBtn'),
            quitBtn: document.getElementById('quitBtn'),
            
            // Game over elements
            gameOverStats: document.getElementById('gameOverStats'),
            finalScore: document.getElementById('finalScore'),
            finalLevel: document.getElementById('finalLevel'),
            finalTime: document.getElementById('finalTime'),
            playAgainBtn: document.getElementById('playAgainBtn'),
            mainMenuBtn: document.getElementById('mainMenuBtn'),
            
            // High scores
            highScoresList: document.getElementById('highScoresList'),
            backToMenuBtn: document.getElementById('backToMenuBtn'),
            
            // Settings
            soundToggle: document.getElementById('soundToggle'),
            musicToggle: document.getElementById('musicToggle'),
            difficultySelect: document.getElementById('difficultySelect'),
            backFromSettingsBtn: document.getElementById('backFromSettingsBtn')
        };
        
        // Check if we're in a test environment (no DOM elements)
        this.isTestEnvironment = !this.elements.menuOverlay;
    }
    
    /**
     * Setup event listeners for menu interactions
     */
    setupEventListeners() {
        // Skip DOM event listeners in test environment
        if (this.isTestEnvironment) {
            // Still setup state change listener
            this.stateManager.addStateChangeListener((newState, oldState) => {
                this.handleStateChange(newState, oldState);
            });
            return;
        }
        
        // Main menu
        if (this.elements.startGameBtn) {
            this.elements.startGameBtn.addEventListener('click', () => {
                this.playUISound('menuConfirm');
                this.startGame();
            });
        }
        
        if (this.elements.continueGameBtn) {
            this.elements.continueGameBtn.addEventListener('click', () => {
                this.playUISound('menuConfirm');
                this.continueGame();
            });
        }
        
        if (this.elements.highScoresBtn) {
            this.elements.highScoresBtn.addEventListener('click', () => {
                this.playUISound('menuSelect');
                this.showHighScores();
            });
        }
        
        if (this.elements.settingsBtn) {
            this.elements.settingsBtn.addEventListener('click', () => {
                this.playUISound('menuSelect');
                this.showSettings();
            });
        }
        
        // Pause menu
        if (this.elements.resumeBtn) {
            this.elements.resumeBtn.addEventListener('click', () => {
                this.playUISound('menuConfirm');
                this.resumeGame();
            });
        }
        
        if (this.elements.quitBtn) {
            this.elements.quitBtn.addEventListener('click', () => {
                this.playUISound('menuSelect');
                this.quitToMenu();
            });
        }
        
        // Game over menu
        if (this.elements.playAgainBtn) {
            this.elements.playAgainBtn.addEventListener('click', () => {
                this.startGame();
            });
        }
        
        if (this.elements.mainMenuBtn) {
            this.elements.mainMenuBtn.addEventListener('click', () => {
                this.showMainMenu();
            });
        }
        
        // High scores menu
        if (this.elements.backToMenuBtn) {
            this.elements.backToMenuBtn.addEventListener('click', () => {
                this.showMainMenu();
            });
        }
        
        // Settings menu
        if (this.elements.soundToggle) {
            this.elements.soundToggle.addEventListener('click', () => {
                this.toggleSound();
            });
        }
        
        if (this.elements.musicToggle) {
            this.elements.musicToggle.addEventListener('click', () => {
                this.toggleMusic();
            });
        }
        
        if (this.elements.difficultySelect) {
            this.elements.difficultySelect.addEventListener('change', (e) => {
                this.changeDifficulty(e.target.value);
            });
        }
        
        if (this.elements.backFromSettingsBtn) {
            this.elements.backFromSettingsBtn.addEventListener('click', () => {
                this.showMainMenu();
            });
        }
        
        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardInput(e);
        });
        
        // State change listener
        this.stateManager.addStateChangeListener((newState, oldState) => {
            this.handleStateChange(newState, oldState);
        });
    }
    
    /**
     * Handle state changes
     */
    handleStateChange(newState, oldState) {
        switch (newState) {
            case GameStates.MENU:
                this.showMainMenu();
                break;
            case GameStates.PLAYING:
                this.hideAllMenus();
                break;
            case GameStates.PAUSED:
                this.showPauseMenu();
                break;
            case GameStates.GAME_OVER:
                this.showGameOverMenu();
                break;
            case GameStates.HIGH_SCORES:
                this.showHighScores();
                break;
        }
    }
    
    /**
     * Handle keyboard input for menu navigation
     */
    handleKeyboardInput(event) {
        if (this.isTransitioning) return;
        
        switch (event.code) {
            case 'Escape':
                if (this.currentMenu === 'highScores' || this.currentMenu === 'settings') {
                    this.showMainMenu();
                } else if (this.currentMenu === 'pause') {
                    this.resumeGame();
                }
                break;
                
            case 'Space':
                if (this.currentMenu === 'main') {
                    this.startGame();
                } else if (this.currentMenu === 'gameOver') {
                    this.startGame();
                }
                break;
                
            case 'KeyH':
                if (this.currentMenu === 'main') {
                    this.showHighScores();
                }
                break;
                
            case 'KeyP':
                if (this.stateManager.currentState === GameStates.PLAYING) {
                    this.stateManager.setState(GameStates.PAUSED);
                } else if (this.currentMenu === 'pause') {
                    this.resumeGame();
                }
                break;
        }
    }
    
    /**
     * Show main menu
     */
    showMainMenu() {
        if (this.isTestEnvironment) return;
        
        this.hideAllMenus();
        if (this.elements.menuOverlay) {
            this.elements.menuOverlay.style.display = 'flex';
        }
        this.currentMenu = 'main';
        this.updateSettingsDisplay();
        this.updateContinueButtonVisibility();
    }
    
    /**
     * Update continue button visibility based on saved game
     */
    updateContinueButtonVisibility() {
        if (this.isTestEnvironment || !this.elements.continueGameBtn) return;
        
        const hasSavedGame = this.storageSystem.hasSavedGame();
        this.elements.continueGameBtn.style.display = hasSavedGame ? 'block' : 'none';
    }
    
    /**
     * Show pause menu
     */
    showPauseMenu() {
        if (this.isTestEnvironment) return;
        
        this.hideAllMenus();
        if (this.elements.pauseOverlay) {
            this.elements.pauseOverlay.style.display = 'flex';
        }
        this.currentMenu = 'pause';
    }
    
    /**
     * Show game over menu
     */
    showGameOverMenu() {
        if (this.isTestEnvironment) return;
        
        this.hideAllMenus();
        this.updateGameOverStats();
        if (this.elements.gameOverOverlay) {
            this.elements.gameOverOverlay.style.display = 'flex';
        }
        this.currentMenu = 'gameOver';
    }
    
    /**
     * Show high scores menu
     */
    showHighScores() {
        if (this.isTestEnvironment) return;
        
        this.hideAllMenus();
        this.updateHighScoresList();
        if (this.elements.highScoresOverlay) {
            this.elements.highScoresOverlay.style.display = 'flex';
        }
        this.currentMenu = 'highScores';
    }
    
    /**
     * Show settings menu
     */
    showSettings() {
        if (this.isTestEnvironment) return;
        
        this.hideAllMenus();
        this.updateSettingsDisplay();
        if (this.elements.settingsOverlay) {
            this.elements.settingsOverlay.style.display = 'flex';
        }
        this.currentMenu = 'settings';
    }
    
    /**
     * Hide all menus
     */
    hideAllMenus() {
        if (this.isTestEnvironment) return;
        
        Object.values(this.elements).forEach(element => {
            if (element && element.style && element.id && element.id.includes('Overlay')) {
                element.style.display = 'none';
            }
        });
        this.currentMenu = null;
    }
    
    /**
     * Start game
     */
    startGame() {
        if (this.isTransitioning) return;
        
        this.isTransitioning = true;
        this.stateManager.setState(GameStates.PLAYING);
        
        setTimeout(() => {
            this.isTransitioning = false;
        }, 300);
    }
    
    /**
     * Continue saved game
     */
    continueGame() {
        if (this.isTransitioning) return;
        
        // Load saved game state
        const savedState = this.storageSystem.loadGameState();
        if (!savedState) {
            console.warn('No saved game found');
            return;
        }
        
        this.isTransitioning = true;
        
        // Restore game state
        this.stateManager.restoreGameState(savedState);
        this.stateManager.setState(GameStates.PLAYING);
        
        // Emit event to notify Game class to restore entities
        this.eventSystem.emit('GAME_LOADED', { savedState });
        
        setTimeout(() => {
            this.isTransitioning = false;
        }, 300);
    }
    
    /**
     * Resume game
     */
    resumeGame() {
        if (this.isTransitioning) return;
        
        this.isTransitioning = true;
        this.stateManager.setState(GameStates.PLAYING);
        
        setTimeout(() => {
            this.isTransitioning = false;
        }, 300);
    }
    
    /**
     * Quit to menu
     */
    quitToMenu() {
        if (this.isTransitioning) return;
        
        this.isTransitioning = true;
        this.stateManager.setState(GameStates.MENU);
        
        setTimeout(() => {
            this.isTransitioning = false;
        }, 300);
    }
    
    /**
     * Update game over statistics display
     */
    updateGameOverStats() {
        if (this.isTestEnvironment) return;
        
        // Use ScoreManager if available, otherwise fall back to StateManager
        let stats;
        if (this.scoreManager) {
            stats = this.scoreManager.getCurrentStats();
        } else {
            const gameState = this.stateManager.gameState;
            stats = {
                score: gameState.score,
                level: gameState.level,
                playTime: Math.floor(gameState.time || 0)
            };
        }
        
        if (this.elements.finalScore) {
            this.elements.finalScore.textContent = stats.score.toLocaleString('th-TH');
        }
        if (this.elements.finalLevel) {
            this.elements.finalLevel.textContent = stats.level;
        }
        if (this.elements.finalTime) {
            const minutes = Math.floor(stats.playTime / 60);
            const seconds = stats.playTime % 60;
            this.elements.finalTime.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }
    
    /**
     * Update high scores list
     */
    updateHighScoresList() {
        if (this.isTestEnvironment) return;
        
        // Use ScoreManager if available, otherwise fall back to StorageSystem
        let highScores;
        if (this.scoreManager) {
            highScores = this.scoreManager.getHighScores();
        } else {
            highScores = this.storageSystem.loadHighScores();
        }
        
        const listElement = this.elements.highScoresList;
        
        if (!listElement) return;
        
        if (highScores.length === 0) {
            listElement.innerHTML = '<div class="no-scores">ยังไม่มีคะแนน</div>';
            return;
        }
        
        let html = '';
        highScores.forEach((score, index) => {
            // Format the display with additional statistics
            const formattedScore = score.score.toLocaleString('th-TH');
            const playTimeDisplay = this.formatPlayTime(score.playTime || 0);
            
            html += `
                <div class="score-entry">
                    <div class="score-main">
                        <span class="score-rank">#${index + 1}</span>
                        <span class="score-name">${score.name}</span>
                        <span class="score-points">${formattedScore}</span>
                    </div>
                    <div class="score-details">
                        <span class="score-detail">ระดับ ${score.level || 1}</span>
                        <span class="score-detail">เวลา ${playTimeDisplay}</span>
                        <span class="score-detail">ศัตรู ${score.enemiesDestroyed || 0}</span>
                        <span class="score-detail">${score.date || 'ไม่ระบุวันที่'}</span>
                    </div>
                </div>
            `;
        });
        
        listElement.innerHTML = html;
    }
    
    /**
     * Format play time for display
     */
    formatPlayTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    
    /**
     * Update settings display
     */
    updateSettingsDisplay() {
        if (this.isTestEnvironment) return;
        
        const settings = this.stateManager.gameState.settings;
        
        // Update toggle buttons
        if (this.elements.soundToggle) {
            this.elements.soundToggle.classList.toggle('active', settings.soundEnabled);
        }
        if (this.elements.musicToggle) {
            this.elements.musicToggle.classList.toggle('active', settings.musicEnabled);
        }
        
        // Update difficulty select
        if (this.elements.difficultySelect) {
            this.elements.difficultySelect.value = settings.difficulty;
        }
    }
    
    /**
     * Toggle sound setting
     */
    toggleSound() {
        const settings = this.stateManager.gameState.settings;
        settings.soundEnabled = !settings.soundEnabled;
        
        if (this.elements.soundToggle) {
            this.elements.soundToggle.classList.toggle('active', settings.soundEnabled);
        }
        this.storageSystem.saveSettings(settings);
        
        // Notify audio system
        this.eventSystem.emit('SETTINGS_CHANGED', { type: 'sound', enabled: settings.soundEnabled });
    }
    
    /**
     * Toggle music setting
     */
    toggleMusic() {
        const settings = this.stateManager.gameState.settings;
        settings.musicEnabled = !settings.musicEnabled;
        
        if (this.elements.musicToggle) {
            this.elements.musicToggle.classList.toggle('active', settings.musicEnabled);
        }
        this.storageSystem.saveSettings(settings);
        
        // Notify audio system
        this.eventSystem.emit('SETTINGS_CHANGED', { type: 'music', enabled: settings.musicEnabled });
    }
    
    /**
     * Change difficulty setting
     */
    changeDifficulty(difficulty) {
        const settings = this.stateManager.gameState.settings;
        settings.difficulty = difficulty;
        
        this.storageSystem.saveSettings(settings);
        
        // Notify game systems
        this.eventSystem.emit('SETTINGS_CHANGED', { type: 'difficulty', value: difficulty });
    }
    
    /**
     * Add smooth transition effects
     */
    addTransitionEffect(element, callback) {
        element.style.opacity = '0';
        element.style.transform = 'scale(0.95)';
        
        setTimeout(() => {
            element.style.transition = 'all 0.3s ease';
            element.style.opacity = '1';
            element.style.transform = 'scale(1)';
            
            if (callback) {
                setTimeout(callback, 300);
            }
        }, 50);
    }
    
    /**
     * Show notification message
     */
    showNotification(message, type = 'info') {
        // This could be expanded to show toast notifications
        console.log(`[${type.toUpperCase()}] ${message}`);
    }
    
    /**
     * Play UI sound
     */
    playUISound(soundName) {
        if (this.audioSystem) {
            this.audioSystem.playUISound(soundName);
        }
    }
    
    /**
     * Update menu based on game state
     */
    update(deltaTime) {
        // Handle any menu animations or updates here
        if (this.currentMenu && this.isTransitioning) {
            // Could add transition animations here
        }
    }
}