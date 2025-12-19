/**
 * Main entry point for the modern airplane game
 */
import { Game } from './Game.js';

class GameLoader {
    constructor() {
        this.game = null;
        this.loadingScreen = document.getElementById('loadingScreen');
        this.statusPanel = document.getElementById('statusPanel');
        this.statusText = document.getElementById('statusText');
    }
    
    /**
     * Initialize and start the game
     */
    async init() {
        try {
            // Show loading screen
            this.showStatus('กำลังเริ่มต้นระบบเกม...');
            
            // Get canvas element
            const canvas = document.getElementById('gameCanvas');
            if (!canvas) {
                throw new Error('Canvas element not found');
            }
            
            // Create game instance
            this.showStatus('กำลังโหลดระบบเกม...');
            this.game = new Game(canvas);
            
            // Wait a bit for systems to initialize
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Setup touch controls for mobile
            this.setupTouchControls();
            
            // Hide loading screen
            this.hideLoadingScreen();
            
            console.log('Game initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize game:', error);
            this.showError('เกิดข้อผิดพลาดในการโหลดเกม: ' + error.message);
        }
    }
    
    /**
     * Setup touch controls for mobile devices
     */
    setupTouchControls() {
        const touchControls = document.getElementById('touchControls');
        const leftButton = document.getElementById('leftButton');
        const rightButton = document.getElementById('rightButton');
        const shootButton = document.getElementById('shootButton');
        
        // Show touch controls on mobile
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            touchControls.style.display = 'flex';
        }
        
        // Touch event handlers
        let leftPressed = false;
        let rightPressed = false;
        let shootPressed = false;
        
        // Left button
        leftButton.addEventListener('touchstart', (e) => {
            e.preventDefault();
            leftPressed = true;
            this.simulateKeyPress('ArrowLeft', true);
        });
        
        leftButton.addEventListener('touchend', (e) => {
            e.preventDefault();
            leftPressed = false;
            this.simulateKeyPress('ArrowLeft', false);
        });
        
        // Right button
        rightButton.addEventListener('touchstart', (e) => {
            e.preventDefault();
            rightPressed = true;
            this.simulateKeyPress('ArrowRight', true);
        });
        
        rightButton.addEventListener('touchend', (e) => {
            e.preventDefault();
            rightPressed = false;
            this.simulateKeyPress('ArrowRight', false);
        });
        
        // Shoot button
        shootButton.addEventListener('touchstart', (e) => {
            e.preventDefault();
            shootPressed = true;
            this.simulateKeyPress('Space', true);
        });
        
        shootButton.addEventListener('touchend', (e) => {
            e.preventDefault();
            shootPressed = false;
            this.simulateKeyPress('Space', false);
        });
        
        // Prevent context menu on long press
        [leftButton, rightButton, shootButton].forEach(button => {
            button.addEventListener('contextmenu', (e) => e.preventDefault());
        });
    }
    
    /**
     * Simulate keyboard press for touch controls
     */
    simulateKeyPress(code, pressed) {
        if (!this.game || !this.game.inputManager) return;
        
        // Directly update the input manager's key state
        this.game.inputManager.keys.set(code, pressed);
    }
    
    /**
     * Show status message
     */
    showStatus(message) {
        this.statusText.textContent = message;
        this.statusPanel.style.display = 'block';
    }
    
    /**
     * Hide loading screen
     */
    hideLoadingScreen() {
        this.loadingScreen.style.display = 'none';
        this.statusPanel.style.display = 'none';
    }
    
    /**
     * Show error message
     */
    showError(message) {
        this.statusText.textContent = message;
        this.statusPanel.style.display = 'block';
        this.loadingScreen.style.display = 'none';
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    const loader = new GameLoader();
    loader.init();
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    // Could pause game when tab is not visible
    if (document.hidden) {
        // Game will handle pausing through its own systems
    }
});

// Handle window resize
window.addEventListener('resize', () => {
    // Game canvas is fixed size, but we could add responsive scaling here
});