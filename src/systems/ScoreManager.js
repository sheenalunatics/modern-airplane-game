/**
 * ScoreManager - Manages scoring, statistics, and high scores
 */
export class ScoreManager {
    constructor(storageSystem, eventSystem) {
        this.storageSystem = storageSystem;
        this.eventSystem = eventSystem;
        
        // Current game statistics
        this.currentGameStats = this.initializeGameStats();
        
        // Game start time for play time tracking
        this.gameStartTime = null;
        
        this.setupEventListeners();
    }
    
    /**
     * Initialize current game statistics
     */
    initializeGameStats() {
        return {
            score: 0,
            level: 1,
            enemiesDestroyed: 0,
            bulletsShot: 0,
            powerUpsCollected: 0,
            playTime: 0,
            startTime: null
        };
    }
    
    /**
     * Setup event listeners for score tracking
     */
    setupEventListeners() {
        if (this.eventSystem) {
            // Listen for enemy destruction events
            this.eventSystem.on('ENEMY_DESTROYED', (data) => {
                this.handleEnemyDestroyed(data);
            });
            
            // Listen for bullet shot events
            this.eventSystem.on('BULLET_SHOT', (data) => {
                this.handleBulletShot(data);
            });
            
            // Listen for power-up collection events
            this.eventSystem.on('POWERUP_COLLECTED', (data) => {
                this.handlePowerUpCollected(data);
            });
            
            // Listen for game state changes
            this.eventSystem.on('GAME_STARTED', () => {
                this.startNewGame();
            });
            
            this.eventSystem.on('GAME_ENDED', () => {
                this.endGame();
            });
        }
    }
    
    /**
     * Start tracking a new game
     */
    startNewGame() {
        this.currentGameStats = this.initializeGameStats();
        this.gameStartTime = Date.now();
        this.currentGameStats.startTime = this.gameStartTime;
    }
    
    /**
     * Restore game statistics from saved data
     */
    restoreFromSave(savedData) {
        if (savedData && typeof savedData === 'object') {
            this.currentGameStats = {
                ...this.initializeGameStats(),
                ...savedData,
                startTime: Date.now() - (savedData.time || 0) * 1000 // Adjust start time based on saved play time
            };
            this.gameStartTime = this.currentGameStats.startTime;
        }
    }
    
    /**
     * End current game and update statistics
     */
    endGame() {
        if (this.gameStartTime) {
            this.currentGameStats.playTime = Math.floor((Date.now() - this.gameStartTime) / 1000);
        }
        
        // Update overall statistics
        this.updateOverallStatistics();
        
        // Check for high score
        const isHighScore = this.checkHighScore(this.currentGameStats.score);
        
        if (isHighScore) {
            this.eventSystem?.emit('HIGH_SCORE_ACHIEVED', {
                score: this.currentGameStats.score,
                stats: this.currentGameStats
            });
        }
        
        return {
            isHighScore,
            stats: this.currentGameStats
        };
    }
    
    /**
     * Handle enemy destroyed event
     */
    handleEnemyDestroyed(data) {
        const { enemyType, points } = data;
        
        // Add points to score
        this.currentGameStats.score += points;
        this.currentGameStats.enemiesDestroyed++;
        
        // Update level based on score
        const newLevel = Math.floor(this.currentGameStats.score / 100) + 1;
        if (newLevel > this.currentGameStats.level) {
            this.currentGameStats.level = newLevel;
            this.eventSystem?.emit('LEVEL_UP', { level: newLevel });
        }
        
        // Emit score update event
        this.eventSystem?.emit('SCORE_UPDATED', {
            score: this.currentGameStats.score,
            level: this.currentGameStats.level,
            points: points,
            enemyType: enemyType
        });
    }
    
    /**
     * Handle bullet shot event
     */
    handleBulletShot(data) {
        this.currentGameStats.bulletsShot++;
    }
    
    /**
     * Handle power-up collected event
     */
    handlePowerUpCollected(data) {
        this.currentGameStats.powerUpsCollected++;
    }
    
    /**
     * Get current game statistics
     */
    getCurrentStats() {
        // Update play time if game is active
        if (this.gameStartTime) {
            this.currentGameStats.playTime = Math.floor((Date.now() - this.gameStartTime) / 1000);
        }
        
        return { ...this.currentGameStats };
    }
    
    /**
     * Get current score
     */
    getCurrentScore() {
        return this.currentGameStats.score;
    }
    
    /**
     * Get current level
     */
    getCurrentLevel() {
        return this.currentGameStats.level;
    }
    
    /**
     * Add points to current score
     */
    addPoints(points, source = 'unknown') {
        this.currentGameStats.score += points;
        
        // Update level based on new score
        const newLevel = Math.floor(this.currentGameStats.score / 100) + 1;
        if (newLevel > this.currentGameStats.level) {
            this.currentGameStats.level = newLevel;
            this.eventSystem?.emit('LEVEL_UP', { level: newLevel });
        }
        
        this.eventSystem?.emit('SCORE_UPDATED', {
            score: this.currentGameStats.score,
            level: this.currentGameStats.level,
            points: points,
            source: source
        });
        
        return this.currentGameStats.score;
    }
    
    /**
     * Check if current score qualifies as high score
     */
    checkHighScore(score) {
        const highScores = this.storageSystem.loadHighScores();
        return highScores.length < 10 || score > highScores[highScores.length - 1].score;
    }
    
    /**
     * Add new high score entry
     */
    addHighScore(playerName, additionalData = {}) {
        const highScores = this.storageSystem.loadHighScores();
        
        const newEntry = {
            name: playerName || 'ไม่ระบุชื่อ',
            score: this.currentGameStats.score,
            level: this.currentGameStats.level,
            date: new Date().toLocaleDateString('th-TH'),
            enemiesDestroyed: this.currentGameStats.enemiesDestroyed,
            playTime: this.currentGameStats.playTime,
            ...additionalData
        };
        
        // Add new entry and sort by score (descending)
        highScores.push(newEntry);
        highScores.sort((a, b) => b.score - a.score);
        
        // Keep only top 10
        highScores.splice(10);
        
        // Save updated high scores
        const saved = this.storageSystem.saveHighScores(highScores);
        
        if (saved) {
            this.eventSystem?.emit('HIGH_SCORE_SAVED', {
                entry: newEntry,
                position: highScores.findIndex(entry => 
                    entry.name === newEntry.name && 
                    entry.score === newEntry.score &&
                    entry.date === newEntry.date
                ) + 1
            });
        }
        
        return saved;
    }
    
    /**
     * Get high scores list
     */
    getHighScores() {
        return this.storageSystem.loadHighScores();
    }
    
    /**
     * Update overall game statistics
     */
    updateOverallStatistics() {
        const stats = this.storageSystem.loadStatistics();
        
        // Update cumulative statistics
        stats.gamesPlayed++;
        stats.totalPlayTime += this.currentGameStats.playTime;
        stats.enemiesDestroyed += this.currentGameStats.enemiesDestroyed;
        stats.bulletsShot += this.currentGameStats.bulletsShot;
        stats.powerUpsCollected += this.currentGameStats.powerUpsCollected;
        
        // Update records
        stats.highestScore = Math.max(stats.highestScore, this.currentGameStats.score);
        stats.highestLevel = Math.max(stats.highestLevel, this.currentGameStats.level);
        
        // Calculate derived statistics
        stats.averageScore = stats.gamesPlayed > 0 ? Math.floor(stats.totalPlayTime > 0 ? 
            (stats.enemiesDestroyed * 10) / stats.gamesPlayed : 0) : 0;
        stats.accuracy = stats.bulletsShot > 0 ? 
            Math.round((stats.enemiesDestroyed / stats.bulletsShot) * 100) : 0;
        
        // Save updated statistics
        this.storageSystem.saveStatistics(stats);
        
        return stats;
    }
    
    /**
     * Get overall game statistics
     */
    getOverallStatistics() {
        return this.storageSystem.loadStatistics();
    }
    
    /**
     * Reset all statistics (for testing or user request)
     */
    resetStatistics() {
        const defaultStats = this.storageSystem.getDefaultStatistics();
        this.storageSystem.saveStatistics(defaultStats);
        
        this.eventSystem?.emit('STATISTICS_RESET');
        
        return defaultStats;
    }
    
    /**
     * Reset high scores (for testing or user request)
     */
    resetHighScores() {
        this.storageSystem.saveHighScores([]);
        
        this.eventSystem?.emit('HIGH_SCORES_RESET');
        
        return true;
    }
    
    /**
     * Get formatted score display
     */
    getFormattedScore(score = null) {
        const displayScore = score !== null ? score : this.currentGameStats.score;
        return displayScore.toLocaleString('th-TH');
    }
    
    /**
     * Get formatted time display
     */
    getFormattedTime(seconds = null) {
        const displaySeconds = seconds !== null ? seconds : this.currentGameStats.playTime;
        const minutes = Math.floor(displaySeconds / 60);
        const remainingSeconds = displaySeconds % 60;
        
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    
    /**
     * Calculate accuracy percentage
     */
    getAccuracy() {
        if (this.currentGameStats.bulletsShot === 0) return 0;
        return Math.round((this.currentGameStats.enemiesDestroyed / this.currentGameStats.bulletsShot) * 100);
    }
    
    /**
     * Get score multiplier based on level
     */
    getScoreMultiplier() {
        return Math.floor(this.currentGameStats.level / 5) + 1;
    }
    
    /**
     * Calculate bonus points for various achievements
     */
    calculateBonusPoints(achievementType, data = {}) {
        switch (achievementType) {
            case 'ACCURACY_BONUS':
                // Bonus for high accuracy
                const accuracy = this.getAccuracy();
                if (accuracy >= 90) return 100;
                if (accuracy >= 80) return 50;
                if (accuracy >= 70) return 25;
                return 0;
                
            case 'LEVEL_BONUS':
                // Bonus for reaching new level
                return this.currentGameStats.level * 10;
                
            case 'TIME_BONUS':
                // Bonus for surviving long time
                const minutes = Math.floor(this.currentGameStats.playTime / 60);
                return minutes * 5;
                
            case 'POWERUP_BONUS':
                // Bonus for collecting power-ups
                return this.currentGameStats.powerUpsCollected * 5;
                
            default:
                return 0;
        }
    }
    
    /**
     * Export statistics for sharing or backup
     */
    exportStatistics() {
        return {
            highScores: this.getHighScores(),
            overallStats: this.getOverallStatistics(),
            currentGame: this.getCurrentStats(),
            exportDate: new Date().toISOString()
        };
    }
    
    /**
     * Import statistics from backup
     */
    importStatistics(data) {
        try {
            if (data.highScores && Array.isArray(data.highScores)) {
                this.storageSystem.saveHighScores(data.highScores);
            }
            
            if (data.overallStats && typeof data.overallStats === 'object') {
                this.storageSystem.saveStatistics(data.overallStats);
            }
            
            this.eventSystem?.emit('STATISTICS_IMPORTED', data);
            
            return true;
        } catch (error) {
            console.error('Failed to import statistics:', error);
            return false;
        }
    }
}