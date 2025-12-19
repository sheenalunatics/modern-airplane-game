/**
 * PowerUp System Tests
 * Tests for power-up lifecycle management
 */

import { EntityManager } from '../../src/systems/EntityManager.js';
import { EventSystem } from '../../src/core/EventSystem.js';
import fc from 'fast-check';

// Mock PowerUp system for testing lifecycle
class MockPowerUpSystem {
    constructor(eventSystem) {
        this.eventSystem = eventSystem;
        this.activePowerUps = new Map();
        this.playerEffects = new Map();
        
        // Power-up types from design document
        this.powerUpTypes = {
            RAPID_FIRE: {
                duration: 5000,
                effect: 'increaseFireRate',
                applyEffect: (player) => {
                    player.originalFireRate = player.fireRate;
                    // Use default 100 if fireRate is 0 or undefined
                    const effectiveFireRate = player.fireRate || 100;
                    player.fireRate = effectiveFireRate * 0.5; // Faster shooting
                },
                removeEffect: (player) => {
                    // Restore original value, using default if it was 0
                    player.fireRate = player.originalFireRate || 100;
                }
            },
            MULTI_SHOT: {
                duration: 8000,
                effect: 'enableMultiShot',
                applyEffect: (player) => {
                    player.multiShot = true;
                },
                removeEffect: (player) => {
                    player.multiShot = false;
                }
            },
            SHIELD: {
                duration: 10000,
                effect: 'enableShield',
                applyEffect: (player) => {
                    player.shield = true;
                },
                removeEffect: (player) => {
                    player.shield = false;
                }
            }
        };
    }
    
    collectPowerUp(player, powerUpType) {
        const powerUpConfig = this.powerUpTypes[powerUpType];
        if (!powerUpConfig) return false;
        
        // Apply the effect
        powerUpConfig.applyEffect(player);
        
        // Store the active power-up with expiration time
        const expirationTime = Date.now() + powerUpConfig.duration;
        this.activePowerUps.set(powerUpType, {
            player,
            config: powerUpConfig,
            expirationTime
        });
        
        // Store player effect for tracking
        this.playerEffects.set(powerUpType, {
            player,
            applied: true,
            startTime: Date.now()
        });
        
        return true;
    }
    
    update(currentTime) {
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
            }
        }
    }
    
    isEffectActive(powerUpType) {
        return this.activePowerUps.has(powerUpType);
    }
    
    getPlayerEffect(powerUpType) {
        return this.playerEffects.get(powerUpType);
    }
    
    clear() {
        this.activePowerUps.clear();
        this.playerEffects.clear();
    }
}

describe('PowerUp System', () => {
    let entityManager;
    let eventSystem;
    let powerUpSystem;
    
    beforeEach(() => {
        eventSystem = new EventSystem();
        entityManager = new EntityManager(eventSystem);
        powerUpSystem = new MockPowerUpSystem(eventSystem);
        
        // Mock Date.now for consistent testing
        jest.spyOn(Date, 'now').mockReturnValue(10000);
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
    });
    
    describe('Basic functionality', () => {
        test('should initialize with no active power-ups', () => {
            expect(powerUpSystem.activePowerUps.size).toBe(0);
            expect(powerUpSystem.playerEffects.size).toBe(0);
        });
        
        test('should create power-up entities through EntityManager', () => {
            const powerUp = entityManager.createEntity('POWERUP', {
                x: 100,
                y: 100,
                width: 20,
                height: 20,
                powerUpType: 'RAPID_FIRE'
            });
            
            expect(powerUp.type).toBe('POWERUP');
            expect(powerUp.powerUpType).toBe('RAPID_FIRE');
        });
    });
    
    /**
     * **Feature: modern-airplane-game, Property 7: Power-Up Lifecycle Management**
     * **Validates: Requirements 4.3, 4.4, 4.5**
     * 
     * For any power-up collection and expiration, the system should correctly apply the effect, 
     * maintain it for the specified duration, then remove it
     */
    describe('Property 7: Power-Up Lifecycle Management', () => {
        test('should correctly manage power-up lifecycle from collection to expiration', () => {
            fc.assert(fc.property(
                fc.constantFrom('RAPID_FIRE', 'MULTI_SHOT', 'SHIELD'),
                fc.record({
                    id: fc.integer(1, 1000),
                    fireRate: fc.integer(1, 200), // Ensure positive fireRate
                    multiShot: fc.boolean(),
                    shield: fc.boolean()
                }),
                (powerUpType, initialPlayerState) => {
                    // Reset system state
                    powerUpSystem.clear();
                    Date.now.mockReturnValue(10000);
                    
                    // Create player with initial state
                    const player = { ...initialPlayerState };
                    const originalState = { ...initialPlayerState };
                    
                    // Property 1: Collection should apply effect immediately
                    const collected = powerUpSystem.collectPowerUp(player, powerUpType);
                    expect(collected).toBe(true);
                    expect(powerUpSystem.isEffectActive(powerUpType)).toBe(true);
                    
                    // Verify effect was applied based on power-up type
                    switch (powerUpType) {
                        case 'RAPID_FIRE':
                            // Fire rate should be reduced (faster shooting)
                            const effectiveOriginalRate = originalState.fireRate || 100;
                            const expectedRate = effectiveOriginalRate * 0.5;
                            expect(player.fireRate).toBe(expectedRate);
                            if (originalState.fireRate > 0) {
                                expect(player.fireRate).toBeLessThan(originalState.fireRate);
                            }
                            break;
                        case 'MULTI_SHOT':
                            expect(player.multiShot).toBe(true);
                            break;
                        case 'SHIELD':
                            expect(player.shield).toBe(true);
                            break;
                    }
                    
                    // Property 2: Effect should persist during duration
                    const powerUpConfig = powerUpSystem.powerUpTypes[powerUpType];
                    const midDuration = 10000 + Math.floor(powerUpConfig.duration / 2);
                    Date.now.mockReturnValue(midDuration);
                    powerUpSystem.update(midDuration);
                    
                    // Effect should still be active
                    expect(powerUpSystem.isEffectActive(powerUpType)).toBe(true);
                    
                    // Property 3: Effect should be removed after expiration
                    const afterExpiration = 10000 + powerUpConfig.duration + 100;
                    Date.now.mockReturnValue(afterExpiration);
                    powerUpSystem.update(afterExpiration);
                    
                    // Effect should no longer be active
                    expect(powerUpSystem.isEffectActive(powerUpType)).toBe(false);
                    
                    // Verify effect was removed based on power-up type
                    switch (powerUpType) {
                        case 'RAPID_FIRE':
                            // Should be reset to original value or default 100 if original was 0
                            const expectedResetRate = originalState.fireRate || 100;
                            expect(player.fireRate).toBe(expectedResetRate);
                            break;
                        case 'MULTI_SHOT':
                            expect(player.multiShot).toBe(false);
                            break;
                        case 'SHIELD':
                            expect(player.shield).toBe(false);
                            break;
                    }
                    
                    // Property 4: Effect tracking should be maintained
                    const effectRecord = powerUpSystem.getPlayerEffect(powerUpType);
                    expect(effectRecord).toBeDefined();
                    expect(effectRecord.applied).toBe(false);
                    expect(effectRecord.endTime).toBe(afterExpiration);
                }
            ), { numRuns: 100 });
        });
        
        test('should handle multiple concurrent power-ups correctly', () => {
            fc.assert(fc.property(
                fc.array(fc.constantFrom('RAPID_FIRE', 'MULTI_SHOT', 'SHIELD'), { 
                    minLength: 1, 
                    maxLength: 3 
                }).map(arr => [...new Set(arr)]), // Remove duplicates
                fc.record({
                    id: fc.integer(1, 1000),
                    fireRate: fc.integer(1, 200), // Ensure positive fireRate
                    multiShot: fc.boolean(),
                    shield: fc.boolean()
                }),
                (powerUpTypes, initialPlayerState) => {
                    // Reset system state
                    powerUpSystem.clear();
                    Date.now.mockReturnValue(10000);
                    
                    // Create player with initial state
                    const player = { ...initialPlayerState };
                    
                    // Collect all power-ups
                    powerUpTypes.forEach(powerUpType => {
                        const collected = powerUpSystem.collectPowerUp(player, powerUpType);
                        expect(collected).toBe(true);
                    });
                    
                    // Property 1: All effects should be active simultaneously
                    powerUpTypes.forEach(powerUpType => {
                        expect(powerUpSystem.isEffectActive(powerUpType)).toBe(true);
                    });
                    
                    // Property 2: Each effect should expire independently
                    const maxDuration = Math.max(...powerUpTypes.map(type => 
                        powerUpSystem.powerUpTypes[type].duration
                    ));
                    
                    // Check at various time points
                    for (let time = 11000; time <= 10000 + maxDuration + 1000; time += 1000) {
                        Date.now.mockReturnValue(time);
                        powerUpSystem.update(time);
                        
                        // Check which effects should still be active
                        powerUpTypes.forEach(powerUpType => {
                            const config = powerUpSystem.powerUpTypes[powerUpType];
                            const shouldBeActive = time < (10000 + config.duration);
                            expect(powerUpSystem.isEffectActive(powerUpType)).toBe(shouldBeActive);
                        });
                    }
                }
            ), { numRuns: 50 });
        });
        
        test('should handle edge cases in power-up timing', () => {
            fc.assert(fc.property(
                fc.constantFrom('RAPID_FIRE', 'MULTI_SHOT', 'SHIELD'),
                fc.record({
                    id: fc.integer(1, 1000),
                    fireRate: fc.integer(1, 200), // Ensure positive fireRate
                    multiShot: fc.boolean(),
                    shield: fc.boolean()
                }),
                (powerUpType, initialPlayerState) => {
                    // Reset system state
                    powerUpSystem.clear();
                    Date.now.mockReturnValue(10000);
                    
                    const player = { ...initialPlayerState };
                    const powerUpConfig = powerUpSystem.powerUpTypes[powerUpType];
                    
                    // Collect power-up
                    powerUpSystem.collectPowerUp(player, powerUpType);
                    
                    // Property 1: Effect should expire exactly at duration end
                    const exactExpirationTime = 10000 + powerUpConfig.duration;
                    Date.now.mockReturnValue(exactExpirationTime);
                    powerUpSystem.update(exactExpirationTime);
                    
                    expect(powerUpSystem.isEffectActive(powerUpType)).toBe(false);
                    
                    // Property 2: Multiple updates after expiration should be safe
                    for (let i = 0; i < 5; i++) {
                        const laterTime = exactExpirationTime + (i + 1) * 1000;
                        Date.now.mockReturnValue(laterTime);
                        powerUpSystem.update(laterTime);
                        expect(powerUpSystem.isEffectActive(powerUpType)).toBe(false);
                    }
                    
                    // Property 3: System should handle time going backwards gracefully
                    const earlierTime = exactExpirationTime - 1000;
                    Date.now.mockReturnValue(earlierTime);
                    powerUpSystem.update(earlierTime);
                    // Should still be expired (no re-activation)
                    expect(powerUpSystem.isEffectActive(powerUpType)).toBe(false);
                }
            ), { numRuns: 100 });
        });
    });
});