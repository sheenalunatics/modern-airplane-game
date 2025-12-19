/**
 * EventSystem - Event-driven communication between systems
 */
export class EventSystem {
    constructor() {
        this.listeners = new Map();
    }
    
    /**
     * Subscribe to an event
     */
    on(eventType, callback) {
        if (!this.listeners.has(eventType)) {
            this.listeners.set(eventType, []);
        }
        this.listeners.get(eventType).push(callback);
    }
    
    /**
     * Unsubscribe from an event
     */
    off(eventType, callback) {
        if (!this.listeners.has(eventType)) return;
        
        const callbacks = this.listeners.get(eventType);
        const index = callbacks.indexOf(callback);
        if (index > -1) {
            callbacks.splice(index, 1);
        }
    }
    
    /**
     * Emit an event
     */
    emit(eventType, data = null) {
        if (!this.listeners.has(eventType)) return;
        
        const callbacks = this.listeners.get(eventType);
        callbacks.forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in event listener for ${eventType}:`, error);
            }
        });
    }
    
    /**
     * Clear all listeners for an event type
     */
    clear(eventType) {
        if (eventType) {
            this.listeners.delete(eventType);
        } else {
            this.listeners.clear();
        }
    }
}

// Common game events
export const GameEvents = {
    // Game state events
    GAME_START: 'game_start',
    GAME_PAUSE: 'game_pause',
    GAME_RESUME: 'game_resume',
    GAME_OVER: 'game_over',
    
    // Entity events
    ENTITY_CREATED: 'entity_created',
    ENTITY_DESTROYED: 'entity_destroyed',
    COLLISION: 'collision',
    
    // Player events
    PLAYER_SHOOT: 'player_shoot',
    PLAYER_HIT: 'player_hit',
    PLAYER_POWERUP: 'player_powerup',
    
    // Enemy events
    ENEMY_SPAWN: 'enemy_spawn',
    ENEMY_DESTROYED: 'enemy_destroyed',
    
    // Score events
    SCORE_UPDATE: 'score_update',
    HIGH_SCORE: 'high_score',
    
    // Audio events
    PLAY_SOUND: 'play_sound',
    STOP_SOUND: 'stop_sound',
    
    // UI events
    MENU_SELECT: 'menu_select',
    SETTINGS_CHANGE: 'settings_change'
};