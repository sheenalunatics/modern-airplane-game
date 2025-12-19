/**
 * ObjectPool - Generic object pooling system for performance optimization
 */
export class ObjectPool {
    constructor(createFn, resetFn, initialSize = 10, maxSize = 100) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.maxSize = maxSize;
        this.pool = [];
        this.activeObjects = new Set();
        
        // Pre-populate pool
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(this.createFn());
        }
    }
    
    /**
     * Get object from pool
     */
    acquire() {
        let obj;
        
        if (this.pool.length > 0) {
            obj = this.pool.pop();
        } else {
            obj = this.createFn();
        }
        
        this.activeObjects.add(obj);
        return obj;
    }
    
    /**
     * Return object to pool
     */
    release(obj) {
        if (!this.activeObjects.has(obj)) {
            return; // Object not from this pool
        }
        
        this.activeObjects.delete(obj);
        
        // Reset object state
        if (this.resetFn) {
            this.resetFn(obj);
        }
        
        // Add back to pool if not at max capacity
        if (this.pool.length < this.maxSize) {
            this.pool.push(obj);
        }
    }
    
    /**
     * Get pool statistics
     */
    getStats() {
        return {
            poolSize: this.pool.length,
            activeCount: this.activeObjects.size,
            totalCreated: this.pool.length + this.activeObjects.size
        };
    }
    
    /**
     * Clear all objects
     */
    clear() {
        this.pool = [];
        this.activeObjects.clear();
    }
}

/**
 * PoolManager - Manages multiple object pools
 */
export class PoolManager {
    constructor() {
        this.pools = new Map();
    }
    
    /**
     * Create a new pool
     */
    createPool(name, createFn, resetFn, initialSize = 10, maxSize = 100) {
        const pool = new ObjectPool(createFn, resetFn, initialSize, maxSize);
        this.pools.set(name, pool);
        return pool;
    }
    
    /**
     * Get pool by name
     */
    getPool(name) {
        return this.pools.get(name);
    }
    
    /**
     * Acquire object from named pool
     */
    acquire(poolName) {
        const pool = this.pools.get(poolName);
        return pool ? pool.acquire() : null;
    }
    
    /**
     * Release object to named pool
     */
    release(poolName, obj) {
        const pool = this.pools.get(poolName);
        if (pool) {
            pool.release(obj);
        }
    }
    
    /**
     * Get statistics for all pools
     */
    getAllStats() {
        const stats = {};
        this.pools.forEach((pool, name) => {
            stats[name] = pool.getStats();
        });
        return stats;
    }
    
    /**
     * Clear all pools
     */
    clearAll() {
        this.pools.forEach(pool => pool.clear());
    }
}

/**
 * Pre-configured pools for common game objects
 */
export class GameObjectPools {
    constructor() {
        this.poolManager = new PoolManager();
        this.setupPools();
    }
    
    /**
     * Setup common game object pools
     */
    setupPools() {
        // Bullet pool
        this.poolManager.createPool(
            'bullets',
            () => ({
                id: 0,
                type: 'BULLET',
                active: false,
                position: { x: 0, y: 0, width: 4, height: 10 },
                velocity: { x: 0, y: 0 }
            }),
            (bullet) => {
                bullet.active = false;
                bullet.position.x = 0;
                bullet.position.y = 0;
                bullet.velocity.x = 0;
                bullet.velocity.y = 0;
            },
            20, // initial size
            100 // max size
        );
        
        // Enemy pool
        this.poolManager.createPool(
            'enemies',
            () => ({
                id: 0,
                type: 'ENEMY',
                active: false,
                position: { x: 0, y: 0, width: 32, height: 32 },
                velocity: { x: 0, y: 0 },
                health: 1,
                maxHealth: 1,
                enemyType: 'FLY',
                points: 10,
                color: '#00ff00'
            }),
            (enemy) => {
                enemy.active = false;
                enemy.position.x = 0;
                enemy.position.y = 0;
                enemy.velocity.x = 0;
                enemy.velocity.y = 0;
                enemy.health = 1;
                enemy.maxHealth = 1;
                enemy.enemyType = 'FLY';
                enemy.points = 10;
                enemy.color = '#00ff00';
            },
            15, // initial size
            50  // max size
        );
        
        // Power-up pool
        this.poolManager.createPool(
            'powerups',
            () => ({
                id: 0,
                type: 'POWERUP',
                active: false,
                position: { x: 0, y: 0, width: 24, height: 24 },
                velocity: { x: 0, y: 0 },
                powerUpType: 'RAPID_FIRE',
                color: '#ff00ff'
            }),
            (powerup) => {
                powerup.active = false;
                powerup.position.x = 0;
                powerup.position.y = 0;
                powerup.velocity.x = 0;
                powerup.velocity.y = 0;
                powerup.powerUpType = 'RAPID_FIRE';
                powerup.color = '#ff00ff';
            },
            5,  // initial size
            20  // max size
        );
        
        // Particle pool
        this.poolManager.createPool(
            'particles',
            () => ({
                id: 0,
                active: false,
                position: { x: 0, y: 0 },
                velocity: { x: 0, y: 0 },
                size: 2,
                currentSize: 2,
                color: '#ffffff',
                alpha: 1.0,
                duration: 500,
                gravity: 0,
                startTime: 0
            }),
            (particle) => {
                particle.active = false;
                particle.position.x = 0;
                particle.position.y = 0;
                particle.velocity.x = 0;
                particle.velocity.y = 0;
                particle.size = 2;
                particle.currentSize = 2;
                particle.color = '#ffffff';
                particle.alpha = 1.0;
                particle.duration = 500;
                particle.gravity = 0;
                particle.startTime = 0;
            },
            50,  // initial size
            200  // max size
        );
        
        // Effect pool
        this.poolManager.createPool(
            'effects',
            () => ({
                id: 0,
                type: 'EXPLOSION',
                active: false,
                position: { x: 0, y: 0 },
                properties: {},
                startTime: 0,
                duration: 1000
            }),
            (effect) => {
                effect.active = false;
                effect.type = 'EXPLOSION';
                effect.position.x = 0;
                effect.position.y = 0;
                effect.properties = {};
                effect.startTime = 0;
                effect.duration = 1000;
            },
            20, // initial size
            50  // max size
        );
    }
    
    /**
     * Get bullet from pool
     */
    getBullet() {
        return this.poolManager.acquire('bullets');
    }
    
    /**
     * Return bullet to pool
     */
    releaseBullet(bullet) {
        this.poolManager.release('bullets', bullet);
    }
    
    /**
     * Get enemy from pool
     */
    getEnemy() {
        return this.poolManager.acquire('enemies');
    }
    
    /**
     * Return enemy to pool
     */
    releaseEnemy(enemy) {
        this.poolManager.release('enemies', enemy);
    }
    
    /**
     * Get power-up from pool
     */
    getPowerUp() {
        return this.poolManager.acquire('powerups');
    }
    
    /**
     * Return power-up to pool
     */
    releasePowerUp(powerup) {
        this.poolManager.release('powerups', powerup);
    }
    
    /**
     * Get particle from pool
     */
    getParticle() {
        return this.poolManager.acquire('particles');
    }
    
    /**
     * Return particle to pool
     */
    releaseParticle(particle) {
        this.poolManager.release('particles', particle);
    }
    
    /**
     * Get effect from pool
     */
    getEffect() {
        return this.poolManager.acquire('effects');
    }
    
    /**
     * Return effect to pool
     */
    releaseEffect(effect) {
        this.poolManager.release('effects', effect);
    }
    
    /**
     * Get all pool statistics
     */
    getStats() {
        return this.poolManager.getAllStats();
    }
    
    /**
     * Clear all pools
     */
    clear() {
        this.poolManager.clearAll();
    }
}