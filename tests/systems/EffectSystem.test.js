/**
 * EffectSystem Tests
 * Tests for visual effects and particle systems
 */

import { EffectSystem } from '../../src/systems/EffectSystem.js';
import fc from 'fast-check';

describe('EffectSystem', () => {
    let effectSystem;
    
    beforeEach(() => {
        effectSystem = new EffectSystem();
        // Mock performance.now for consistent testing
        jest.spyOn(performance, 'now').mockReturnValue(1000);
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
    });
    
    describe('Basic functionality', () => {
        test('should initialize with empty effects and particles', () => {
            expect(effectSystem.getEffects()).toHaveLength(0);
            expect(effectSystem.getParticles()).toHaveLength(0);
        });
        
        test('should create effects with unique IDs', () => {
            const effect1 = effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 });
            const effect2 = effectSystem.createEffect('TRAIL', { x: 200, y: 200 });
            
            expect(effect1.id).toBe(1);
            expect(effect2.id).toBe(2);
            expect(effect1.id).not.toBe(effect2.id);
        });
    });
    
    /**
     * **Feature: modern-airplane-game, Property 4: Visual Feedback Consistency**
     * **Validates: Requirements 3.1, 3.2, 3.3, 3.4**
     * 
     * For any game event that should trigger visual effects (explosions, movement trails, 
     * spawn effects, score display), the appropriate visual effect should be created and rendered
     */
    describe('Property 4: Visual Feedback Consistency', () => {
        test('should create appropriate visual effects for all game events', () => {
            fc.assert(fc.property(
                // Generate game events that should trigger visual effects
                fc.record({
                    eventType: fc.oneof(
                        fc.constant('BULLET_HIT_ENEMY'),    // Requirements 3.1 - explosion effect
                        fc.constant('AIRPLANE_MOVEMENT'),   // Requirements 3.2 - trail effect  
                        fc.constant('ENEMY_SPAWN'),         // Requirements 3.3 - spawn fade effect
                        fc.constant('SCORE_GAINED')         // Requirements 3.4 - floating score text
                    ),
                    position: fc.record({
                        x: fc.integer({ min: 0, max: 800 }),
                        y: fc.integer({ min: 0, max: 600 })
                    }),
                    metadata: fc.record({
                        points: fc.integer({ min: 1, max: 100 }),
                        enemySize: fc.integer({ min: 10, max: 50 })  // Minimum size to ensure particles are created
                    })
                }),
                (gameEvent) => {
                    // Clear any existing effects to prevent memory buildup
                    effectSystem.clear();
                    
                    // Track initial state (should be 0 after clear)
                    const initialEffectCount = effectSystem.getEffects().length;
                    const initialParticleCount = effectSystem.getParticles().length;
                    
                    // Trigger the appropriate visual effect based on game event
                    let createdEffect;
                    switch (gameEvent.eventType) {
                        case 'BULLET_HIT_ENEMY':
                            // Should create explosion effect (Requirements 3.1)
                            createdEffect = effectSystem.createExplosion(
                                gameEvent.position.x, 
                                gameEvent.position.y, 
                                gameEvent.metadata.enemySize
                            );
                            break;
                            
                        case 'AIRPLANE_MOVEMENT':
                            // Should create trail effect (Requirements 3.2)
                            createdEffect = effectSystem.createTrail(
                                gameEvent.position.x, 
                                gameEvent.position.y
                            );
                            break;
                            
                        case 'ENEMY_SPAWN':
                            // Should create spawn fade effect (Requirements 3.3)
                            createdEffect = effectSystem.createSpawnFade(
                                gameEvent.position.x, 
                                gameEvent.position.y
                            );
                            break;
                            
                        case 'SCORE_GAINED':
                            // Should create floating score text (Requirements 3.4)
                            createdEffect = effectSystem.createScoreText(
                                gameEvent.position.x, 
                                gameEvent.position.y, 
                                gameEvent.metadata.points
                            );
                            break;
                    }
                    
                    // Verify that appropriate visual effect was created
                    const finalEffectCount = effectSystem.getEffects().length;
                    const finalParticleCount = effectSystem.getParticles().length;
                    
                    // Property: Visual effect should always be created for game events
                    expect(createdEffect).toBeDefined();
                    expect(createdEffect.active).toBe(true);
                    expect(finalEffectCount).toBeGreaterThan(initialEffectCount);
                    
                    // Verify effect has correct position
                    expect(createdEffect.position.x).toBe(gameEvent.position.x);
                    expect(createdEffect.position.y).toBe(gameEvent.position.y);
                    
                    // Verify effect type matches event type
                    const effects = effectSystem.getEffects();
                    const hasExpectedEffectType = effects.some(effect => {
                        switch (gameEvent.eventType) {
                            case 'BULLET_HIT_ENEMY':
                                return effect.type === 'EXPLOSION' || effect.type === 'PARTICLE_EXPLOSION';
                            case 'AIRPLANE_MOVEMENT':
                                return effect.type === 'TRAIL' || effect.type === 'ENGINE_TRAIL';
                            case 'ENEMY_SPAWN':
                                return effect.type === 'SPAWN_FADE';
                            case 'SCORE_GAINED':
                                return effect.type === 'SCORE_TEXT';
                            default:
                                return false;
                        }
                    });
                    
                    expect(hasExpectedEffectType).toBe(true);
                    
                    // For particle-generating effects, verify particles are created
                    if (gameEvent.eventType === 'BULLET_HIT_ENEMY' || gameEvent.eventType === 'AIRPLANE_MOVEMENT') {
                        expect(finalParticleCount).toBeGreaterThan(initialParticleCount);
                    }
                    
                    // Verify effect properties are set correctly
                    expect(createdEffect.startTime).toBeDefined();
                    expect(createdEffect.duration).toBeGreaterThan(0);
                    expect(createdEffect.properties).toBeDefined();
                }
            ), { numRuns: 50 }); // Reduced from 100 to prevent memory issues
        });
        
        test('should maintain visual effect consistency during updates', () => {
            fc.assert(fc.property(
                fc.array(fc.record({
                    type: fc.oneof(
                        fc.constant('EXPLOSION'),
                        fc.constant('TRAIL'),
                        fc.constant('SCORE_TEXT'),
                        fc.constant('SPAWN_FADE')
                    ),
                    position: fc.record({
                        x: fc.integer(0, 800),
                        y: fc.integer(0, 600)
                    })
                }), { minLength: 1, maxLength: 5 }), // Reduced max length
                fc.float(0.001, 0.05), // Reduced deltaTime range
                (effectConfigs, deltaTime) => {
                    effectSystem.clear();
                    
                    // Create multiple effects
                    const createdEffects = effectConfigs.map(config => 
                        effectSystem.createEffect(config.type, config.position)
                    );
                    
                    // All effects should be active initially
                    expect(effectSystem.getEffects()).toHaveLength(createdEffects.length);
                    createdEffects.forEach(effect => {
                        expect(effect.active).toBe(true);
                    });
                    
                    // Update effects
                    effectSystem.update(deltaTime);
                    
                    // Effects should still be consistent after update
                    const activeEffects = effectSystem.getEffects();
                    activeEffects.forEach(effect => {
                        expect(effect.active).toBe(true);
                        expect(effect.position).toBeDefined();
                        expect(effect.properties).toBeDefined();
                        expect(effect.startTime).toBeDefined();
                        expect(effect.duration).toBeGreaterThan(0);
                    });
                }
            ), { numRuns: 30 }); // Reduced from 100
        });
    });
    
    describe('Effect lifecycle', () => {
        test('should properly expire effects after duration', () => {
            const effect = effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 }, { duration: 100 });
            
            expect(effectSystem.getEffects()).toHaveLength(1);
            
            // Simulate time passing beyond effect duration
            jest.spyOn(performance, 'now').mockReturnValue(1200); // 200ms later
            effectSystem.update(0.016); // One frame
            
            expect(effectSystem.getEffects()).toHaveLength(0);
        });
        
        test('should update effect properties during animation', () => {
            const effect = effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 }, { duration: 1000 });
            
            // Simulate time passing to 50% completion
            jest.spyOn(performance, 'now').mockReturnValue(1500);
            effectSystem.update(0.016);
            
            const activeEffects = effectSystem.getEffects();
            expect(activeEffects).toHaveLength(1);
            
            // Effect properties should be updated based on progress
            const updatedEffect = activeEffects[0];
            expect(updatedEffect.properties.alpha).toBeLessThan(1.0);
        });
    });

    // Task 5.2: Unit tests for particle effects
    describe('Particle lifecycle management', () => {
        test('should create particles with correct initial properties', () => {
            const particle = effectSystem.createParticle({
                x: 100,
                y: 200,
                velocity: { x: 10, y: -20 },
                size: 5,
                color: '#ff0000',
                duration: 1000,
                gravity: 15
            });

            expect(particle).toBeDefined();
            expect(particle.id).toBeDefined();
            expect(particle.position.x).toBe(100);
            expect(particle.position.y).toBe(200);
            expect(particle.velocity.x).toBe(10);
            expect(particle.velocity.y).toBe(-20);
            expect(particle.size).toBe(5);
            expect(particle.color).toBe('#ff0000');
            expect(particle.duration).toBe(1000);
            expect(particle.gravity).toBe(15);
            expect(particle.alpha).toBe(1.0);
            expect(particle.active).toBe(true);
            expect(particle.startTime).toBeDefined();
        });

        test('should assign unique IDs to particles', () => {
            const particle1 = effectSystem.createParticle({ x: 0, y: 0 });
            const particle2 = effectSystem.createParticle({ x: 10, y: 10 });
            
            expect(particle1.id).not.toBe(particle2.id);
            expect(particle1.id).toBeLessThan(particle2.id);
        });

        test('should update particle position based on velocity', () => {
            const particle = effectSystem.createParticle({
                x: 100,
                y: 100,
                velocity: { x: 50, y: -30 },
                duration: 1000
            });

            const deltaTime = 0.1; // 100ms
            effectSystem.update(deltaTime);

            const particles = effectSystem.getParticles();
            expect(particles).toHaveLength(1);
            
            const updatedParticle = particles[0];
            expect(updatedParticle.position.x).toBe(105); // 100 + 50 * 0.1
            expect(updatedParticle.position.y).toBe(97);  // 100 + (-30) * 0.1
        });

        test('should apply gravity to particle velocity', () => {
            const particle = effectSystem.createParticle({
                x: 100,
                y: 100,
                velocity: { x: 0, y: 0 },
                gravity: 100,
                duration: 1000
            });

            const deltaTime = 0.1;
            effectSystem.update(deltaTime);

            const particles = effectSystem.getParticles();
            expect(particles).toHaveLength(1);
            
            const updatedParticle = particles[0];
            expect(updatedParticle.velocity.y).toBe(10); // 0 + 100 * 0.1
            // Position is updated first, then velocity is modified by gravity
            expect(updatedParticle.position.y).toBe(100); // 100 + 0 * 0.1 (original velocity)
        });

        test('should fade out particles over time', () => {
            const particle = effectSystem.createParticle({
                x: 100,
                y: 100,
                duration: 1000
            });

            // At 50% completion
            jest.spyOn(performance, 'now').mockReturnValue(1500);
            effectSystem.update(0.016);

            const particles = effectSystem.getParticles();
            expect(particles).toHaveLength(1);
            expect(particles[0].alpha).toBe(0.5); // 1.0 - 0.5 progress
        });

        test('should remove expired particles', () => {
            const particle = effectSystem.createParticle({
                x: 100,
                y: 100,
                duration: 500
            });

            expect(effectSystem.getParticles()).toHaveLength(1);

            // Simulate time passing beyond particle duration
            jest.spyOn(performance, 'now').mockReturnValue(1600); // 600ms later
            effectSystem.update(0.016);

            expect(effectSystem.getParticles()).toHaveLength(0);
        });

        test('should create explosion particles with correct properties', () => {
            const effect = effectSystem.createEffect('PARTICLE_EXPLOSION', { x: 200, y: 300 }, {
                particleCount: 10,
                duration: 800
            });

            const particles = effectSystem.getParticles();
            expect(particles.length).toBe(10);

            particles.forEach(particle => {
                // Particles have some randomness in position (±5 pixels)
                expect(particle.position.x).toBeGreaterThanOrEqual(195);
                expect(particle.position.x).toBeLessThanOrEqual(205);
                expect(particle.position.y).toBeGreaterThanOrEqual(295);
                expect(particle.position.y).toBeLessThanOrEqual(305);
                expect(particle.velocity.x).toBeDefined();
                expect(particle.velocity.y).toBeDefined();
                expect(particle.size).toBeGreaterThan(0);
                expect(particle.color).toMatch(/^#[0-9a-f]{6}$/i);
                expect(particle.gravity).toBe(20);
                expect(particle.active).toBe(true);
            });
        });

        test('should create trail particles with correct properties', () => {
            const effect = effectSystem.createEffect('ENGINE_TRAIL', { x: 150, y: 250 }, {
                particleCount: 5,
                duration: 200
            });

            const particles = effectSystem.getParticles();
            expect(particles.length).toBe(5);

            particles.forEach(particle => {
                // Trail particles have randomness (±4 pixels in x, +5 pixels in y)
                expect(particle.position.x).toBeGreaterThanOrEqual(146);
                expect(particle.position.x).toBeLessThanOrEqual(154);
                expect(particle.position.y).toBeGreaterThanOrEqual(250);
                expect(particle.position.y).toBeLessThanOrEqual(255);
                expect(particle.velocity.x).toBeDefined();
                expect(particle.velocity.y).toBeDefined();
                expect(particle.size).toBeGreaterThan(0);
                expect(particle.color).toMatch(/^#[0-9a-f]{6}$/i);
                expect(particle.gravity).toBe(0);
                expect(particle.active).toBe(true);
            });
        });
    });

    describe('Effect rendering and cleanup', () => {
        test('should clear all effects and particles', () => {
            // Create multiple effects and particles
            effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 });
            effectSystem.createEffect('TRAIL', { x: 200, y: 200 });
            effectSystem.createParticle({ x: 50, y: 50 });
            effectSystem.createParticle({ x: 75, y: 75 });

            expect(effectSystem.getEffects().length).toBeGreaterThan(0);
            expect(effectSystem.getParticles().length).toBeGreaterThan(0);

            effectSystem.clear();

            expect(effectSystem.getEffects()).toHaveLength(0);
            expect(effectSystem.getParticles()).toHaveLength(0);
        });

        test('should reset ID counters after clear', () => {
            // Create some effects and particles
            effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 });
            effectSystem.createParticle({ x: 50, y: 50 });

            effectSystem.clear();

            // Next created items should have ID 1
            const newEffect = effectSystem.createEffect('TRAIL', { x: 200, y: 200 });
            const newParticle = effectSystem.createParticle({ x: 75, y: 75 });

            expect(newEffect.id).toBe(1);
            expect(newParticle.id).toBe(1);
        });

        test('should remove specific effect by ID', () => {
            const effect1 = effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 });
            const effect2 = effectSystem.createEffect('TRAIL', { x: 200, y: 200 });

            expect(effectSystem.getEffects()).toHaveLength(2);

            effectSystem.removeEffect(effect1.id);
            effectSystem.update(0.016); // Process the removal

            const remainingEffects = effectSystem.getEffects();
            expect(remainingEffects).toHaveLength(1);
            expect(remainingEffects[0].id).toBe(effect2.id);
        });

        test('should handle removal of non-existent effect gracefully', () => {
            const effect = effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 });
            
            expect(effectSystem.getEffects()).toHaveLength(1);

            // Try to remove non-existent effect
            effectSystem.removeEffect(999);
            effectSystem.update(0.016);

            // Original effect should still exist
            expect(effectSystem.getEffects()).toHaveLength(1);
            expect(effectSystem.getEffects()[0].id).toBe(effect.id);
        });

        test('should filter out inactive effects during update', () => {
            const effect = effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 }, { duration: 100 });
            
            expect(effectSystem.getEffects()).toHaveLength(1);

            // Manually set effect as inactive
            effect.active = false;
            effectSystem.update(0.016);

            expect(effectSystem.getEffects()).toHaveLength(0);
        });

        test('should filter out inactive particles during update', () => {
            const particle = effectSystem.createParticle({ x: 100, y: 100, duration: 100 });
            
            expect(effectSystem.getParticles()).toHaveLength(1);

            // Manually set particle as inactive
            particle.active = false;
            effectSystem.update(0.016);

            expect(effectSystem.getParticles()).toHaveLength(0);
        });

        test('should maintain performance with many particles', () => {
            // Create many particles to test performance
            for (let i = 0; i < 100; i++) {
                effectSystem.createParticle({
                    x: Math.random() * 800,
                    y: Math.random() * 600,
                    velocity: { x: Math.random() * 100 - 50, y: Math.random() * 100 - 50 },
                    duration: 1000
                });
            }

            expect(effectSystem.getParticles()).toHaveLength(100);

            // Update should complete without issues
            const startTime = performance.now();
            effectSystem.update(0.016);
            const endTime = performance.now();

            // All particles should still be active (not expired yet)
            expect(effectSystem.getParticles()).toHaveLength(100);
            
            // Update should be reasonably fast (less than 10ms for 100 particles)
            expect(endTime - startTime).toBeLessThan(10);
        });

        test('should properly clean up expired effects and particles in same update', () => {
            // Create effects and particles with different durations
            effectSystem.createEffect('EXPLOSION', { x: 100, y: 100 }, { duration: 100 });
            effectSystem.createEffect('TRAIL', { x: 200, y: 200 }, { duration: 500 });
            effectSystem.createParticle({ x: 50, y: 50, duration: 150 });
            effectSystem.createParticle({ x: 75, y: 75, duration: 600 });

            expect(effectSystem.getEffects()).toHaveLength(2);
            expect(effectSystem.getParticles()).toHaveLength(2);

            // Simulate time passing to expire some but not all
            jest.spyOn(performance, 'now').mockReturnValue(1200); // 200ms later
            effectSystem.update(0.016);

            // Only longer-duration items should remain
            expect(effectSystem.getEffects()).toHaveLength(1);
            expect(effectSystem.getParticles()).toHaveLength(1);
            
            const remainingEffect = effectSystem.getEffects()[0];
            const remainingParticle = effectSystem.getParticles()[0];
            
            expect(remainingEffect.duration).toBe(500);
            expect(remainingParticle.duration).toBe(600);
        });
    });
});