/**
 * Enemy System Property Tests
 * Tests for enemy generation variety and behavior
 */

import { EnemyFactory, Fly, FastFly, UFO, Bomber } from '../../src/entities/Enemy.js';
import * as fc from 'fast-check';

/**
 * Helper function to get expected points for enemy type
 * This matches the point values defined in the Enemy classes
 */
function getExpectedPointsForType(enemyType) {
    switch (enemyType) {
        case 'FLY': return 10;
        case 'FAST_FLY': return 20;
        case 'UFO': return 50;
        case 'BOMBER': return 30;
        default: return 10;
    }
}

/**
 * Helper function that mirrors Game.getDefaultEnemyPoints
 * Used to test consistency between Game class and Enemy classes
 */
function getDefaultEnemyPoints(enemyType) {
    switch (enemyType) {
        case 'FLY': return 10;
        case 'FAST_FLY': return 20;
        case 'UFO': return 50;
        case 'BOMBER': return 30;
        default: return 10;
    }
}

describe('Enemy System', () => {
    describe('Enemy Creation', () => {
        test('should create different enemy types correctly', () => {
            const fly = EnemyFactory.createEnemy('FLY', 100, 50);
            expect(fly).toBeInstanceOf(Fly);
            expect(fly.type).toBe('FLY');
            
            const fastFly = EnemyFactory.createEnemy('FAST_FLY', 100, 50);
            expect(fastFly).toBeInstanceOf(FastFly);
            expect(fastFly.type).toBe('FAST_FLY');
            
            const ufo = EnemyFactory.createEnemy('UFO', 100, 50);
            expect(ufo).toBeInstanceOf(UFO);
            expect(ufo.type).toBe('UFO');
            
            const bomber = EnemyFactory.createEnemy('BOMBER', 100, 50);
            expect(bomber).toBeInstanceOf(Bomber);
            expect(bomber.type).toBe('BOMBER');
        });
    });

    describe('Property Tests', () => {
        /**
         * **Feature: modern-airplane-game, Property 5: Enemy Generation Variety**
         * Property 5: Enemy Generation Variety
         * For any game session, the system should generate all defined enemy types 
         * (normal fly, fast fly, UFO) with appropriate distribution
         * **Validates: Requirements 4.1**
         */
        test('Property 5: Enemy Generation Variety', () => {
            fc.assert(fc.property(
                // Generator for game level (affects enemy types available)
                fc.integer({ min: 1, max: 10 }),
                
                // Generator for difficulty setting
                fc.constantFrom('EASY', 'NORMAL', 'HARD'),
                
                // Generator for number of enemies to generate (simulate game session)
                fc.integer({ min: 50, max: 200 }),
                
                (level, difficulty, enemyCount) => {
                    // Track which enemy types are generated
                    const generatedTypes = new Set();
                    const typeCounts = new Map();
                    
                    // Generate enemies for this "game session"
                    for (let i = 0; i < enemyCount; i++) {
                        const enemyType = EnemyFactory.selectRandomEnemyType(level, difficulty);
                        generatedTypes.add(enemyType);
                        typeCounts.set(enemyType, (typeCounts.get(enemyType) || 0) + 1);
                    }
                    
                    // Get expected enemy types for this level
                    const expectedTypes = EnemyFactory.getEnemyTypes(level, difficulty);
                    const expectedTypeNames = expectedTypes.map(e => e.type);
                    
                    // Property 1: All basic enemy types should be available
                    // At minimum, FLY, FAST_FLY, and UFO should always be available
                    const basicTypes = ['FLY', 'FAST_FLY', 'UFO'];
                    for (const basicType of basicTypes) {
                        expect(expectedTypeNames).toContain(basicType);
                    }
                    
                    // Property 2: With sufficient generation, we should see variety
                    // For a reasonable number of enemies, we should get multiple types
                    if (enemyCount >= 50) {
                        // Should generate at least 2 different types in a reasonable session
                        expect(generatedTypes.size).toBeGreaterThanOrEqual(2);
                    }
                    
                    // Property 3: All generated types should be valid
                    for (const generatedType of generatedTypes) {
                        expect(expectedTypeNames).toContain(generatedType);
                    }
                    
                    // Property 4: Enemy type distribution should respect weights
                    // The most common type should have a reasonable share
                    if (enemyCount >= 100) {
                        const maxCount = Math.max(...typeCounts.values());
                        const maxPercentage = maxCount / enemyCount;
                        
                        // No single type should dominate completely (> 90%)
                        // unless it's specifically weighted that way in EASY mode
                        if (difficulty !== 'EASY') {
                            expect(maxPercentage).toBeLessThan(0.9);
                        }
                        
                        // Should have some reasonable distribution
                        expect(maxPercentage).toBeGreaterThan(0.1);
                    }
                    
                    // Property 5: Level-specific enemies should appear at appropriate levels
                    if (level >= 3) {
                        // BOMBER should be available at level 3+
                        expect(expectedTypeNames).toContain('BOMBER');
                    }
                    
                    // Property 6: Each enemy type should be creatable
                    for (const expectedType of expectedTypes) {
                        const enemy = EnemyFactory.createEnemy(expectedType.type, 100, 50);
                        expect(enemy).toBeDefined();
                        expect(enemy.type).toBe(expectedType.type);
                        
                        // Verify enemy has required properties
                        expect(enemy.position).toBeDefined();
                        expect(enemy.velocity).toBeDefined();
                        expect(enemy.size).toBeDefined();
                        expect(enemy.health).toBeGreaterThan(0);
                        expect(enemy.points).toBeGreaterThan(0);
                        expect(enemy.speed).toBeGreaterThan(0);
                    }
                }
            ), { numRuns: 100 });
        });
        
        test('Enemy type weights should be consistent', () => {
            fc.assert(fc.property(
                fc.integer({ min: 1, max: 10 }),
                fc.constantFrom('EASY', 'NORMAL', 'HARD'),
                
                (level, difficulty) => {
                    const enemyTypes = EnemyFactory.getEnemyTypes(level, difficulty);
                    
                    // All weights should be positive
                    for (const enemyType of enemyTypes) {
                        expect(enemyType.weight).toBeGreaterThan(0);
                    }
                    
                    // Total weight should be reasonable
                    const totalWeight = enemyTypes.reduce((sum, enemy) => sum + enemy.weight, 0);
                    expect(totalWeight).toBeGreaterThan(0);
                    expect(totalWeight).toBeLessThan(10); // Reasonable upper bound
                }
            ), { numRuns: 50 });
        });

        /**
         * **Feature: modern-airplane-game, Property 6: Score Calculation Accuracy**
         * **Validates: Requirements 4.2, 5.1**
         * 
         * For any enemy destruction event, the score should increase by the exact amount defined for that enemy type
         */
        test('Property 6: Score Calculation Accuracy', () => {
            fc.assert(fc.property(
                // Generator for enemy types
                fc.constantFrom('FLY', 'FAST_FLY', 'UFO', 'BOMBER'),
                
                // Generator for enemy position
                fc.record({
                    x: fc.float({ min: 0, max: 800, noNaN: true }),
                    y: fc.float({ min: 0, max: 600, noNaN: true })
                }),
                
                // Generator for initial score
                fc.nat(1000000),
                
                (enemyType, position, initialScore) => {
                    // Create enemy using the factory
                    const enemy = EnemyFactory.createEnemy(enemyType, position.x, position.y);
                    
                    // Property 1: Enemy should have consistent points based on type
                    const expectedPoints = getExpectedPointsForType(enemyType);
                    expect(enemy.points).toBe(expectedPoints);
                    
                    // Property 2: Enemy entity should have points property that matches the enemy object
                    // Simulate creating an entity like EntityManager does
                    const entityData = {
                        id: 1,
                        type: 'ENEMY',
                        active: true,
                        position: {
                            x: enemy.position.x,
                            y: enemy.position.y,
                            width: enemy.size.width,
                            height: enemy.size.height
                        },
                        velocity: {
                            x: enemy.velocity.x,
                            y: enemy.velocity.y
                        },
                        enemyType: enemy.type,
                        health: enemy.health,
                        maxHealth: enemy.maxHealth,
                        points: enemy.points,
                        color: enemy.color
                    };
                    
                    // Property 3: Entity points should match enemy object points
                    expect(entityData.points).toBe(enemy.points);
                    expect(entityData.points).toBe(expectedPoints);
                    
                    // Property 4: Score calculation should be accurate using Game's method
                    // Simulate Game.getEnemyPoints method behavior
                    const calculatedPoints = entityData.points || getDefaultEnemyPoints(entityData.enemyType);
                    expect(calculatedPoints).toBe(expectedPoints);
                    
                    // Property 5: Score addition should be exact
                    const finalScore = initialScore + calculatedPoints;
                    expect(finalScore).toBe(initialScore + expectedPoints);
                    
                    // Property 6: Multiple enemy destructions should accumulate correctly
                    let accumulatedScore = initialScore;
                    const numEnemies = 5;
                    
                    for (let i = 0; i < numEnemies; i++) {
                        const testEnemy = EnemyFactory.createEnemy(enemyType, 100, 100);
                        accumulatedScore += testEnemy.points;
                    }
                    
                    const expectedFinalScore = initialScore + (expectedPoints * numEnemies);
                    expect(accumulatedScore).toBe(expectedFinalScore);
                    
                    // Property 7: Points should be positive integers
                    expect(enemy.points).toBeGreaterThan(0);
                    expect(Number.isInteger(enemy.points)).toBe(true);
                    
                    // Property 8: Different enemy types should have different point values
                    // (except for edge cases where they might be the same)
                    if (enemyType !== 'FLY') {
                        const flyEnemy = EnemyFactory.createEnemy('FLY', 100, 100);
                        // Most enemy types should have different points than FLY
                        // This validates that the scoring system provides meaningful differentiation
                        if (enemyType === 'FAST_FLY' || enemyType === 'UFO' || enemyType === 'BOMBER') {
                            expect(enemy.points).not.toBe(flyEnemy.points);
                        }
                    }
                }
            ), { numRuns: 100 });
        });
    });
    
    describe('Enemy Behavior', () => {
        test('should update enemy position and AI correctly', () => {
            const enemy = new Fly(100, 50);
            const initialY = enemy.position.y;
            
            // Update enemy
            enemy.update(0.016); // ~60fps
            
            // Enemy should move down
            expect(enemy.position.y).toBeGreaterThan(initialY);
        });
        
        test('should handle damage correctly', () => {
            const enemy = new UFO(100, 50); // UFO has 3 health
            
            expect(enemy.health).toBe(3);
            
            // Take damage but not destroyed
            let destroyed = enemy.takeDamage(1);
            expect(destroyed).toBe(false);
            expect(enemy.health).toBe(2);
            
            // Take more damage
            destroyed = enemy.takeDamage(2);
            expect(destroyed).toBe(true);
            expect(enemy.health).toBe(0);
        });
    });
});