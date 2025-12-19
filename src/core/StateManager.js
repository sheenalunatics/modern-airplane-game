/**
 * StateManager - Manages game states and transitions
 */
export const GameStates = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
    HIGH_SCORES: 'HIGH_SCORES'
};

export class StateManager {
    constructor() {
        this.currentState = GameStates.MENU;
        this.previousState = null;
        this.stateStack = [];
        
        this.gameState = {
            score: 0,
            level: 1,
            lives: 3,
            time: 0,
            powerUps: [],
            settings: {
                soundEnabled: true,
                musicEnabled: true,
                difficulty: 'NORMAL'
            }
        };
        
        this.listeners = [];
    }
    
    /**
     * Get current state
     */
    getCurrentState() {
        return {
            state: this.currentState,
            ...this.gameState
        };
    }
    
    /**
     * Set new state
     */
    setState(newState) {
        if (!Object.values(GameStates).includes(newState)) {
            console.error(`Invalid state: ${newState}`);
            return;
        }
        
        this.previousState = this.currentState;
        this.currentState = newState;
        
        // Notify listeners
        this.notifyStateChange(newState, this.previousState);
    }
    
    /**
     * Push state onto stack
     */
    pushState(state) {
        this.stateStack.push(this.currentState);
        this.setState(state);
    }
    
    /**
     * Pop state from stack
     */
    popState() {
        if (this.stateStack.length > 0) {
            const previousState = this.stateStack.pop();
            this.setState(previousState);
        }
    }
    
    /**
     * Update game state
     */
    update(deltaTime) {
        if (this.currentState === GameStates.PLAYING) {
            this.gameState.time += deltaTime;
        }
    }
    
    /**
     * Reset game state
     */
    resetGameState() {
        this.gameState = {
            score: 0,
            level: 1,
            lives: 3,
            time: 0,
            powerUps: [],
            settings: { ...this.gameState.settings } // Preserve settings
        };
    }
    
    /**
     * Restore game state from saved data
     */
    restoreGameState(savedState) {
        if (savedState && typeof savedState === 'object') {
            // Merge saved state with current state, preserving settings
            this.gameState = {
                ...savedState,
                settings: { ...this.gameState.settings } // Keep current settings
            };
        }
    }
    
    /**
     * Update score
     */
    updateScore(points) {
        this.gameState.score += points;
    }
    
    /**
     * Update level
     */
    updateLevel(level) {
        this.gameState.level = level;
    }
    
    /**
     * Add state change listener
     */
    addStateChangeListener(callback) {
        this.listeners.push(callback);
    }
    
    /**
     * Notify all listeners of state change
     */
    notifyStateChange(newState, oldState) {
        this.listeners.forEach(callback => {
            callback(newState, oldState);
        });
    }
    
    /**
     * Serialize state for saving
     */
    serialize() {
        return JSON.stringify({
            currentState: this.currentState,
            gameState: this.gameState
        });
    }
    
    /**
     * Deserialize state from saved data
     */
    deserialize(data) {
        try {
            const parsed = JSON.parse(data);
            this.currentState = parsed.currentState;
            this.gameState = parsed.gameState;
            return true;
        } catch (error) {
            console.error('Failed to deserialize state:', error);
            return false;
        }
    }
}
