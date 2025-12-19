/**
 * StorageSystem - Manages local storage operations
 */
export class StorageSystem {
    constructor() {
        this.storagePrefix = 'airplane_game_';
        this.isAvailable = this.checkStorageAvailability();
    }
    
    /**
     * Check if localStorage is available
     */
    checkStorageAvailability() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            console.warn('localStorage not available:', error);
            return false;
        }
    }
    
    /**
     * Save high scores
     */
    saveHighScores(scores) {
        if (!this.isAvailable) return false;
        
        try {
            const data = JSON.stringify(scores);
            localStorage.setItem(this.storagePrefix + 'highScores', data);
            return true;
        } catch (error) {
            console.error('Failed to save high scores:', error);
            return false;
        }
    }
    
    /**
     * Load high scores
     */
    loadHighScores() {
        if (!this.isAvailable) return [];
        
        try {
            const data = localStorage.getItem(this.storagePrefix + 'highScores');
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Failed to load high scores:', error);
            return [];
        }
    }
    
    /**
     * Save game state
     */
    saveGameState(state) {
        if (!this.isAvailable) return false;
        
        try {
            const data = JSON.stringify(state);
            localStorage.setItem(this.storagePrefix + 'gameState', data);
            return true;
        } catch (error) {
            console.error('Failed to save game state:', error);
            return false;
        }
    }
    
    /**
     * Load game state
     */
    loadGameState() {
        if (!this.isAvailable) return null;
        
        try {
            const data = localStorage.getItem(this.storagePrefix + 'gameState');
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Failed to load game state:', error);
            return null;
        }
    }
    
    /**
     * Clear saved game state
     */
    clearGameState() {
        if (!this.isAvailable) return false;
        
        try {
            localStorage.removeItem(this.storagePrefix + 'gameState');
            return true;
        } catch (error) {
            console.error('Failed to clear game state:', error);
            return false;
        }
    }
    
    /**
     * Save settings
     */
    saveSettings(settings) {
        if (!this.isAvailable) return false;
        
        try {
            const data = JSON.stringify(settings);
            localStorage.setItem(this.storagePrefix + 'settings', data);
            return true;
        } catch (error) {
            console.error('Failed to save settings:', error);
            return false;
        }
    }
    
    /**
     * Load settings
     */
    loadSettings() {
        if (!this.isAvailable) {
            return this.getDefaultSettings();
        }
        
        try {
            const data = localStorage.getItem(this.storagePrefix + 'settings');
            const settings = data ? JSON.parse(data) : this.getDefaultSettings();
            
            // Merge with defaults to ensure all properties exist
            return { ...this.getDefaultSettings(), ...settings };
        } catch (error) {
            console.error('Failed to load settings:', error);
            return this.getDefaultSettings();
        }
    }
    
    /**
     * Get default settings
     */
    getDefaultSettings() {
        return {
            soundEnabled: true,
            musicEnabled: true,
            difficulty: 'NORMAL',
            masterVolume: 1.0
        };
    }
    
    /**
     * Save statistics
     */
    saveStatistics(stats) {
        if (!this.isAvailable) return false;
        
        try {
            const data = JSON.stringify(stats);
            localStorage.setItem(this.storagePrefix + 'statistics', data);
            return true;
        } catch (error) {
            console.error('Failed to save statistics:', error);
            return false;
        }
    }
    
    /**
     * Load statistics
     */
    loadStatistics() {
        if (!this.isAvailable) return this.getDefaultStatistics();
        
        try {
            const data = localStorage.getItem(this.storagePrefix + 'statistics');
            const stats = data ? JSON.parse(data) : this.getDefaultStatistics();
            
            // Merge with defaults
            return { ...this.getDefaultStatistics(), ...stats };
        } catch (error) {
            console.error('Failed to load statistics:', error);
            return this.getDefaultStatistics();
        }
    }
    
    /**
     * Get default statistics
     */
    getDefaultStatistics() {
        return {
            gamesPlayed: 0,
            totalPlayTime: 0,
            enemiesDestroyed: 0,
            bulletsShot: 0,
            powerUpsCollected: 0,
            highestScore: 0,
            highestLevel: 1
        };
    }
    
    /**
     * Check if saved game exists
     */
    hasSavedGame() {
        if (!this.isAvailable) return false;
        
        const data = localStorage.getItem(this.storagePrefix + 'gameState');
        return data !== null;
    }
    
    /**
     * Get storage usage info
     */
    getStorageInfo() {
        if (!this.isAvailable) {
            return { available: false, used: 0, total: 0 };
        }
        
        try {
            let used = 0;
            for (let key in localStorage) {
                if (key.startsWith(this.storagePrefix)) {
                    used += localStorage[key].length;
                }
            }
            
            return {
                available: true,
                used: used,
                total: 5 * 1024 * 1024, // Approximate 5MB limit
                keys: Object.keys(localStorage).filter(key => key.startsWith(this.storagePrefix))
            };
        } catch (error) {
            return { available: false, used: 0, total: 0, error: error.message };
        }
    }
    
    /**
     * Clear all game data
     */
    clearAllData() {
        if (!this.isAvailable) return false;
        
        try {
            const keys = Object.keys(localStorage).filter(key => key.startsWith(this.storagePrefix));
            keys.forEach(key => localStorage.removeItem(key));
            return true;
        } catch (error) {
            console.error('Failed to clear all data:', error);
            return false;
        }
    }
    
    /**
     * Validate data integrity
     */
    validateData(data, schema) {
        // Basic validation - can be extended
        try {
            if (typeof data !== 'object') return false;
            
            // Check required properties exist
            for (const prop of schema.required || []) {
                if (!(prop in data)) return false;
            }
            
            return true;
        } catch (error) {
            return false;
        }
    }
}