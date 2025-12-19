/**
 * Tests for SpatialPartitioning and CollisionManager
 */
import { SpatialGrid, CollisionManager } from '../../src/systems/SpatialPartitioning.js';

describe('SpatialGrid', () => {
    let grid;
    
    const createEntity = (id, x, y, width = 32, height = 32) => ({
        id,
        position: { x, y, width, height }
    });
    
    beforeEach(() => {
        grid = new SpatialGrid(800, 600, 64); // 800x600 with 64px cells
    });
    
    describe('Initialization', () => {
        test('should initialize with correct dimensions', () => {
            expect(grid.width).toBe(800);
            expect(grid.height).toBe(600);
            expect(grid.cellSize).toBe(64);
            expect(grid.cols).toBe(Math.ceil(800 / 64));
            expect(grid.rows).toBe(Math.ceil(600 / 64));
        });
        
        test('should initialize empty grid', () => {
            const stats = grid.getStats();
            expect(stats.totalCells).toBeGreaterThan(0);
            expect(stats.occupiedCells).toBe(0);
            expect(stats.totalEntities).toBe(0);
        });
    });
    
    describe('Cell Index Calculation', () => {
        test('should calculate correct cell index', () => {
            expect(grid.getCellIndex(0, 0)).toBe(0);
            expect(grid.getCellIndex(64, 0)).toBe(1);
            expect(grid.getCellIndex(0, 64)).toBe(grid.cols);
        });
        
        test('should return -1 for out of bounds coordinates', () => {
            expect(grid.getCellIndex(-10, 0)).toBe(-1);
            expect(grid.getCellIndex(0, -10)).toBe(-1);
            expect(grid.getCellIndex(1000, 0)).toBe(-1);
            expect(grid.getCellIndex(0, 1000)).toBe(-1);
        });
    });
    
    describe('Entity Management', () => {
        test('should insert entity into correct cells', () => {
            const entity = createEntity(1, 50, 50);
            grid.insert(entity);
            
            const stats = grid.getStats();
            expect(stats.occupiedCells).toBeGreaterThanOrEqual(1);
            expect(stats.totalEntities).toBeGreaterThanOrEqual(1); // Entity may span multiple cells
        });
        
        test('should handle entities spanning multiple cells', () => {
            const largeEntity = createEntity(1, 60, 60, 80, 80);
            grid.insert(largeEntity);
            
            const stats = grid.getStats();
            expect(stats.occupiedCells).toBeGreaterThan(1);
        });
        
        test('should remove entity from grid', () => {
            const entity = createEntity(1, 50, 50);
            grid.insert(entity);
            grid.remove(entity);
            
            const stats = grid.getStats();
            expect(stats.occupiedCells).toBe(0);
            expect(stats.totalEntities).toBe(0);
        });
        
        test('should update entity position', () => {
            const entity = createEntity(1, 50, 50);
            grid.insert(entity);
            
            // Move entity
            entity.position.x = 200;
            entity.position.y = 200;
            grid.update(entity);
            
            const nearby = grid.getNearbyEntities(entity);
            expect(nearby).toHaveLength(0); // Should find itself but exclude it
        });
    });
    
    describe('Nearby Entity Search', () => {
        test('should find nearby entities', () => {
            const entity1 = createEntity(1, 50, 50);
            const entity2 = createEntity(2, 60, 60);
            const entity3 = createEntity(3, 500, 500);
            
            grid.insert(entity1);
            grid.insert(entity2);
            grid.insert(entity3);
            
            const nearby = grid.getNearbyEntities(entity1);
            expect(nearby).toContain(entity2);
            expect(nearby).not.toContain(entity3);
        });
        
        test('should exclude self from nearby entities', () => {
            const entity = createEntity(1, 50, 50);
            grid.insert(entity);
            
            const nearby = grid.getNearbyEntities(entity);
            expect(nearby).not.toContain(entity);
        });
    });
    
    describe('Region Search', () => {
        test('should find entities in specified region', () => {
            const entity1 = createEntity(1, 50, 50);
            const entity2 = createEntity(2, 100, 100);
            const entity3 = createEntity(3, 500, 500);
            
            grid.insert(entity1);
            grid.insert(entity2);
            grid.insert(entity3);
            
            const entitiesInRegion = grid.getEntitiesInRegion(0, 0, 200, 200);
            expect(entitiesInRegion).toContain(entity1);
            expect(entitiesInRegion).toContain(entity2);
            expect(entitiesInRegion).not.toContain(entity3);
        });
    });
    
    describe('Grid Statistics', () => {
        test('should provide accurate statistics', () => {
            const entity1 = createEntity(1, 50, 50);
            const entity2 = createEntity(2, 60, 60);
            
            grid.insert(entity1);
            grid.insert(entity2);
            
            const stats = grid.getStats();
            expect(stats.totalEntities).toBeGreaterThanOrEqual(2); // Entities may span multiple cells
            expect(stats.occupiedCells).toBeGreaterThan(0);
            expect(stats.maxEntitiesPerCell).toBeGreaterThan(0);
        });
    });
});

describe('CollisionManager', () => {
    let collisionManager;
    
    const createEntity = (id, type, x, y, width = 32, height = 32) => ({
        id,
        type,
        active: true,
        position: { x, y, width, height }
    });
    
    beforeEach(() => {
        collisionManager = new CollisionManager(800, 600, 64);
    });
    
    describe('Collision Registration', () => {
        test('should register collision callbacks', () => {
            const callback = jest.fn();
            collisionManager.registerCollision('BULLET', 'ENEMY', callback);
            
            expect(collisionManager.collisionCallbacks.size).toBe(1);
        });
        
        test('should handle collision key ordering consistently', () => {
            const callback1 = jest.fn();
            const callback2 = jest.fn();
            
            collisionManager.registerCollision('BULLET', 'ENEMY', callback1);
            collisionManager.registerCollision('ENEMY', 'BULLET', callback2);
            
            // Should overwrite the first callback due to consistent key ordering
            expect(collisionManager.collisionCallbacks.size).toBe(1);
        });
    });
    
    describe('Collision Detection', () => {
        test('should detect collisions between entities', () => {
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const enemy = createEntity(2, 'ENEMY', 52, 52, 32, 32);
            
            expect(collisionManager.isColliding(bullet, enemy)).toBe(true);
        });
        
        test('should not detect collisions for non-overlapping entities', () => {
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const enemy = createEntity(2, 'ENEMY', 200, 200, 32, 32);
            
            expect(collisionManager.isColliding(bullet, enemy)).toBe(false);
        });
        
        test('should process collisions and call callbacks', () => {
            const callback = jest.fn();
            collisionManager.registerCollision('BULLET', 'ENEMY', callback);
            
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const enemy = createEntity(2, 'ENEMY', 52, 52, 32, 32);
            const entities = [bullet, enemy];
            
            const collisionCount = collisionManager.processCollisions(entities);
            
            expect(collisionCount).toBe(1);
            expect(callback).toHaveBeenCalledWith(bullet, enemy);
        });
        
        test('should not process collisions without registered callbacks', () => {
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const powerup = createEntity(2, 'POWERUP', 52, 52, 24, 24);
            const entities = [bullet, powerup];
            
            const collisionCount = collisionManager.processCollisions(entities);
            
            expect(collisionCount).toBe(0);
        });
        
        test('should avoid duplicate collision checks', () => {
            const callback = jest.fn();
            collisionManager.registerCollision('BULLET', 'ENEMY', callback);
            
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const enemy1 = createEntity(2, 'ENEMY', 52, 52, 32, 32);
            const enemy2 = createEntity(3, 'ENEMY', 200, 200, 32, 32); // Move farther apart
            const entities = [bullet, enemy1, enemy2];
            
            collisionManager.processCollisions(entities);
            
            // Should only be called once (bullet-enemy1) since enemy2 is far away
            expect(callback).toHaveBeenCalledTimes(1);
        });
    });
    
    describe('Spatial Optimization', () => {
        test('should only check nearby entities for collisions', () => {
            const callback = jest.fn();
            collisionManager.registerCollision('BULLET', 'ENEMY', callback);
            
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const nearEnemy = createEntity(2, 'ENEMY', 52, 52, 32, 32);
            const farEnemy = createEntity(3, 'ENEMY', 500, 500, 32, 32);
            const entities = [bullet, nearEnemy, farEnemy];
            
            collisionManager.processCollisions(entities);
            
            // Should only detect collision with near enemy
            expect(callback).toHaveBeenCalledTimes(1);
            expect(callback).toHaveBeenCalledWith(bullet, nearEnemy);
        });
    });
    
    describe('Entity Search', () => {
        test('should find entities near a point', () => {
            const entity1 = createEntity(1, 'ENEMY', 50, 50);
            const entity2 = createEntity(2, 'ENEMY', 100, 100);
            const entity3 = createEntity(3, 'ENEMY', 500, 500);
            const entities = [entity1, entity2, entity3];
            
            collisionManager.updateGrid(entities);
            const nearbyEntities = collisionManager.getEntitiesNearPoint(60, 60, 50);
            
            expect(nearbyEntities).toContain(entity1);
            expect(nearbyEntities).not.toContain(entity3);
        });
    });
    
    describe('Statistics', () => {
        test('should provide collision statistics', () => {
            const callback = jest.fn();
            collisionManager.registerCollision('BULLET', 'ENEMY', callback);
            
            const bullet = createEntity(1, 'BULLET', 50, 50, 4, 10);
            const enemy = createEntity(2, 'ENEMY', 52, 52, 32, 32);
            const entities = [bullet, enemy];
            
            collisionManager.processCollisions(entities);
            const stats = collisionManager.getStats();
            
            expect(stats.registeredCollisionTypes).toBe(1);
            expect(stats.lastFrameCollisionPairs).toBeGreaterThan(0);
        });
    });
    
    describe('Cleanup', () => {
        test('should clear all collision data', () => {
            const entity = createEntity(1, 'ENEMY', 50, 50);
            collisionManager.updateGrid([entity]);
            
            collisionManager.clear();
            
            const stats = collisionManager.getStats();
            expect(stats.totalEntities).toBe(0);
            expect(stats.occupiedCells).toBe(0);
        });
    });
});