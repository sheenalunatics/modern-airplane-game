/**
 * Tests for ObjectPool and GameObjectPools
 */
import { ObjectPool, PoolManager, GameObjectPools } from '../../src/systems/ObjectPool.js';

describe('ObjectPool', () => {
    let pool;
    
    const createFn = () => ({ id: 0, active: false, value: 0 });
    const resetFn = (obj) => {
        obj.active = false;
        obj.value = 0;
    };
    
    beforeEach(() => {
        pool = new ObjectPool(createFn, resetFn, 5, 20);
    });
    
    describe('Initialization', () => {
        test('should pre-populate pool with initial objects', () => {
            const stats = pool.getStats();
            expect(stats.poolSize).toBe(5);
            expect(stats.activeCount).toBe(0);
        });
    });
    
    describe('Object Acquisition', () => {
        test('should acquire object from pool', () => {
            const obj = pool.acquire();
            
            expect(obj).toBeDefined();
            expect(obj.id).toBe(0);
            
            const stats = pool.getStats();
            expect(stats.poolSize).toBe(4);
            expect(stats.activeCount).toBe(1);
        });
        
        test('should create new object when pool is empty', () => {
            // Acquire all pre-populated objects
            for (let i = 0; i < 5; i++) {
                pool.acquire();
            }
            
            // This should create a new object
            const obj = pool.acquire();
            expect(obj).toBeDefined();
            
            const stats = pool.getStats();
            expect(stats.poolSize).toBe(0);
            expect(stats.activeCount).toBe(6);
        });
    });
    
    describe('Object Release', () => {
        test('should return object to pool', () => {
            const obj = pool.acquire();
            obj.value = 42; // Modify object
            
            pool.release(obj);
            
            const stats = pool.getStats();
            expect(stats.poolSize).toBe(5);
            expect(stats.activeCount).toBe(0);
            expect(obj.value).toBe(0); // Should be reset
        });
        
        test('should not exceed max pool size', () => {
            // Fill pool beyond max size
            const objects = [];
            for (let i = 0; i < 25; i++) {
                objects.push(pool.acquire());
            }
            
            // Release all objects
            objects.forEach(obj => pool.release(obj));
            
            const stats = pool.getStats();
            expect(stats.poolSize).toBeLessThanOrEqual(20); // Max size
        });
        
        test('should ignore objects not from this pool', () => {
            const foreignObj = { id: 999 };
            
            pool.release(foreignObj);
            
            const stats = pool.getStats();
            expect(stats.poolSize).toBe(5); // Unchanged
        });
    });
    
    describe('Pool Management', () => {
        test('should clear all objects', () => {
            pool.acquire();
            pool.acquire();
            
            pool.clear();
            
            const stats = pool.getStats();
            expect(stats.poolSize).toBe(0);
            expect(stats.activeCount).toBe(0);
        });
    });
});

describe('PoolManager', () => {
    let poolManager;
    
    beforeEach(() => {
        poolManager = new PoolManager();
    });
    
    describe('Pool Creation', () => {
        test('should create named pools', () => {
            const createFn = () => ({ type: 'test' });
            const resetFn = (obj) => { obj.type = 'test'; };
            
            const pool = poolManager.createPool('test', createFn, resetFn, 3, 10);
            
            expect(pool).toBeDefined();
            expect(poolManager.getPool('test')).toBe(pool);
        });
    });
    
    describe('Object Management', () => {
        beforeEach(() => {
            poolManager.createPool(
                'bullets',
                () => ({ type: 'bullet', x: 0, y: 0 }),
                (obj) => { obj.x = 0; obj.y = 0; },
                2, 5
            );
        });
        
        test('should acquire objects from named pool', () => {
            const bullet = poolManager.acquire('bullets');
            
            expect(bullet).toBeDefined();
            expect(bullet.type).toBe('bullet');
        });
        
        test('should release objects to named pool', () => {
            const bullet = poolManager.acquire('bullets');
            bullet.x = 100;
            
            poolManager.release('bullets', bullet);
            
            expect(bullet.x).toBe(0); // Should be reset
        });
        
        test('should return null for non-existent pool', () => {
            const obj = poolManager.acquire('nonexistent');
            expect(obj).toBeNull();
        });
    });
    
    describe('Statistics', () => {
        test('should provide statistics for all pools', () => {
            poolManager.createPool('test1', () => ({}), null, 2, 5);
            poolManager.createPool('test2', () => ({}), null, 3, 8);
            
            const stats = poolManager.getAllStats();
            
            expect(stats.test1).toBeDefined();
            expect(stats.test2).toBeDefined();
            expect(stats.test1.poolSize).toBe(2);
            expect(stats.test2.poolSize).toBe(3);
        });
    });
});

describe('GameObjectPools', () => {
    let gameObjectPools;
    
    beforeEach(() => {
        gameObjectPools = new GameObjectPools();
    });
    
    describe('Bullet Pool', () => {
        test('should provide bullet objects', () => {
            const bullet = gameObjectPools.getBullet();
            
            expect(bullet).toBeDefined();
            expect(bullet.type).toBe('BULLET');
            expect(bullet.position.width).toBe(4);
            expect(bullet.position.height).toBe(10);
        });
        
        test('should reset bullet properties on release', () => {
            const bullet = gameObjectPools.getBullet();
            bullet.position.x = 100;
            bullet.velocity.x = 50;
            
            gameObjectPools.releaseBullet(bullet);
            
            expect(bullet.position.x).toBe(0);
            expect(bullet.velocity.x).toBe(0);
        });
    });
    
    describe('Enemy Pool', () => {
        test('should provide enemy objects', () => {
            const enemy = gameObjectPools.getEnemy();
            
            expect(enemy).toBeDefined();
            expect(enemy.type).toBe('ENEMY');
            expect(enemy.enemyType).toBe('FLY');
            expect(enemy.health).toBe(1);
        });
        
        test('should reset enemy properties on release', () => {
            const enemy = gameObjectPools.getEnemy();
            enemy.position.x = 200;
            enemy.health = 3;
            enemy.enemyType = 'UFO';
            
            gameObjectPools.releaseEnemy(enemy);
            
            expect(enemy.position.x).toBe(0);
            expect(enemy.health).toBe(1);
            expect(enemy.enemyType).toBe('FLY');
        });
    });
    
    describe('PowerUp Pool', () => {
        test('should provide power-up objects', () => {
            const powerup = gameObjectPools.getPowerUp();
            
            expect(powerup).toBeDefined();
            expect(powerup.type).toBe('POWERUP');
            expect(powerup.powerUpType).toBe('RAPID_FIRE');
        });
    });
    
    describe('Particle Pool', () => {
        test('should provide particle objects', () => {
            const particle = gameObjectPools.getParticle();
            
            expect(particle).toBeDefined();
            expect(particle.size).toBe(2);
            expect(particle.alpha).toBe(1.0);
        });
    });
    
    describe('Effect Pool', () => {
        test('should provide effect objects', () => {
            const effect = gameObjectPools.getEffect();
            
            expect(effect).toBeDefined();
            expect(effect.type).toBe('EXPLOSION');
            expect(effect.duration).toBe(1000);
        });
    });
    
    describe('Pool Statistics', () => {
        test('should provide comprehensive statistics', () => {
            // Use some objects
            gameObjectPools.getBullet();
            gameObjectPools.getEnemy();
            gameObjectPools.getParticle();
            
            const stats = gameObjectPools.getStats();
            
            expect(stats.bullets).toBeDefined();
            expect(stats.enemies).toBeDefined();
            expect(stats.particles).toBeDefined();
            expect(stats.bullets.activeCount).toBe(1);
            expect(stats.enemies.activeCount).toBe(1);
            expect(stats.particles.activeCount).toBe(1);
        });
    });
    
    describe('Pool Clearing', () => {
        test('should clear all pools', () => {
            // Use some objects
            gameObjectPools.getBullet();
            gameObjectPools.getEnemy();
            
            gameObjectPools.clear();
            
            const stats = gameObjectPools.getStats();
            expect(stats.bullets.activeCount).toBe(0);
            expect(stats.enemies.activeCount).toBe(0);
        });
    });
});