import { EnemyFactory } from '../entities/Enemy.js';
import { GameObjectPools } from './ObjectPool.js';
import { CollisionManager } from './SpatialPartitioning.js';

/**
 * EntityManager - Manages all game entities with performance optimizations
 */
export class EntityManager {
    constructor(eventSystem) {
        this.eventSystem = eventSystem;
        this.entities = new Map();
        this.enemies = new Map(); // Separate storage for enemy objects
        this.nextId = 1;
        
        // Performance optimizations
        this.objectPools = new GameObjectPools();
        this.collisionManager = new CollisionManager(800, 600, 64);
        
        // Setup collision callbacks
        this.setupCollisionCallbacks();
        
        // Legacy entity pools for backward compatibility
        this.entityPools = new Map();
        this.initializePools();
    }
    
    /**
     * Initialize object pools (legacy)
     */
    initializePools() {
        this.entityPools.set('BULLET', []);
        this.entityPools.set('ENEMY', []);
        this.entityPools.set('POWERUP', []);
    }
    
    /**
     * Setup collision detection callbacks
     */
    setupCollisionCallbacks() {
        // Bullet vs Enemy collision
        this.collisionManager.registerCollision('BULLET', 'ENEMY', (bullet, enemy) => {
            this.handleBulletEnemyCollision(bullet, enemy);
        });
        
        // Airplane vs Enemy collision
        this.collisionManager.registerCollision('AIRPLANE', 'ENEMY', (airplane, enemy) => {
            this.handleAirplaneEnemyCollision(airplane, enemy);
        });
        
        // Airplane vs PowerUp collision
        this.collisionManager.registerCollision('AIRPLANE', 'POWERUP', (airplane, powerup) => {
            this.handleAirplanePowerUpCollision(airplane, powerup);
        });
    }
    
    /**
     * Create new entity using object pools
     */
    createEntity(type, properties = {}) {
        const id = this.nextId++;
        let entity;
        
        // Try to get entity from object pool first
        switch (type) {
            case 'BULLET':
                entity = this.objectPools.getBullet();
                if (entity) {
                    entity.id = id;
                    entity.active = true;
                    entity.position.x = properties.x || 0;
                    entity.position.y = properties.y || 0;
                    entity.position.width = properties.width || 4;
                    entity.position.height = properties.height || 10;
                    entity.velocity.x = properties.vx || 0;
                    entity.velocity.y = properties.vy || 0;
                    Object.assign(entity, properties);
                }
                break;
                
            case 'ENEMY':
                entity = this.objectPools.getEnemy();
                if (entity) {
                    // Create enemy using the Enemy system
                    const enemyType = properties.enemyType || 'FLY';
                    const x = properties.x || 0;
                    const y = properties.y || 0;
                    
                    const enemyObject = EnemyFactory.createEnemy(enemyType, x, y);
                    
                    entity.id = id;
                    entity.active = true;
                    entity.position.x = enemyObject.position.x;
                    entity.position.y = enemyObject.position.y;
                    entity.position.width = enemyObject.size.width;
                    entity.position.height = enemyObject.size.height;
                    entity.velocity.x = enemyObject.velocity.x;
                    entity.velocity.y = enemyObject.velocity.y;
                    entity.enemyType = enemyObject.type;
                    entity.health = enemyObject.health;
                    entity.maxHealth = enemyObject.maxHealth;
                    entity.points = enemyObject.points;
                    entity.color = enemyObject.color;
                    
                    // Store the enemy object for AI updates
                    this.enemies.set(id, enemyObject);
                }
                break;
                
            case 'POWERUP':
                entity = this.objectPools.getPowerUp();
                if (entity) {
                    entity.id = id;
                    entity.active = true;
                    entity.position.x = properties.x || 0;
                    entity.position.y = properties.y || 0;
                    entity.position.width = properties.width || 24;
                    entity.position.height = properties.height || 24;
                    entity.velocity.x = properties.vx || 0;
                    entity.velocity.y = properties.vy || 0;
                    entity.powerUpType = properties.powerUpType || 'RAPID_FIRE';
                    entity.color = properties.color || '#ff00ff';
                    Object.assign(entity, properties);
                }
                break;
        }
        
        // Fallback to creating new entity if pool is empty
        if (!entity) {
            if (type === 'ENEMY') {
                // Create enemy using the Enemy system
                const enemyType = properties.enemyType || 'FLY';
                const x = properties.x || 0;
                const y = properties.y || 0;
                
                const enemyObject = EnemyFactory.createEnemy(enemyType, x, y);
                
                entity = {
                    id,
                    type,
                    active: true,
                    position: {
                        x: enemyObject.position.x,
                        y: enemyObject.position.y,
                        width: enemyObject.size.width,
                        height: enemyObject.size.height
                    },
                    velocity: {
                        x: enemyObject.velocity.x,
                        y: enemyObject.velocity.y
                    },
                    enemyType: enemyObject.type,
                    health: enemyObject.health,
                    maxHealth: enemyObject.maxHealth,
                    points: enemyObject.points,
                    color: enemyObject.color
                };
                
                // Store the enemy object for AI updates
                this.enemies.set(id, enemyObject);
            } else {
                // Create regular entity
                entity = {
                    id,
                    type,
                    active: true,
                    position: {
                        x: properties.x || 0,
                        y: properties.y || 0,
                        width: properties.width || 32,
                        height: properties.height || 32
                    },
                    velocity: {
                        x: properties.vx || 0,
                        y: properties.vy || 0
                    },
                    ...properties
                };
            }
        }
        
        this.entities.set(id, entity);
        
        // Emit creation event
        this.eventSystem?.emit('ENTITY_CREATED', { entity });
        
        return entity;
    }
    
    /**
     * Remove entity and return to pool
     */
    removeEntity(id) {
        const entity = this.entities.get(id);
        if (entity) {
            entity.active = false;
            this.entities.delete(id);
            
            // Remove from enemies map if it's an enemy
            if (entity.type === 'ENEMY') {
                this.enemies.delete(id);
            }
            
            // Return to object pool
            this.returnToObjectPool(entity);
            
            // Legacy pool support
            this.returnToPool(entity);
            
            // Emit destruction event
            this.eventSystem?.emit('ENTITY_DESTROYED', { entity });
        }
    }
    
    /**
     * Return entity to object pool
     */
    returnToObjectPool(entity) {
        switch (entity.type) {
            case 'BULLET':
                this.objectPools.releaseBullet(entity);
                break;
            case 'ENEMY':
                this.objectPools.releaseEnemy(entity);
                break;
            case 'POWERUP':
                this.objectPools.releasePowerUp(entity);
                break;
        }
    }
    
    /**
     * Get entity by ID
     */
    getEntity(id) {
        return this.entities.get(id);
    }
    
    /**
     * Get all entities
     */
    getEntities() {
        return Array.from(this.entities.values()).filter(entity => entity.active);
    }
    
    /**
     * Get entities by type
     */
    getEntitiesByType(type) {
        return this.getEntities().filter(entity => entity.type === type);
    }
    
    /**
     * Update all entities
     */
    update(deltaTime) {
        const activeEntities = this.getEntities();
        
        activeEntities.forEach(entity => {
            this.updateEntity(entity, deltaTime);
        });
        
        // Check collisions
        this.checkCollisions();
        
        // Clean up inactive entities
        this.cleanup();
    }
    
    /**
     * Update single entity
     */
    updateEntity(entity, deltaTime) {
        // Update position based on velocity (deltaTime is already in seconds)
        entity.position.x += entity.velocity.x * deltaTime;
        entity.position.y += entity.velocity.y * deltaTime;
        
        // Entity-specific updates
        switch (entity.type) {
            case 'BULLET':
                this.updateBullet(entity, deltaTime);
                break;
            case 'ENEMY':
                this.updateEnemy(entity, deltaTime);
                break;
            case 'POWERUP':
                this.updatePowerUp(entity, deltaTime);
                break;
            case 'AIRPLANE':
                this.updateAirplane(entity, deltaTime);
                break;
        }
    }
    
    /**
     * Update bullet
     */
    updateBullet(bullet, deltaTime) {
        // Remove bullets that are off-screen
        if (bullet.position.y < -bullet.position.height) {
            this.removeEntity(bullet.id);
        }
    }
    
    /**
     * Update enemy
     */
    updateEnemy(enemy, deltaTime) {
        // Get the enemy object for AI updates
        const enemyObject = this.enemies.get(enemy.id);
        
        if (enemyObject) {
            // Update enemy AI and movement
            enemyObject.update(deltaTime);
            
            // Sync entity data with enemy object
            enemy.position.x = enemyObject.position.x;
            enemy.position.y = enemyObject.position.y;
            enemy.velocity.x = enemyObject.velocity.x;
            enemy.velocity.y = enemyObject.velocity.y;
            enemy.health = enemyObject.health;
        }
        
        // Remove enemies that are off-screen
        if (enemy.position.y > 600 + enemy.position.height) {
            this.removeEntity(enemy.id);
        }
    }
    
    /**
     * Update power-up
     */
    updatePowerUp(powerUp, deltaTime) {
        // Remove power-ups that are off-screen
        if (powerUp.position.y > 600 + powerUp.position.height) {
            this.removeEntity(powerUp.id);
        }
    }
    
    /**
     * Update airplane
     */
    updateAirplane(airplane, deltaTime) {
        // Keep airplane within bounds
        airplane.position.x = Math.max(0, Math.min(800 - airplane.position.width, airplane.position.x));
        airplane.position.y = Math.max(0, Math.min(600 - airplane.position.height, airplane.position.y));
    }
    
    /**
     * Check collisions using spatial partitioning
     */
    checkCollisions() {
        const activeEntities = this.getEntities();
        return this.collisionManager.processCollisions(activeEntities);
    }
    
    /**
     * Check if two entities are colliding
     */
    isColliding(entity1, entity2) {
        const pos1 = entity1.position;
        const pos2 = entity2.position;
        
        return pos1.x < pos2.x + pos2.width &&
               pos1.x + pos1.width > pos2.x &&
               pos1.y < pos2.y + pos2.height &&
               pos1.y + pos1.height > pos2.y;
    }
    
    /**
     * Handle collision between two entities
     */
    handleCollision(entity1, entity2) {
        // Emit collision event
        this.eventSystem?.emit('COLLISION', { entity1, entity2 });
        
        // Handle specific collision types
        if (entity1.type === 'BULLET' && entity2.type === 'ENEMY') {
            // Apply damage to enemy
            const enemyObject = this.enemies.get(entity2.id);
            if (enemyObject) {
                const destroyed = enemyObject.takeDamage(1);
                entity2.health = enemyObject.health;
                
                if (destroyed) {
                    this.removeEntity(entity2.id);
                }
            } else {
                // Fallback if no enemy object
                this.removeEntity(entity2.id);
            }
            
            this.removeEntity(entity1.id);
        } else if (entity1.type === 'AIRPLANE' && entity2.type === 'ENEMY') {
            // Check if player has shield
            if (entity1.shield) {
                // Shield absorbs the hit - remove enemy but don't damage player
                this.removeEntity(entity2.id);
                // Could emit shield hit event for effects
                this.eventSystem?.emit('SHIELD_HIT', { airplane: entity1, enemy: entity2 });
            } else {
                // Game over collision
                this.eventSystem?.emit('PLAYER_HIT', { airplane: entity1, enemy: entity2 });
            }
        } else if (entity1.type === 'ENEMY' && entity2.type === 'AIRPLANE') {
            // Symmetric case: enemy hits airplane
            // Check if player has shield
            if (entity2.shield) {
                // Shield absorbs the hit - remove enemy but don't damage player
                this.removeEntity(entity1.id);
                // Could emit shield hit event for effects
                this.eventSystem?.emit('SHIELD_HIT', { airplane: entity2, enemy: entity1 });
            } else {
                // Game over collision
                this.eventSystem?.emit('PLAYER_HIT', { airplane: entity2, enemy: entity1 });
            }
        } else if (entity1.type === 'AIRPLANE' && entity2.type === 'POWERUP') {
            this.removeEntity(entity2.id);
            this.eventSystem?.emit('PLAYER_POWERUP', { airplane: entity1, powerUp: entity2 });
        } else if (entity1.type === 'POWERUP' && entity2.type === 'AIRPLANE') {
            // Symmetric case: powerup collected by airplane
            this.removeEntity(entity1.id);
            this.eventSystem?.emit('PLAYER_POWERUP', { airplane: entity2, powerUp: entity1 });
        }
    }
    
    /**
     * Return entity to pool
     */
    returnToPool(entity) {
        const pool = this.entityPools.get(entity.type);
        if (pool && pool.length < 50) { // Limit pool size
            // Reset entity properties
            entity.active = false;
            pool.push(entity);
        }
    }
    
    /**
     * Get entity from pool
     */
    getFromPool(type) {
        const pool = this.entityPools.get(type);
        if (pool && pool.length > 0) {
            return pool.pop();
        }
        return null;
    }
    
    /**
     * Clean up inactive entities
     */
    cleanup() {
        const toRemove = [];
        
        this.entities.forEach((entity, id) => {
            if (!entity.active) {
                toRemove.push(id);
            }
        });
        
        toRemove.forEach(id => {
            this.entities.delete(id);
        });
    }
    
    /**
     * Handle bullet-enemy collision
     */
    handleBulletEnemyCollision(bullet, enemy) {
        let destroyed = false;
        
        // Apply damage to enemy
        const enemyObject = this.enemies.get(enemy.id);
        if (enemyObject) {
            destroyed = enemyObject.takeDamage(1);
            enemy.health = enemyObject.health;
            
            if (destroyed) {
                this.removeEntity(enemy.id);
            }
        } else {
            // Fallback if no enemy object
            destroyed = true;
            this.removeEntity(enemy.id);
        }
        
        this.removeEntity(bullet.id);
        
        // Emit collision event for game logic with destroyed status
        this.eventSystem?.emit('collision', { 
            entity1: bullet, 
            entity2: enemy, 
            destroyed: destroyed 
        });
    }
    
    /**
     * Handle airplane-enemy collision
     */
    handleAirplaneEnemyCollision(airplane, enemy) {
        // Check if player has shield
        if (airplane.shield) {
            // Shield absorbs the hit - remove enemy but don't damage player
            this.removeEntity(enemy.id);
            // Emit shield hit event for effects
            this.eventSystem?.emit('shield_hit', { airplane: airplane, enemy: enemy });
        } else {
            // Game over collision
            this.eventSystem?.emit('player_hit', { airplane: airplane, enemy: enemy });
        }
        
        // Emit collision event for game logic
        this.eventSystem?.emit('collision', { entity1: airplane, entity2: enemy });
    }
    
    /**
     * Handle airplane-powerup collision
     */
    handleAirplanePowerUpCollision(airplane, powerup) {
        this.removeEntity(powerup.id);
        this.eventSystem?.emit('player_powerup', { airplane: airplane, powerUp: powerup });
        
        // Emit collision event for game logic
        this.eventSystem?.emit('collision', { entity1: airplane, entity2: powerup });
    }
    
    /**
     * Get collision statistics
     */
    getCollisionStats() {
        return this.collisionManager.getStats();
    }
    
    /**
     * Get object pool statistics
     */
    getPoolStats() {
        return this.objectPools.getStats();
    }
    
    /**
     * Clear all entities
     */
    clear() {
        this.entities.clear();
        this.enemies.clear();
        this.collisionManager.clear();
        this.nextId = 1;
    }
}