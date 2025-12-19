/**
 * Tests for StateManager functionality
 */
import { StateManager, GameStates } from '../../src/core/StateManager.js';
import * as fc from 'fast-check';

describe('StateManager', () => {
    let stateManager;
    
    beforeEach(() => {
        stateManager = new StateManager();
    });
    
    describe('Initialization', () => {
        test('should initialize with MENU state', () => {
            expect(stateManager.currentState).toBe(GameStates.MENU);
            expect(stateManager.previousState).toBeNull();
        });
        
        test('should initialize with default game state', () => {
            const gameState = stateManager.gameState;
            
            expect(gameState.score).toBe(0);
            expect(gameState.level).toBe(1);
            expect(gameState.lives).toBe(3);
            expect(gameState.time).toBe(0);
            expect(gameState.powerUps).toEqual([]);
            expect(gameState.settings.soundEnabled).toBe(true);
        });
    });
    
    describe('State Transitions', () => {
        test('should change state correctly', () => {
            const listener = jest.fn();
            stateManager.addStateChangeListener(listener);
            
            stateManager.setState(GameStates.PLAYING);
            
            expect(stateManager.currentState).toBe(GameStates.PLAYING);
            expect(stateManager.previousState).toBe(GameStates.MENU);
            expect(listener).toHaveBeenCalledWith(GameStates.PLAYING, GameStates.MENU);
        });
        
        test('should reject invalid states', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            
            stateManager.setState('INVALID_STATE');
            
            expect(stateManager.currentState).toBe(GameStates.MENU);
            expect(consoleSpy).toHaveBeenCalledWith('Invalid state: INVALID_STATE');
            
            consoleSpy.mockRestore();
        });
        
        test('should handle state stack operations', () => {
            stateManager.setState(GameStates.PLAYING);
            stateManager.pushState(GameStates.PAUSED);
            
            expect(stateManager.currentState).toBe(GameStates.PAUSED);
            
            stateManager.popState();
            
            expect(stateManager.currentState).toBe(GameStates.PLAYING);
        });
    });
    
    describe('Game State Management', () => {
        test('should update score', () => {
            stateManager.updateScore(100);
            
            expect(stateManager.gameState.score).toBe(100);
            
            stateManager.updateScore(50);
            
            expect(stateManager.gameState.score).toBe(150);
        });
        
        test('should update level', () => {
            stateManager.updateLevel(5);
            
            expect(stateManager.gameState.level).toBe(5);
        });
        
        test('should reset game state while preserving settings', () => {
            stateManager.updateScore(1000);
            stateManager.updateLevel(10);
            stateManager.gameState.settings.soundEnabled = false;
            
            stateManager.resetGameState();
            
            expect(stateManager.gameState.score).toBe(0);
            expect(stateManager.gameState.level).toBe(1);
            expect(stateManager.gameState.settings.soundEnabled).toBe(false);
        });
        
        test('should update time during PLAYING state', () => {
            stateManager.setState(GameStates.PLAYING);
            
            stateManager.update(0.016); // 1 frame at 60fps
            
            expect(stateManager.gameState.time).toBe(0.016);
            
            stateManager.update(0.016);
            
            expect(stateManager.gameState.time).toBe(0.032);
        });
        
        test('should not update time when not playing', () => {
            stateManager.setState(GameStates.PAUSED);
            
            stateManager.update(0.016);
            
            expect(stateManager.gameState.time).toBe(0);
        });
    });
    
    describe('Serialization', () => {
        test('should serialize state correctly', () => {
            stateManager.setState(GameStates.PLAYING);
            stateManager.updateScore(500);
            
            const serialized = stateManager.serialize();
            const parsed = JSON.parse(serialized);
            
            expect(parsed.currentState).toBe(GameStates.PLAYING);
            expect(parsed.gameState.score).toBe(500);
        });
        
        test('should deserialize state correctly', () => {
            const testData = {
                currentState: GameStates.GAME_OVER,
                gameState: {
                    score: 1000,
                    level: 5,
                    lives: 0,
                    time: 120,
                    powerUps: [],
                    settings: { soundEnabled: false, musicEnabled: true, difficulty: 'HARD' }
                }
            };
            
            const result = stateManager.deserialize(JSON.stringify(testData));
            
            expect(result).toBe(true);
            expect(stateManager.currentState).toBe(GameStates.GAME_OVER);
            expect(stateManager.gameState.score).toBe(1000);
            expect(stateManager.gameState.level).toBe(5);
            expect(stateManager.gameState.settings.difficulty).toBe('HARD');
        });
        
        test('should handle invalid deserialization data', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            
            const result = stateManager.deserialize('invalid json');
            
            expect(result).toBe(false);
            expect(consoleSpy).toHaveBeenCalled();
            
            consoleSpy.mockRestore();
        });
    });
    
    describe('Property-Based Tests', () => {
        /**
         * **Feature: modern-airplane-game, Property 12: Game State Serialization Round-Trip**
         * **Validates: Requirements 8.1, 8.3**
         * 
         * For any valid game state, saving then loading the state should produce an equivalent game state
         */
        test('Property 12: Game state serialization round-trip', () => {
            fc.assert(fc.property(
                // Generator for valid game states
                fc.constantFrom(...Object.values(GameStates)),
                // Generator for comprehensive game state data
                fc.record({
                    score: fc.nat(1000000),
                    level: fc.integer(1, 100),
                    lives: fc.integer(0, 5),
                    time: fc.float({ min: 0, max: 3600, noNaN: true }),
                    powerUps: fc.array(
                        fc.record({
                            type: fc.constantFrom('RAPID_FIRE', 'MULTI_SHOT', 'SHIELD'),
                            duration: fc.integer(1000, 10000),
                            startTime: fc.float({ min: 0, max: 1000, noNaN: true })
                        }),
                        { maxLength: 5 }
                    ),
                    settings: fc.record({
                        soundEnabled: fc.boolean(),
                        musicEnabled: fc.boolean(),
                        difficulty: fc.constantFrom('EASY', 'NORMAL', 'HARD')
                    })
                }),
                (currentState, gameStateData) => {
                    // Create state manager with test data
                    const originalStateManager = new StateManager();
                    originalStateManager.setState(currentState);
                    originalStateManager.gameState = { ...gameStateData };
                    
                    // Serialize the state
                    const serializedData = originalStateManager.serialize();
                    
                    // Create new state manager and deserialize
                    const newStateManager = new StateManager();
                    const deserializeResult = newStateManager.deserialize(serializedData);
                    
                    // Property: Deserialization should succeed
                    expect(deserializeResult).toBe(true);
                    
                    // Property: Current state should be preserved
                    expect(newStateManager.currentState).toBe(originalStateManager.currentState);
                    
                    // Property: All game state properties should be preserved exactly
                    expect(newStateManager.gameState.score).toBe(originalStateManager.gameState.score);
                    expect(newStateManager.gameState.level).toBe(originalStateManager.gameState.level);
                    expect(newStateManager.gameState.lives).toBe(originalStateManager.gameState.lives);
                    expect(newStateManager.gameState.time).toBe(originalStateManager.gameState.time);
                    expect(newStateManager.gameState.powerUps).toEqual(originalStateManager.gameState.powerUps);
                    expect(newStateManager.gameState.settings).toEqual(originalStateManager.gameState.settings);
                    
                    // Property: Complete state should be equivalent
                    expect(newStateManager.getCurrentState()).toEqual(originalStateManager.getCurrentState());
                    
                    // Property: Double round-trip should also work (idempotence)
                    const secondSerialized = newStateManager.serialize();
                    const thirdStateManager = new StateManager();
                    const secondDeserializeResult = thirdStateManager.deserialize(secondSerialized);
                    
                    expect(secondDeserializeResult).toBe(true);
                    expect(thirdStateManager.getCurrentState()).toEqual(originalStateManager.getCurrentState());
                }
            ), { numRuns: 100 });
        });

        /**
         * **Feature: modern-airplane-game, Property 1: State Transition Consistency**
         * **Validates: Requirements 1.2, 1.5, 8.1, 8.3, 8.4**
         * 
         * For any valid game state and user action, transitioning to a new state 
         * should maintain system integrity and allow proper state recovery
         */
        test('Property 1: State transition consistency', () => {
            fc.assert(fc.property(
                // Generator for valid game states
                fc.constantFrom(...Object.values(GameStates)),
                // Generator for game state data
                fc.record({
                    score: fc.nat(1000000),
                    level: fc.integer(1, 100),
                    lives: fc.integer(0, 5),
                    time: fc.float({ min: 0, max: 3600, noNaN: true }),
                    powerUps: fc.array(fc.string(), { maxLength: 5 }),
                    settings: fc.record({
                        soundEnabled: fc.boolean(),
                        musicEnabled: fc.boolean(),
                        difficulty: fc.constantFrom('EASY', 'NORMAL', 'HARD')
                    })
                }),
                // Generator for target state transitions
                fc.constantFrom(...Object.values(GameStates)),
                (initialState, gameStateData, targetState) => {
                    // Create fresh state manager
                    const stateManager = new StateManager();
                    
                    // Set initial state and game data
                    stateManager.setState(initialState);
                    stateManager.gameState = { ...gameStateData };
                    
                    // Capture initial state for comparison
                    const initialGameState = JSON.parse(JSON.stringify(stateManager.gameState));
                    const initialCurrentState = stateManager.currentState;
                    
                    // Perform state transition
                    stateManager.setState(targetState);
                    
                    // Property 1: State transition should be successful
                    expect(stateManager.currentState).toBe(targetState);
                    expect(stateManager.previousState).toBe(initialState);
                    
                    // Property 2: Game state data should be preserved during state transitions
                    // (unless it's a reset operation)
                    if (targetState !== GameStates.MENU) {
                        expect(stateManager.gameState.score).toBe(initialGameState.score);
                        expect(stateManager.gameState.level).toBe(initialGameState.level);
                        expect(stateManager.gameState.lives).toBe(initialGameState.lives);
                        expect(stateManager.gameState.settings).toEqual(initialGameState.settings);
                    }
                    
                    // Property 3: Serialization round-trip should work after any state transition
                    const serialized = stateManager.serialize();
                    const newStateManager = new StateManager();
                    const deserializeResult = newStateManager.deserialize(serialized);
                    
                    expect(deserializeResult).toBe(true);
                    expect(newStateManager.currentState).toBe(stateManager.currentState);
                    expect(newStateManager.gameState).toEqual(stateManager.gameState);
                    
                    // Property 4: State stack operations should maintain consistency
                    const stackTestManager = new StateManager();
                    stackTestManager.setState(initialState);
                    stackTestManager.gameState = { ...gameStateData };
                    
                    // Push and pop should restore original state
                    stackTestManager.pushState(targetState);
                    expect(stackTestManager.currentState).toBe(targetState);
                    
                    stackTestManager.popState();
                    expect(stackTestManager.currentState).toBe(initialState);
                    
                    // Property 5: Reset should clear game data but preserve settings
                    if (targetState === GameStates.MENU || targetState === GameStates.GAME_OVER) {
                        const resetTestManager = new StateManager();
                        resetTestManager.setState(initialState);
                        resetTestManager.gameState = { ...gameStateData };
                        
                        const originalSettings = { ...resetTestManager.gameState.settings };
                        resetTestManager.resetGameState();
                        
                        expect(resetTestManager.gameState.score).toBe(0);
                        expect(resetTestManager.gameState.level).toBe(1);
                        expect(resetTestManager.gameState.lives).toBe(3);
                        expect(resetTestManager.gameState.time).toBe(0);
                        expect(resetTestManager.gameState.powerUps).toEqual([]);
                        expect(resetTestManager.gameState.settings).toEqual(originalSettings);
                    }
                }
            ), { numRuns: 100 });
        });

        /**
         * **Feature: modern-airplane-game, Property 13: Data Cleanup Consistency**
         * **Validates: Requirements 8.4**
         * 
         * For any new game start, all previous game data should be properly cleared while preserving settings and high scores
         */
        test('Property 13: Data cleanup consistency', () => {
            fc.assert(fc.property(
                // Generator for initial game state with various data
                fc.record({
                    score: fc.integer(1, 1000000),
                    level: fc.integer(1, 100),
                    lives: fc.integer(0, 5),
                    time: fc.float({ min: 0, max: 3600, noNaN: true }),
                    powerUps: fc.array(
                        fc.record({
                            type: fc.constantFrom('RAPID_FIRE', 'MULTI_SHOT', 'SHIELD'),
                            duration: fc.integer(1000, 10000),
                            startTime: fc.float({ min: 0, max: 1000, noNaN: true })
                        }),
                        { maxLength: 5 }
                    ),
                    settings: fc.record({
                        soundEnabled: fc.boolean(),
                        musicEnabled: fc.boolean(),
                        difficulty: fc.constantFrom('EASY', 'NORMAL', 'HARD'),
                        masterVolume: fc.float({ min: 0, max: 1, noNaN: true })
                    })
                }),
                // Generator for current game state
                fc.constantFrom(...Object.values(GameStates)),
                (gameStateData, currentState) => {
                    // Create state manager with existing game data
                    const stateManager = new StateManager();
                    stateManager.setState(currentState);
                    
                    // Set up game state with various data that should be cleared
                    stateManager.gameState = { ...gameStateData };
                    
                    // Capture original settings that should be preserved
                    const originalSettings = { ...stateManager.gameState.settings };
                    
                    // Simulate starting a new game (this should trigger data cleanup)
                    stateManager.resetGameState();
                    
                    // Property 1: Game progress data should be cleared
                    expect(stateManager.gameState.score).toBe(0);
                    expect(stateManager.gameState.level).toBe(1);
                    expect(stateManager.gameState.lives).toBe(3);
                    expect(stateManager.gameState.time).toBe(0);
                    expect(stateManager.gameState.powerUps).toEqual([]);
                    
                    // Property 2: Settings should be preserved exactly
                    expect(stateManager.gameState.settings).toEqual(originalSettings);
                    
                    // Property 3: State should be consistent after cleanup
                    const cleanedState = stateManager.getCurrentState();
                    expect(cleanedState.score).toBe(0);
                    expect(cleanedState.level).toBe(1);
                    expect(cleanedState.lives).toBe(3);
                    expect(cleanedState.time).toBe(0);
                    expect(cleanedState.powerUps).toEqual([]);
                    
                    // Property 4: Multiple resets should be idempotent
                    const firstResetState = { ...stateManager.gameState };
                    stateManager.resetGameState();
                    const secondResetState = { ...stateManager.gameState };
                    
                    expect(secondResetState).toEqual(firstResetState);
                    
                    // Property 5: Settings should remain unchanged after multiple resets
                    expect(stateManager.gameState.settings).toEqual(originalSettings);
                }
            ), { numRuns: 100 });
        });
    });
});