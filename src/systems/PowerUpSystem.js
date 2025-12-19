/**
 * PowerUpSystem - Manages power-up spawning, collection, and temporary effects
 */

export class PowerUpSystem {
    constructor(eventSystem) {
        this.eventSystem = eventSystem;
        this.activePowerUps = new Map();
        this.playerEffects = new Map();
        this.spawnTimer = 0;
        this.spawnInterval = 15000; // 15 seconds between power-up spawns
        
        // Power-up types from design document
        this.powerUpTypes = {
            RAPID_FIRE: {
                duration: 5000, // 5 seconds
                effect: 'increaseFireRate',
                color: '#ff4444',
                size: { width: 20, height: 20 },
                applyEffect: (player) => {
                    player.originalFireRate = player.fireRate;
                    // Use default 100 if fireRate is 0 or undefined
                    const effectiveFireRate = player.fireRate || 100;
                    player.fireRate = effectiveFireRate * 0.5; // Faster shooting (lower delay)
                },
                removeEffect: (player) => {
                    // Restore original value, using default if it was 0
                    player.fireRate = player.originalFireRate || 100;
                    delete player.originalFireRate;
                }
            },
            MULTI_SHOT: {
                duration: 8000, // 8 seconds
                effect: 'enableMultiShot',
                color: '#44ff44',
                size: { width: 20, height: 20 },
                applyEffect: (player) => {
                    player.multiShot = true;
                },
                removeEffect: (player) => {
                    player.multiShot = false;
                }
            },
            SHIELD: {
                duration: 10000, // 10 seconds
                effect: 'enableShield',
                color: '#4444ff',
                size: { width: 20, height: 20 },
                applyEffect: (player) => {
                    player.shield = true;
                },
                removeEffect: (player) => {
                    player.shield = false;
                }
            }
        };
        
        this.setupEventListeners();
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Listen for player power-up collection events
        this.eventSystem?.on('PLAYER_POWERUP', (data) => {
            this.handlePowerUpCollection(data);
        });
    }
    
    /**
     * Update power-up system
     */
    update(deltaTime, entityManager, gameState) {
        const currentTime = Date.now();
        
        // Update spawn timer
        this.spawnTimer += deltaTime * 1000; // Convert to milliseconds
        
        // Spawn power-ups periodically
        if (this.spawnTimer >= this.spawnInterval && gameState.currentState === 'PLAYING') {
            this.spawnPowerUp(entityManager);
            this.spawnTimer = 0;
        }
        
        // Update active power-ups and check for expiration
        this.updateActivePowerUps(currentTime);
    }
    
    /**
     * Spawn a random power-up
     */
    spawnPowerUp(entityManager) {
        const powerUpTypes = Object.keys(this.powerUpTypes);
        const randomType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
        const config = this.powerUpTypes[randomType];
        
        // Spawn at random X position, above screen
        const x = Math.random() * (800 - config.size.width);
        const y = -config.size.height;
        
        entityManager.createEntity('POWERUP', {
            x,
            y,
            width: config.size.width,
            height: config.size.height,
            vy: 60, // Move downward
            powerUpType: randomType,
            color: config.color
        });
        
        console.log(`Spawned power-up: ${randomType} at (${x}, ${y})`);
    }
    
    /**
     * Handle power-up collection
     */
    handlePowerUpCollection(data) {
        const { airplane, powerUp } = data;
        
        if (!powerUp.powerUpType || !this.powerUpTypes[powerUp.powerUpType]) {
            console.warn('Invalid power-up type:', powerUp.powerUpType);
            return false;
        }
        
        return this.collectPowerUp(airplane, powerUp.powerUpType);
    }
    
    /**
     * Collect a power-up and apply its effect
     */
    collectPowerUp(player, powerUpType) {
        const powerUpConfig = this.powerUpTypes[powerUpType];
        if (!powerUpConfig) {
            console.warn('Unknown power-up type:', powerUpType);
            return false;
        }
        
        // Apply the effect
        powerUpConfig.applyEffect(player);
        
        // Store the active power-up with expiration time
        const currentTime = Date.now();
        const expirationTime = currentTime + powerUpConfig.duration;
        
        this.activePowerUps.set(powerUpType, {
            player,
            config: powerUpConfig,
            expirationTime,
            startTime: currentTime
        });
        
        // Store player effect for tracking
        this.playerEffects.set(powerUpType, {
            player,
            applied: true,
            startTime: currentTime
        });
        
        console.log(`Power-up collected: ${powerUpType}, expires at ${expirationTime}`);
        
        // Emit power-up collected event
        this.eventSystem?.emit('POWERUP_COLLECTED', {
            type: powerUpType,
            duration: powerUpConfig.duration,
            player
        });
        
        return true;
    }
    
    /**
     * Update active power-ups and handle expiration
     */
    updateActivePowerUps(currentTime) {
        // Check for expired power-ups
        for (const [powerUpType, powerUpData] of this.activePowerUps.entries()) {
            if (currentTime >= powerUpData.expirationTime) {
                // Remove the effect
                powerUpData.config.removeEffect(powerUpData.player);
                
                // Clean up tracking
                this.activePowerUps.delete(powerUpType);
                const effect = this.playerEffects.get(powerUpType);
                if (effect) {
                    effect.applied = false;
                    effect.endTime = currentTime;
                }
                
                console.log(`Power-up expired: ${powerUpType}`);
                
                // Emit power-up expired event
                this.eventSystem?.emit('POWERUP_EXPIRED', {
                    type: powerUpType,
                    player: powerUpData.player
                });
            }
        }
    }
    
    /**
     * Check if a power-up effect is currently active
     */
    isEffectActive(powerUpType) {
        return this.activePowerUps.has(powerUpType);
    }
    
    /**
     * Get player effect data for a power-up type
     */
    getPlayerEffect(powerUpType) {
        return this.playerEffects.get(powerUpType);
    }
    
    /**
     * Get all active power-ups
     */
    getActivePowerUps() {
        return Array.from(this.activePowerUps.keys());
    }
    
    /**
     * Get remaining time for a power-up effect
     */
    getRemainingTime(powerUpType) {
        const powerUpData = this.activePowerUps.get(powerUpType);
        if (!powerUpData) return 0;
        
        const currentTime = Date.now();
        return Math.max(0, powerUpData.expirationTime - currentTime);
    }
    
    /**
     * Clear all active power-ups (for game reset)
     */
    clear() {
        // Remove all active effects
        for (const [powerUpType, powerUpData] of this.activePowerUps.entries()) {
            powerUpData.config.removeEffect(powerUpData.player);
        }
        
        this.activePowerUps.clear();
        this.playerEffects.clear();
        this.spawnTimer = 0;
        
        console.log('Power-up system cleared');
    }
    
    /**
     * Set spawn interval for power-ups
     */
    setSpawnInterval(interval) {
        this.spawnInterval = interval;
    }
    
    /**
     * Force spawn a specific power-up type (for testing/debugging)
     */
    forceSpawnPowerUp(entityManager, powerUpType, x = null, y = null) {
        const config = this.powerUpTypes[powerUpType];
        if (!config) {
            console.warn('Cannot spawn unknown power-up type:', powerUpType);
            return null;
        }
        
        const spawnX = x !== null ? x : Math.random() * (800 - config.size.width);
        const spawnY = y !== null ? y : -config.size.height;
        
        return entityManager.createEntity('POWERUP', {
            x: spawnX,
            y: spawnY,
            width: config.size.width,
            height: config.size.height,
            vy: 60,
            powerUpType,
            color: config.color
        });
    }
}