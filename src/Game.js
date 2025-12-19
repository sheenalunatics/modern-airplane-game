/**
 * Main Game class - Orchestrates all systems
 */
import { GameEngine } from './core/GameEngine.js';
import { StateManager, GameStates } from './core/StateManager.js';
import { EventSystem, GameEvents } from './core/EventSystem.js';
import { RenderSystem } from './systems/RenderSystem.js';
import { InputManager } from './systems/InputManager.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { EntityManager } from './systems/EntityManager.js';
import { EffectSystem } from './systems/EffectSystem.js';
import { StorageSystem } from './systems/StorageSystem.js';
import { MenuSystem } from './systems/MenuSystem.js';
import { PowerUpSystem } from './systems/PowerUpSystem.js';
import { ScoreManager } from './systems/ScoreManager.js';
import { EnemyFactory } from './entities/Enemy.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        
        // Initialize systems
        this.eventSystem = new EventSystem();
        this.stateManager = new StateManager();
        this.renderSystem = new RenderSystem(canvas);
        this.inputManager = new InputManager(this.eventSystem);
        this.audioSystem = new AudioSystem();
        this.entityManager = new EntityManager(this.eventSystem);
        this.effectSystem = new EffectSystem();
        this.storageSystem = new StorageSystem();
        this.powerUpSystem = new PowerUpSystem(this.eventSystem);
        this.scoreManager = new ScoreManager(this.storageSystem, this.eventSystem);
        this.menuSystem = new MenuSystem(this.eventSystem, this.stateManager, this.storageSystem, this.audioSystem, this.scoreManager);
        
        // Initialize game engine
        this.gameEngine = new GameEngine(canvas);
        this.gameEngine.initialize({
            stateManager: this.stateManager,
            renderSystem: this.renderSystem,
            inputManager: this.inputManager,
            audioSystem: this.audioSystem,
            entityManager: this.entityManager,
            effectSystem: this.effectSystem,
            storageSystem: this.storageSystem,
            powerUpSystem: this.powerUpSystem,
            scoreManager: this.scoreManager,
            menuSystem: this.menuSystem,
            game: this // Pass reference to main game instance
        });
        
        // Setup performance monitoring
        this.setupPerformanceMonitoring();
        
        // Game-specific properties
        this.player = null;
        this.lastShot = 0;
        this.shootDelay = 100;
        this.enemySpawnRate = 0.02;
        this.lastEnemySpawn = 0;
        
        this.setupEventListeners();
        this.initializeGame();
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // State change events
        this.stateManager.addStateChangeListener((newState, oldState) => {
            this.handleStateChange(newState, oldState);
        });
        
        // Game events
        this.eventSystem.on(GameEvents.COLLISION, (data) => {
            this.handleCollision(data);
        });
        
        this.eventSystem.on(GameEvents.PLAYER_HIT, (data) => {
            this.handlePlayerHit(data);
        });
        
        this.eventSystem.on(GameEvents.PLAYER_POWERUP, (data) => {
            this.handlePlayerPowerUp(data);
        });
        
        // Power-up events
        this.eventSystem.on('POWERUP_COLLECTED', (data) => {
            this.handlePowerUpCollected(data);
        });
        
        this.eventSystem.on('POWERUP_EXPIRED', (data) => {
            this.handlePowerUpExpired(data);
        });
        
        // Settings events
        this.eventSystem.on('SETTINGS_CHANGED', (data) => {
            this.handleSettingsChange(data);
        });
        
        // Score events
        this.eventSystem.on('SCORE_UPDATED', (data) => {
            this.handleScoreUpdated(data);
        });
        
        // Game loading events
        this.eventSystem.on('GAME_LOADED', (data) => {
            this.handleGameLoaded(data);
        });
        
        // Input events - handle in update loop for better responsiveness
    }
    
    /**
     * Initialize game with performance optimizations
     */
    async initializeGame() {
        // Preload resources
        await this.gameEngine.preloadResources();
        
        // Load settings
        const settings = this.storageSystem.loadSettings();
        this.stateManager.gameState.settings = settings;
        
        // Setup audio
        await this.audioSystem.preloadAllSounds();
        this.audioSystem.setSoundEnabled(settings.soundEnabled);
        this.audioSystem.setMasterVolume(settings.masterVolume);
        
        // Check for saved game
        if (this.storageSystem.hasSavedGame()) {
            // Could show continue option in menu
        }
        
        // Start with menu state
        this.stateManager.setState(GameStates.MENU);
        
        // Start game engine
        this.gameEngine.start();
    }
    
    /**
     * Setup performance monitoring
     */
    setupPerformanceMonitoring() {
        // Log performance status periodically
        setInterval(() => {
            const status = this.gameEngine.getPerformanceStatus();
            const metrics = this.gameEngine.getPerformanceMetrics();
            
            if (status === 'poor' || status === 'critical') {
                console.warn(`Performance ${status}: ${metrics.fps} FPS`);
            }
        }, 5000); // Check every 5 seconds
    }
    
    /**
     * Handle state changes
     */
    handleStateChange(newState, oldState) {
        console.log(`State transition: ${oldState} -> ${newState}`);
        
        switch (newState) {
            case GameStates.PLAYING:
                if (oldState === GameStates.MENU) {
                    this.startNewGame();
                } else if (oldState === GameStates.PAUSED) {
                    // Resume from pause - no need to restart
                    console.log('Resuming game from pause');
                }
                break;
                
            case GameStates.PAUSED:
                this.saveGameState();
                console.log('Game paused and state saved');
                break;
                
            case GameStates.GAME_OVER:
                this.handleGameOver();
                break;
                
            case GameStates.MENU:
                if (oldState === GameStates.PLAYING || oldState === GameStates.PAUSED) {
                    // Clear game entities when returning to menu
                    this.entityManager.clear();
                    this.effectSystem.clear();
                    this.powerUpSystem.clear();
                    console.log('Returned to menu, game cleared');
                }
                break;
        }
    }
    
    /**
     * Start new game
     */
    startNewGame() {
        // Reset game state
        this.stateManager.resetGameState();
        this.entityManager.clear();
        this.effectSystem.clear();
        this.powerUpSystem.clear();
        
        // Start new game tracking in score manager
        this.scoreManager.startNewGame();
        
        // Create player airplane
        this.player = this.entityManager.createEntity('AIRPLANE', {
            x: 400 - 20, // Center horizontally
            y: 520,      // Near bottom
            width: 40,
            height: 30,
            health: 1
        });
        
        // Reset timing
        this.lastShot = 0;
        this.lastEnemySpawn = 0;
        
        // Emit game started event
        this.eventSystem.emit('GAME_STARTED');
        
        console.log('New game started');
    }
    
    /**
     * Handle game over
     */
    handleGameOver() {
        // Play game over sound
        this.audioSystem.playSFX('gameover');
        
        // Emit game ended event and get results
        this.eventSystem.emit('GAME_ENDED');
        const gameResults = this.scoreManager.endGame();
        
        if (gameResults.isHighScore) {
            // Handle high score entry
            this.handleHighScore(gameResults.stats.score);
        }
        
        // Clear saved game
        this.storageSystem.clearGameState();
    }
    

    
    /**
     * Handle high score entry
     */
    handleHighScore(score) {
        // Show name input modal
        this.showNameInputModal(score);
    }
    
    /**
     * Show name input modal for high score
     */
    showNameInputModal(score) {
        const nameInputOverlay = document.getElementById('nameInputOverlay');
        const playerNameInput = document.getElementById('playerNameInput');
        const currentScoreDisplay = document.getElementById('currentScoreDisplay');
        const saveHighScoreBtn = document.getElementById('saveHighScoreBtn');
        const skipHighScoreBtn = document.getElementById('skipHighScoreBtn');
        
        if (!nameInputOverlay) {
            // Fallback to prompt if modal not available
            const playerName = prompt('คะแนนสูงสุดใหม่! ใส่ชื่อของคุณ:') || 'ไม่ระบุชื่อ';
            this.scoreManager.addHighScore(playerName);
            return;
        }
        
        // Display current score
        if (currentScoreDisplay) {
            currentScoreDisplay.textContent = score.toLocaleString('th-TH');
        }
        
        // Clear previous input
        if (playerNameInput) {
            playerNameInput.value = '';
            playerNameInput.focus();
        }
        
        // Show modal
        nameInputOverlay.style.display = 'flex';
        
        // Handle save button
        const handleSave = () => {
            const playerName = playerNameInput?.value.trim() || 'ไม่ระบุชื่อ';
            this.scoreManager.addHighScore(playerName);
            nameInputOverlay.style.display = 'none';
            
            // Show high scores after saving
            this.stateManager.setState(GameStates.HIGH_SCORES);
            
            // Remove event listeners
            saveHighScoreBtn?.removeEventListener('click', handleSave);
            skipHighScoreBtn?.removeEventListener('click', handleSkip);
            playerNameInput?.removeEventListener('keypress', handleKeyPress);
        };
        
        // Handle skip button
        const handleSkip = () => {
            this.scoreManager.addHighScore('ไม่ระบุชื่อ');
            nameInputOverlay.style.display = 'none';
            this.stateManager.setState(GameStates.MENU);
            
            // Remove event listeners
            saveHighScoreBtn?.removeEventListener('click', handleSave);
            skipHighScoreBtn?.removeEventListener('click', handleSkip);
            playerNameInput?.removeEventListener('keypress', handleKeyPress);
        };
        
        // Handle Enter key
        const handleKeyPress = (e) => {
            if (e.key === 'Enter') {
                handleSave();
            }
        };
        
        // Add event listeners
        saveHighScoreBtn?.addEventListener('click', handleSave);
        skipHighScoreBtn?.addEventListener('click', handleSkip);
        playerNameInput?.addEventListener('keypress', handleKeyPress);
    }
    

    
    /**
     * Handle collisions
     */
    handleCollision(data) {
        const { entity1, entity2, destroyed } = data;
        console.log('Collision detected:', entity1.type, 'vs', entity2.type, 'Destroyed:', destroyed);
        
        if (entity1.type === 'BULLET' && entity2.type === 'ENEMY') {
            // Bullet hit enemy
            // Only handle score/effects if enemy was actually destroyed
            if (destroyed !== false) { // destroyed is true or undefined (for backward compatibility)
                console.log('Enemy destroyed - updating score');
                this.handleEnemyDestroyed(entity2);
                this.audioSystem.playSFX('explosion');
                
                // Calculate intersection point for more accurate explosion position
                const bulletCenterX = entity1.position.x + entity1.position.width / 2;
                const bulletCenterY = entity1.position.y + entity1.position.height / 2;
                const enemyCenterX = entity2.position.x + entity2.position.width / 2;
                const enemyCenterY = entity2.position.y + entity2.position.height / 2;
                
                // Use bullet position but clamp to enemy bounds for realistic impact
                const impactX = Math.max(entity2.position.x, 
                    Math.min(entity2.position.x + entity2.position.width, bulletCenterX));
                const impactY = Math.max(entity2.position.y, 
                    Math.min(entity2.position.y + entity2.position.height, bulletCenterY));
                
                this.effectSystem.createExplosion(impactX, impactY);
                
                // Create score text at impact point
                const points = this.getEnemyPoints(entity2);
                this.effectSystem.createScoreText(
                    impactX,
                    impactY - 10, // Slightly above the impact point
                    points
                );
            } else {
                // Enemy was hit but not destroyed - show small hit effect
                console.log('Enemy hit but not destroyed (health remaining)');
                this.audioSystem.playSFX('enemyHit');
                
                // Create small hit effect at bullet impact point
                const bulletCenterX = entity1.position.x + entity1.position.width / 2;
                const bulletCenterY = entity1.position.y + entity1.position.height / 2;
                const enemyCenterX = entity2.position.x + entity2.position.width / 2;
                const enemyCenterY = entity2.position.y + entity2.position.height / 2;
                
                const impactX = Math.max(entity2.position.x, 
                    Math.min(entity2.position.x + entity2.position.width, bulletCenterX));
                const impactY = Math.max(entity2.position.y, 
                    Math.min(entity2.position.y + entity2.position.height, bulletCenterY));
                
                // Create small spark effect for hits
                this.effectSystem.createEffect('SPARK', impactX, impactY, {
                    color: '#ffaa00',
                    size: 'small',
                    duration: 200
                });
            }
        } else if ((entity1.type === 'AIRPLANE' && entity2.type === 'ENEMY') || 
                   (entity1.type === 'ENEMY' && entity2.type === 'AIRPLANE')) {
            // Airplane hit enemy - Game Over!
            console.log('Airplane hit enemy - Game Over!');
            this.handlePlayerHit();
        }
    }
    
    /**
     * Handle enemy destroyed
     */
    handleEnemyDestroyed(enemy) {
        const points = this.getEnemyPoints(enemy);
        console.log(`Enemy destroyed! Points: ${points}, Enemy type: ${enemy.enemyType}`);
        
        // Emit enemy destroyed event for ScoreManager
        // ScoreManager will handle score updates and emit SCORE_UPDATED event
        this.eventSystem.emit('ENEMY_DESTROYED', {
            enemyType: enemy.enemyType,
            points: points
        });
    }
    
    /**
     * Get points for enemy type
     */
    getEnemyPoints(enemy) {
        switch (enemy.enemyType) {
            case 'FLY': return 10;
            case 'FAST_FLY': return 20;
            case 'UFO': return 50;
            default: return 10;
        }
    }
    
    /**
     * Handle player hit
     */
    handlePlayerHit(data) {
        console.log('handlePlayerHit called - ending game!');
        
        // Play game over sound
        this.audioSystem.playSFX('gameover');
        
        // Create explosion effect at player position
        if (this.player) {
            this.effectSystem.createExplosion(
                this.player.position.x + this.player.position.width / 2,
                this.player.position.y + this.player.position.height / 2,
                { size: 'large', color: '#ff4444' }
            );
        }
        
        // Set game state to game over
        console.log('Setting game state to GAME_OVER');
        this.stateManager.setState(GameStates.GAME_OVER);
    }
    
    /**
     * Handle player power-up
     */
    handlePlayerPowerUp(data) {
        this.audioSystem.playSFX('powerup');
        // Power-up collection is handled by PowerUpSystem
    }
    
    /**
     * Handle power-up collected event
     */
    handlePowerUpCollected(data) {
        const { type, duration, player } = data;
        console.log(`Power-up collected: ${type} for ${duration}ms`);
        
        // Create visual effect for power-up collection
        this.effectSystem.createPowerUpEffect(
            player.position.x + player.position.width / 2,
            player.position.y + player.position.height / 2,
            type
        );
    }
    
    /**
     * Handle power-up expired event
     */
    handlePowerUpExpired(data) {
        const { type, player } = data;
        console.log(`Power-up expired: ${type}`);
        
        // Could add visual/audio feedback for expiration
    }
    
    /**
     * Handle settings changes
     */
    handleSettingsChange(data) {
        switch (data.type) {
            case 'sound':
                this.audioSystem.setSoundEnabled(data.enabled);
                break;
            case 'music':
                this.audioSystem.setMusicEnabled(data.enabled);
                break;
            case 'difficulty':
                // Handle difficulty changes
                this.updateDifficulty(data.value);
                break;
        }
    }
    
    /**
     * Handle score updated event
     */
    handleScoreUpdated(data) {
        const { score, level } = data;
        console.log('Score updated event received:', score, 'Level:', level);
        
        // Update StateManager to keep UI in sync
        this.stateManager.gameState.score = score;
        this.stateManager.gameState.level = level;
    }
    
    /**
     * Handle game loaded from save
     */
    handleGameLoaded(data) {
        const { savedState } = data;
        
        // Clear current entities
        this.entityManager.clear();
        this.effectSystem.clear();
        this.powerUpSystem.clear();
        
        // Restore entities if they exist in saved state
        if (savedState.entities && Array.isArray(savedState.entities)) {
            savedState.entities.forEach(entityData => {
                const entity = this.entityManager.createEntity(entityData.type, entityData);
                
                // Restore player reference if this is the player
                if (entityData.type === 'AIRPLANE') {
                    this.player = entity;
                }
            });
        } else {
            // If no entities saved, create a new player
            this.player = this.entityManager.createEntity('AIRPLANE', {
                x: 400 - 20,
                y: 520,
                width: 40,
                height: 30,
                health: 1
            });
        }
        
        // Restore score manager state
        if (this.scoreManager && savedState.score !== undefined) {
            this.scoreManager.restoreFromSave({
                score: savedState.score,
                level: savedState.level || 1,
                time: savedState.time || 0
            });
        }
        
        console.log('Game loaded from save');
    }
    
    /**
     * Update game difficulty
     */
    updateDifficulty(difficulty) {
        switch (difficulty) {
            case 'EASY':
                this.enemySpawnRate = 0.015;
                this.shootDelay = 80;
                break;
            case 'NORMAL':
                this.enemySpawnRate = 0.02;
                this.shootDelay = 100;
                break;
            case 'HARD':
                this.enemySpawnRate = 0.03;
                this.shootDelay = 120;
                break;
        }
    }
    
    /**
     * Save current game state
     */
    saveGameState() {
        const gameState = {
            ...this.stateManager.getCurrentState(),
            entities: this.entityManager.getEntities().map(entity => ({...entity}))
        };
        
        this.storageSystem.saveGameState(gameState);
    }
    
    /**
     * Update game logic (called by GameEngine)
     */
    update(deltaTime) {
        if (this.stateManager.currentState !== GameStates.PLAYING) {
            this.handleMenuInput();
            return;
        }
        
        this.handleGameInput(deltaTime);
        this.spawnEnemies(deltaTime);
        this.updatePowerUps(deltaTime);
        this.updateGameLogic(deltaTime);
    }
    
    /**
     * Handle menu input
     */
    handleMenuInput() {
        const input = this.inputManager.getInputState();
        
        if (input.shoot) { // Space to start game
            if (this.stateManager.currentState === GameStates.MENU) {
                this.stateManager.setState(GameStates.PLAYING);
            } else if (this.stateManager.currentState === GameStates.GAME_OVER) {
                this.stateManager.setState(GameStates.MENU);
            }
        }
        
        if (input.highScores && this.stateManager.currentState === GameStates.MENU) {
            this.stateManager.setState(GameStates.HIGH_SCORES);
        }
        
        if (input.menu) {
            if (this.stateManager.currentState === GameStates.HIGH_SCORES) {
                this.stateManager.setState(GameStates.MENU);
            }
        }
    }
    
    /**
     * Handle game input
     */
    handleGameInput(deltaTime) {
        const input = this.inputManager.getInputState();
        
        // Get fresh player reference from entity manager
        if (!this.player || !this.player.active) {
            const airplanes = this.entityManager.getEntitiesByType('AIRPLANE');
            if (airplanes.length > 0) {
                this.player = airplanes[0];
            } else {
                return; // No player found
            }
        }
        
        // Movement
        const moveSpeed = 300; // pixels per second
        if (input.moveLeft) {
            this.player.velocity.x = -moveSpeed;
        } else if (input.moveRight) {
            this.player.velocity.x = moveSpeed;
        } else {
            this.player.velocity.x = 0;
        }
        
        // Shooting
        const now = performance.now();
        const currentShootDelay = this.player.fireRate || this.shootDelay;
        if (input.shoot && now - this.lastShot > currentShootDelay) {
            this.shoot();
            this.lastShot = now;
        }
        
        // Pause
        if (input.pause) {
            this.stateManager.setState(GameStates.PAUSED);
        }
    }
    
    /**
     * Shoot bullet
     */
    shoot() {
        if (!this.player) return;
        
        const centerX = this.player.position.x + (this.player.position.width / 2);
        const bulletY = this.player.position.y - 5; // Start bullets slightly above the player
        
        let bulletsCreated = 0;
        
        if (this.player.multiShot) {
            // Multi-shot: fire 3 bullets in a spread pattern
            const spreadAngle = 15; // degrees
            const bulletSpeed = 400;
            
            // Center bullet
            this.entityManager.createEntity('BULLET', {
                x: centerX - 2,
                y: bulletY,
                width: 4,
                height: 10,
                vy: -bulletSpeed
            });
            bulletsCreated++;
            
            // Left bullet
            const leftAngleRad = (spreadAngle * Math.PI) / 180;
            this.entityManager.createEntity('BULLET', {
                x: centerX - 8,
                y: bulletY,
                width: 4,
                height: 10,
                vx: -bulletSpeed * Math.sin(leftAngleRad),
                vy: -bulletSpeed * Math.cos(leftAngleRad)
            });
            bulletsCreated++;
            
            // Right bullet
            const rightAngleRad = (-spreadAngle * Math.PI) / 180;
            this.entityManager.createEntity('BULLET', {
                x: centerX + 4,
                y: bulletY,
                width: 4,
                height: 10,
                vx: -bulletSpeed * Math.sin(rightAngleRad),
                vy: -bulletSpeed * Math.cos(rightAngleRad)
            });
            bulletsCreated++;
        } else {
            // Normal single shot
            this.entityManager.createEntity('BULLET', {
                x: centerX - 2,
                y: bulletY,
                width: 4,
                height: 10,
                vy: -400 // Move upward
            });
            bulletsCreated++;
        }
        
        // Emit bullet shot events for statistics tracking
        for (let i = 0; i < bulletsCreated; i++) {
            this.eventSystem.emit('BULLET_SHOT', {
                playerPosition: { x: this.player.position.x, y: this.player.position.y }
            });
        }
        
        this.audioSystem.playSFX('shoot');
    }
    
    /**
     * Spawn enemies
     */
    spawnEnemies(deltaTime) {
        const now = performance.now();
        const spawnInterval = 1000 / (this.enemySpawnRate * 60); // Convert to milliseconds
        
        if (now - this.lastEnemySpawn > spawnInterval) {
            this.spawnEnemy();
            this.lastEnemySpawn = now;
        }
    }
    
    /**
     * Spawn single enemy
     */
    spawnEnemy() {
        const level = this.stateManager.gameState.level;
        const difficulty = this.stateManager.gameState.settings.difficulty;
        
        const enemyType = EnemyFactory.selectRandomEnemyType(level, difficulty);
        
        this.entityManager.createEntity('ENEMY', {
            x: Math.random() * (800 - 40), // Max enemy width
            y: -30, // Start above screen
            enemyType: enemyType
        });
    }
    
    /**
     * Get enemy points (now uses enemy entity data)
     */
    getEnemyPoints(enemy) {
        return enemy.points || this.getDefaultEnemyPoints(enemy.enemyType);
    }
    
    /**
     * Get default enemy points for fallback
     */
    getDefaultEnemyPoints(enemyType) {
        switch (enemyType) {
            case 'FLY': return 10;
            case 'FAST_FLY': return 20;
            case 'UFO': return 50;
            case 'BOMBER': return 30;
            default: return 10;
        }
    }
    
    /**
     * Weighted random choice
     */
    weightedRandomChoice(items, weights) {
        const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
        let random = Math.random() * totalWeight;
        
        for (let i = 0; i < items.length; i++) {
            random -= weights[i];
            if (random <= 0) {
                return items[i];
            }
        }
        
        return items[0];
    }
    
    /**
     * Update power-ups
     */
    updatePowerUps(deltaTime) {
        this.powerUpSystem.update(deltaTime, this.entityManager, this.stateManager);
    }
    
    /**
     * Update game logic
     */
    updateGameLogic(deltaTime) {
        // Create trail effects for player
        if (this.player && Math.random() < 0.3) {
            this.effectSystem.createTrail(
                this.player.position.x + this.player.position.width / 2,
                this.player.position.y + this.player.position.height
            );
        }
    }
}