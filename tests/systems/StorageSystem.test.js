/**
 * Tests for StorageSystem functionality
 */
import { StorageSystem } from '../../src/systems/StorageSystem.js';
import * as fc from 'fast-check';

// Mock localStorage for testing
const createMockStorage = () => {
    let store = {};
    return {
        getItem: jest.fn((key) => store[key] || null),
        setItem: jest.fn((key, value) => {
            store[key] = value.toString();
        }),
        removeItem: jest.fn((key) => {
            delete store[key];
        }),
        clear: jest.fn(() => {
            store = {};
        }),
        get length() {
            return Object.keys(store).length;
        },
        key: jest.fn((index) => {
            const keys = Object.keys(store);
            return keys[index] || null;
        }),
        // Helper to access internal store for testing
        _getStore: () => store,
        _setStore: (newStore) => { store = newStore; }
    };
};

describe('StorageSystem', () => {
    let storageSystem;
    let mockStorage;
    
    beforeEach(() => {
        // Create fresh mock storage for each test
        mockStorage = createMockStorage();
        
        // Replace global localStorage with mock
        Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
        });
        
        storageSystem = new StorageSystem();
        
        // Clear all mocks
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
    });
    
    describe('Initialization', () => {
        test('should initialize with correct prefix', () => {
            expect(storageSystem.storagePrefix).toBe('airplane_game_');
        });
        
        test('should detect storage availability', () => {
            expect(storageSystem.isAvailable).toBe(true);
        });
        
        test('should handle storage unavailability', () => {
            // Mock localStorage to throw error
            mockStorage.setItem.mockImplementation(() => {
                throw new Error('Storage not available');
            });
            
            const unavailableStorage = new StorageSystem();
            expect(unavailableStorage.isAvailable).toBe(false);
        });
    });
    
    describe('Settings Management', () => {
        test('should save and load settings', () => {
            const settings = {
                soundEnabled: false,
                musicEnabled: true,
                difficulty: 'HARD',
                masterVolume: 0.8
            };
            
            const saved = storageSystem.saveSettings(settings);
            expect(saved).toBe(true);
            
            const loaded = storageSystem.loadSettings();
            expect(loaded).toEqual(settings);
        });
        
        test('should return default settings when none exist', () => {
            const settings = storageSystem.loadSettings();
            const defaults = storageSystem.getDefaultSettings();
            
            expect(settings).toEqual(defaults);
        });
        
        test('should merge with defaults for partial settings', () => {
            const partialSettings = { soundEnabled: false };
            storageSystem.saveSettings(partialSettings);
            
            const loaded = storageSystem.loadSettings();
            const expected = {
                ...storageSystem.getDefaultSettings(),
                soundEnabled: false
            };
            
            expect(loaded).toEqual(expected);
        });
    });
    
    describe('Property-Based Tests', () => {
        /**
         * **Feature: modern-airplane-game, Property 3: Settings Persistence**
         * **Validates: Requirements 2.5**
         * 
         * For any settings change (audio on/off, difficulty level), the change should be 
         * saved to local storage and persist across game sessions
         */
        test('Property 3: Settings persistence', () => {
            fc.assert(fc.property(
                // Generator for settings objects
                fc.record({
                    soundEnabled: fc.boolean(),
                    musicEnabled: fc.boolean(),
                    difficulty: fc.constantFrom('EASY', 'NORMAL', 'HARD'),
                    masterVolume: fc.float({ min: 0, max: 1, noNaN: true })
                }),
                // Generator for additional settings that might be added
                fc.record({
                    extraSetting1: fc.boolean(),
                    extraSetting2: fc.integer({ min: 0, max: 100 }),
                    extraSetting3: fc.string({ minLength: 1, maxLength: 20 })
                }),
                (coreSettings, extraSettings) => {
                    // Combine core and extra settings
                    const allSettings = { ...coreSettings, ...extraSettings };
                    
                    // Property 1: Settings should be saveable
                    const saveResult = storageSystem.saveSettings(allSettings);
                    expect(saveResult).toBe(true);
                    
                    // Property 2: localStorage should be called with correct key
                    expect(mockStorage.setItem).toHaveBeenCalledWith(
                        'airplane_game_settings',
                        JSON.stringify(allSettings)
                    );
                    
                    // Property 3: Settings should be retrievable and identical
                    const loadedSettings = storageSystem.loadSettings();
                    
                    // Core settings should match exactly
                    expect(loadedSettings.soundEnabled).toBe(coreSettings.soundEnabled);
                    expect(loadedSettings.musicEnabled).toBe(coreSettings.musicEnabled);
                    expect(loadedSettings.difficulty).toBe(coreSettings.difficulty);
                    expect(loadedSettings.masterVolume).toBe(coreSettings.masterVolume);
                    
                    // Extra settings should also be preserved
                    expect(loadedSettings.extraSetting1).toBe(extraSettings.extraSetting1);
                    expect(loadedSettings.extraSetting2).toBe(extraSettings.extraSetting2);
                    expect(loadedSettings.extraSetting3).toBe(extraSettings.extraSetting3);
                    
                    // Property 4: Round-trip should preserve all data
                    const roundTripResult = storageSystem.saveSettings(loadedSettings);
                    expect(roundTripResult).toBe(true);
                    
                    const secondLoad = storageSystem.loadSettings();
                    expect(secondLoad).toEqual(loadedSettings);
                    
                    // Property 5: Simulate new game session (new StorageSystem instance)
                    const newStorageSystem = new StorageSystem();
                    const persistedSettings = newStorageSystem.loadSettings();
                    
                    // Settings should persist across "sessions"
                    expect(persistedSettings.soundEnabled).toBe(coreSettings.soundEnabled);
                    expect(persistedSettings.musicEnabled).toBe(coreSettings.musicEnabled);
                    expect(persistedSettings.difficulty).toBe(coreSettings.difficulty);
                    expect(persistedSettings.masterVolume).toBe(coreSettings.masterVolume);
                    
                    // Property 6: Default values should be preserved for missing properties
                    const defaults = storageSystem.getDefaultSettings();
                    for (const [key, defaultValue] of Object.entries(defaults)) {
                        expect(persistedSettings).toHaveProperty(key);
                        // If the setting wasn't in our test data, it should have default value
                        if (!(key in allSettings)) {
                            expect(persistedSettings[key]).toBe(defaultValue);
                        }
                    }
                }
            ), { numRuns: 100 });
        });
        
        /**
         * Property test for settings persistence under error conditions
         */
        test('Property: Settings persistence error handling', () => {
            fc.assert(fc.property(
                fc.record({
                    soundEnabled: fc.boolean(),
                    musicEnabled: fc.boolean(),
                    difficulty: fc.constantFrom('EASY', 'NORMAL', 'HARD'),
                    masterVolume: fc.float({ min: 0, max: 1, noNaN: true })
                }),
                fc.boolean(), // Whether to simulate storage error
                (settings, shouldError) => {
                    // Reset mock to clean state for each test
                    mockStorage.setItem.mockReset();
                    mockStorage.getItem.mockReset();
                    
                    if (shouldError) {
                        // Simulate storage error
                        mockStorage.setItem.mockImplementation(() => {
                            throw new Error('Storage quota exceeded');
                        });
                        
                        // Property: Save should fail gracefully
                        const saveResult = storageSystem.saveSettings(settings);
                        expect(saveResult).toBe(false);
                        
                        // Property: Load should return defaults when save failed
                        mockStorage.getItem.mockReturnValue(null);
                        const loadedSettings = storageSystem.loadSettings();
                        expect(loadedSettings).toEqual(storageSystem.getDefaultSettings());
                    } else {
                        // Normal operation - restore normal mock behavior
                        mockStorage.setItem.mockImplementation((key, value) => {
                            mockStorage._getStore()[key] = value.toString();
                        });
                        mockStorage.getItem.mockImplementation((key) => {
                            return mockStorage._getStore()[key] || null;
                        });
                        
                        const saveResult = storageSystem.saveSettings(settings);
                        expect(saveResult).toBe(true);
                        
                        const loadedSettings = storageSystem.loadSettings();
                        expect(loadedSettings.soundEnabled).toBe(settings.soundEnabled);
                        expect(loadedSettings.musicEnabled).toBe(settings.musicEnabled);
                        expect(loadedSettings.difficulty).toBe(settings.difficulty);
                        expect(loadedSettings.masterVolume).toBe(settings.masterVolume);
                    }
                }
            ), { numRuns: 50 });
        });
        
        /**
         * Property test for settings data integrity
         */
        test('Property: Settings data integrity', () => {
            fc.assert(fc.property(
                fc.record({
                    soundEnabled: fc.boolean(),
                    musicEnabled: fc.boolean(),
                    difficulty: fc.constantFrom('EASY', 'NORMAL', 'HARD'),
                    masterVolume: fc.float({ min: 0, max: 1, noNaN: true })
                }),
                (settings) => {
                    // Reset mock to clean state
                    mockStorage.setItem.mockReset();
                    mockStorage.getItem.mockReset();
                    
                    // Restore normal mock behavior
                    mockStorage.setItem.mockImplementation((key, value) => {
                        mockStorage._getStore()[key] = value.toString();
                    });
                    mockStorage.getItem.mockImplementation((key) => {
                        return mockStorage._getStore()[key] || null;
                    });
                    
                    // Save settings
                    storageSystem.saveSettings(settings);
                    
                    // Property: Raw storage data should be valid JSON
                    const rawData = mockStorage.getItem('airplane_game_settings');
                    expect(rawData).not.toBeNull();
                    expect(() => JSON.parse(rawData)).not.toThrow();
                    
                    // Property: Parsed data should match original
                    const parsedData = JSON.parse(rawData);
                    expect(parsedData.soundEnabled).toBe(settings.soundEnabled);
                    expect(parsedData.musicEnabled).toBe(settings.musicEnabled);
                    expect(parsedData.difficulty).toBe(settings.difficulty);
                    expect(parsedData.masterVolume).toBe(settings.masterVolume);
                    
                    // Property: Corrupted data should be handled gracefully
                    // Test this separately to avoid interfering with the main test
                    const corruptedStorageSystem = new StorageSystem();
                    mockStorage.getItem.mockReturnValue('invalid json {');
                    const corruptedLoad = corruptedStorageSystem.loadSettings();
                    expect(corruptedLoad).toEqual(corruptedStorageSystem.getDefaultSettings());
                }
            ), { numRuns: 50 });
        });
        
        /**
         * **Feature: modern-airplane-game, Property 8: High Score Management**
         * **Validates: Requirements 5.2**
         * 
         * For any game completion with a score, if the score qualifies for top 10, 
         * it should be saved to local storage with all required metadata
         */
        test('Property 8: High Score Management', () => {
            fc.assert(fc.property(
                // Generator for existing high scores (0-15 scores to test various scenarios)
                fc.array(
                    fc.record({
                        name: fc.string({ minLength: 1, maxLength: 20 }),
                        score: fc.integer({ min: 0, max: 100000 }),
                        level: fc.integer({ min: 1, max: 50 }),
                        date: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-12-31') }).map(d => d.toISOString().split('T')[0]),
                        enemiesDestroyed: fc.integer({ min: 0, max: 1000 }),
                        playTime: fc.integer({ min: 1, max: 7200 }) // 1 second to 2 hours
                    }),
                    { minLength: 0, maxLength: 15 }
                ),
                // Generator for new game completion data
                fc.record({
                    name: fc.string({ minLength: 1, maxLength: 20 }),
                    score: fc.integer({ min: 0, max: 100000 }),
                    level: fc.integer({ min: 1, max: 50 }),
                    date: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-12-31') }).map(d => d.toISOString().split('T')[0]),
                    enemiesDestroyed: fc.integer({ min: 0, max: 1000 }),
                    playTime: fc.integer({ min: 1, max: 7200 })
                }),
                (existingScores, newGameData) => {
                    // Reset mock to clean state
                    mockStorage.setItem.mockReset();
                    mockStorage.getItem.mockReset();
                    
                    // Restore normal mock behavior
                    mockStorage.setItem.mockImplementation((key, value) => {
                        mockStorage._getStore()[key] = value.toString();
                    });
                    mockStorage.getItem.mockImplementation((key) => {
                        return mockStorage._getStore()[key] || null;
                    });
                    
                    // Sort existing scores by score (descending) and take top 10
                    const sortedExisting = [...existingScores]
                        .sort((a, b) => b.score - a.score)
                        .slice(0, 10);
                    
                    // Save existing high scores
                    storageSystem.saveHighScores(sortedExisting);
                    
                    // Determine if new score qualifies for top 10
                    const allScores = [...sortedExisting, newGameData];
                    const finalTop10 = allScores
                        .sort((a, b) => b.score - a.score)
                        .slice(0, 10);
                    
                    const shouldQualify = finalTop10.some(entry => 
                        entry.name === newGameData.name && 
                        entry.score === newGameData.score &&
                        entry.date === newGameData.date
                    );
                    
                    // Simulate the high score management process
                    const currentScores = storageSystem.loadHighScores();
                    let updatedScores;
                    
                    if (shouldQualify) {
                        // Add new score and keep top 10
                        updatedScores = [...currentScores, newGameData]
                            .sort((a, b) => b.score - a.score)
                            .slice(0, 10);
                        
                        const saveResult = storageSystem.saveHighScores(updatedScores);
                        
                        // Property 1: Save operation should succeed for qualifying scores
                        expect(saveResult).toBe(true);
                        
                        // Property 2: New score should be in the saved data
                        const savedScores = storageSystem.loadHighScores();
                        const foundNewScore = savedScores.find(entry => 
                            entry.name === newGameData.name && 
                            entry.score === newGameData.score &&
                            entry.date === newGameData.date &&
                            entry.level === newGameData.level &&
                            entry.enemiesDestroyed === newGameData.enemiesDestroyed &&
                            entry.playTime === newGameData.playTime
                        );
                        expect(foundNewScore).toBeDefined();
                        
                        // Property 3: All required metadata should be preserved
                        expect(foundNewScore.name).toBe(newGameData.name);
                        expect(foundNewScore.score).toBe(newGameData.score);
                        expect(foundNewScore.level).toBe(newGameData.level);
                        expect(foundNewScore.date).toBe(newGameData.date);
                        expect(foundNewScore.enemiesDestroyed).toBe(newGameData.enemiesDestroyed);
                        expect(foundNewScore.playTime).toBe(newGameData.playTime);
                        
                        // Property 4: Should maintain only top 10 scores
                        expect(savedScores.length).toBeLessThanOrEqual(10);
                        
                        // Property 5: Scores should be sorted by score (descending)
                        for (let i = 0; i < savedScores.length - 1; i++) {
                            expect(savedScores[i].score).toBeGreaterThanOrEqual(savedScores[i + 1].score);
                        }
                        
                        // Property 6: All scores should be >= new score if new score is at the bottom
                        const newScoreIndex = savedScores.findIndex(entry => 
                            entry.name === newGameData.name && 
                            entry.score === newGameData.score &&
                            entry.date === newGameData.date
                        );
                        
                        for (let i = 0; i < newScoreIndex; i++) {
                            expect(savedScores[i].score).toBeGreaterThanOrEqual(newGameData.score);
                        }
                        
                    } else {
                        // Score doesn't qualify - should not be saved
                        // Property 7: Non-qualifying scores should not change the high scores
                        const scoresBeforeAttempt = storageSystem.loadHighScores();
                        
                        // Simulate attempting to add a non-qualifying score
                        const attemptedScores = [...scoresBeforeAttempt, newGameData]
                            .sort((a, b) => b.score - a.score)
                            .slice(0, 10);
                        
                        // If the new score didn't make it to top 10, it shouldn't be saved
                        const newScoreInTop10 = attemptedScores.find(entry => 
                            entry.name === newGameData.name && 
                            entry.score === newGameData.score &&
                            entry.date === newGameData.date
                        );
                        
                        if (!newScoreInTop10) {
                            // The scores should remain unchanged
                            const scoresAfter = storageSystem.loadHighScores();
                            expect(scoresAfter).toEqual(scoresBeforeAttempt);
                        }
                    }
                    
                    // Property 8: Round-trip consistency for high scores
                    const finalScores = storageSystem.loadHighScores();
                    const saveResult = storageSystem.saveHighScores(finalScores);
                    expect(saveResult).toBe(true);
                    
                    const reloadedScores = storageSystem.loadHighScores();
                    expect(reloadedScores).toEqual(finalScores);
                    
                    // Property 9: Data integrity - all entries should have required fields
                    finalScores.forEach(entry => {
                        expect(entry).toHaveProperty('name');
                        expect(entry).toHaveProperty('score');
                        expect(entry).toHaveProperty('level');
                        expect(entry).toHaveProperty('date');
                        expect(entry).toHaveProperty('enemiesDestroyed');
                        expect(entry).toHaveProperty('playTime');
                        
                        expect(typeof entry.name).toBe('string');
                        expect(typeof entry.score).toBe('number');
                        expect(typeof entry.level).toBe('number');
                        expect(typeof entry.date).toBe('string');
                        expect(typeof entry.enemiesDestroyed).toBe('number');
                        expect(typeof entry.playTime).toBe('number');
                        
                        expect(entry.name.length).toBeGreaterThan(0);
                        expect(entry.score).toBeGreaterThanOrEqual(0);
                        expect(entry.level).toBeGreaterThanOrEqual(1);
                        expect(entry.enemiesDestroyed).toBeGreaterThanOrEqual(0);
                        expect(entry.playTime).toBeGreaterThanOrEqual(1);
                    });
                }
            ), { numRuns: 100 });
        });
    });
    
    describe('Storage Availability', () => {
        test('should handle unavailable storage gracefully', () => {
            // Create storage system with unavailable storage
            mockStorage.setItem.mockImplementation(() => {
                throw new Error('Storage not available');
            });
            
            const unavailableStorage = new StorageSystem();
            
            // Should return false for save operations
            expect(unavailableStorage.saveSettings({ soundEnabled: false })).toBe(false);
            
            // Should return defaults for load operations
            expect(unavailableStorage.loadSettings()).toEqual(unavailableStorage.getDefaultSettings());
        });
    });
    
    describe('Error Handling Tests - Requirements 8.5', () => {
        describe('Corrupted Data Recovery', () => {
            test('should recover from corrupted game state data', () => {
                // Set corrupted JSON data
                mockStorage.getItem.mockReturnValue('{"invalid": json data}');
                
                const result = storageSystem.loadGameState();
                expect(result).toBeNull();
                
                // Should not throw error
                expect(() => storageSystem.loadGameState()).not.toThrow();
            });
            
            test('should recover from corrupted high scores data', () => {
                // Set corrupted JSON data
                mockStorage.getItem.mockReturnValue('invalid json string');
                
                const result = storageSystem.loadHighScores();
                expect(result).toEqual([]);
                
                // Should not throw error
                expect(() => storageSystem.loadHighScores()).not.toThrow();
            });
            
            test('should recover from corrupted settings data', () => {
                // Set corrupted JSON data
                mockStorage.getItem.mockReturnValue('{"soundEnabled": true, "invalid"}');
                
                const result = storageSystem.loadSettings();
                expect(result).toEqual(storageSystem.getDefaultSettings());
                
                // Should not throw error
                expect(() => storageSystem.loadSettings()).not.toThrow();
            });
            
            test('should recover from corrupted statistics data', () => {
                // Set corrupted JSON data
                mockStorage.getItem.mockReturnValue('not json at all');
                
                const result = storageSystem.loadStatistics();
                expect(result).toEqual(storageSystem.getDefaultStatistics());
                
                // Should not throw error
                expect(() => storageSystem.loadStatistics()).not.toThrow();
            });
            
            test('should handle null/undefined data gracefully', () => {
                mockStorage.getItem.mockReturnValue(null);
                
                expect(storageSystem.loadGameState()).toBeNull();
                expect(storageSystem.loadHighScores()).toEqual([]);
                expect(storageSystem.loadSettings()).toEqual(storageSystem.getDefaultSettings());
                expect(storageSystem.loadStatistics()).toEqual(storageSystem.getDefaultStatistics());
            });
            
            test('should handle empty string data gracefully', () => {
                mockStorage.getItem.mockReturnValue('');
                
                expect(storageSystem.loadGameState()).toBeNull();
                expect(storageSystem.loadHighScores()).toEqual([]);
                expect(storageSystem.loadSettings()).toEqual(storageSystem.getDefaultSettings());
                expect(storageSystem.loadStatistics()).toEqual(storageSystem.getDefaultStatistics());
            });
        });
        
        describe('Storage Quota Exceeded Scenarios', () => {
            test('should handle quota exceeded when saving game state', () => {
                mockStorage.setItem.mockImplementation(() => {
                    throw new DOMException('QuotaExceededError', 'QuotaExceededError');
                });
                
                const gameState = {
                    score: 1000,
                    level: 5,
                    lives: 3,
                    time: 120000
                };
                
                const result = storageSystem.saveGameState(gameState);
                expect(result).toBe(false);
                
                // Should not throw error
                expect(() => storageSystem.saveGameState(gameState)).not.toThrow();
            });
            
            test('should handle quota exceeded when saving high scores', () => {
                mockStorage.setItem.mockImplementation(() => {
                    throw new DOMException('QuotaExceededError', 'QuotaExceededError');
                });
                
                const highScores = [
                    { name: 'Player1', score: 1000, level: 5, date: '2024-01-01', enemiesDestroyed: 50, playTime: 300 }
                ];
                
                const result = storageSystem.saveHighScores(highScores);
                expect(result).toBe(false);
                
                // Should not throw error
                expect(() => storageSystem.saveHighScores(highScores)).not.toThrow();
            });
            
            test('should handle quota exceeded when saving settings', () => {
                mockStorage.setItem.mockImplementation(() => {
                    throw new DOMException('QuotaExceededError', 'QuotaExceededError');
                });
                
                const settings = { soundEnabled: false, musicEnabled: true };
                
                const result = storageSystem.saveSettings(settings);
                expect(result).toBe(false);
                
                // Should not throw error
                expect(() => storageSystem.saveSettings(settings)).not.toThrow();
            });
            
            test('should handle quota exceeded when saving statistics', () => {
                mockStorage.setItem.mockImplementation(() => {
                    throw new DOMException('QuotaExceededError', 'QuotaExceededError');
                });
                
                const stats = { gamesPlayed: 10, totalPlayTime: 3600 };
                
                const result = storageSystem.saveStatistics(stats);
                expect(result).toBe(false);
                
                // Should not throw error
                expect(() => storageSystem.saveStatistics(stats)).not.toThrow();
            });
            
            test('should handle generic storage errors', () => {
                mockStorage.setItem.mockImplementation(() => {
                    throw new Error('Generic storage error');
                });
                
                const gameState = { score: 100 };
                const result = storageSystem.saveGameState(gameState);
                expect(result).toBe(false);
            });
        });
        
        describe('Browser Storage Disabled Cases', () => {
            test('should detect when localStorage is completely unavailable', () => {
                // Mock localStorage to be undefined
                Object.defineProperty(window, 'localStorage', {
                    value: undefined,
                    writable: true
                });
                
                const unavailableStorage = new StorageSystem();
                expect(unavailableStorage.isAvailable).toBe(false);
            });
            
            test('should handle when localStorage throws on access', () => {
                // Mock localStorage to throw on any access
                Object.defineProperty(window, 'localStorage', {
                    get: () => {
                        throw new Error('localStorage is disabled');
                    },
                    configurable: true
                });
                
                const unavailableStorage = new StorageSystem();
                expect(unavailableStorage.isAvailable).toBe(false);
            });
            
            test('should handle private browsing mode restrictions', () => {
                // In private browsing, localStorage exists but setItem throws
                const privateBrowsingStorage = {
                    getItem: jest.fn(() => null),
                    setItem: jest.fn(() => {
                        throw new DOMException('QuotaExceededError', 'QuotaExceededError');
                    }),
                    removeItem: jest.fn(),
                    clear: jest.fn(),
                    length: 0,
                    key: jest.fn(() => null)
                };
                
                Object.defineProperty(window, 'localStorage', {
                    value: privateBrowsingStorage,
                    writable: true
                });
                
                const privateBrowsingStorageSystem = new StorageSystem();
                expect(privateBrowsingStorageSystem.isAvailable).toBe(false);
            });
            
            test('should provide fallback behavior when storage is disabled', () => {
                // Create storage system with disabled storage
                mockStorage.setItem.mockImplementation(() => {
                    throw new Error('Storage disabled');
                });
                
                const disabledStorage = new StorageSystem();
                
                // All save operations should return false
                expect(disabledStorage.saveGameState({ score: 100 })).toBe(false);
                expect(disabledStorage.saveHighScores([])).toBe(false);
                expect(disabledStorage.saveSettings({ soundEnabled: true })).toBe(false);
                expect(disabledStorage.saveStatistics({ gamesPlayed: 1 })).toBe(false);
                
                // All load operations should return defaults/null
                expect(disabledStorage.loadGameState()).toBeNull();
                expect(disabledStorage.loadHighScores()).toEqual([]);
                expect(disabledStorage.loadSettings()).toEqual(disabledStorage.getDefaultSettings());
                expect(disabledStorage.loadStatistics()).toEqual(disabledStorage.getDefaultStatistics());
                
                // Utility methods should handle disabled storage
                expect(disabledStorage.hasSavedGame()).toBe(false);
                expect(disabledStorage.clearGameState()).toBe(false);
                expect(disabledStorage.clearAllData()).toBe(false);
            });
            
            test('should handle storage info when storage is disabled', () => {
                mockStorage.setItem.mockImplementation(() => {
                    throw new Error('Storage disabled');
                });
                
                const disabledStorage = new StorageSystem();
                const storageInfo = disabledStorage.getStorageInfo();
                
                expect(storageInfo.available).toBe(false);
                expect(storageInfo.used).toBe(0);
                expect(storageInfo.total).toBe(0);
            });
        });
        
        describe('Data Validation and Integrity', () => {
            test('should validate data structure integrity', () => {
                const validData = { required: 'value', optional: 'test' };
                const invalidData = 'not an object';
                const missingRequired = { optional: 'test' };
                
                const schema = { required: ['required'] };
                
                expect(storageSystem.validateData(validData, schema)).toBe(true);
                expect(storageSystem.validateData(invalidData, schema)).toBe(false);
                expect(storageSystem.validateData(missingRequired, schema)).toBe(false);
            });
            
            test('should handle validation errors gracefully', () => {
                const invalidSchema = null;
                const testData = { test: 'value' };
                
                expect(() => storageSystem.validateData(testData, invalidSchema)).not.toThrow();
                expect(storageSystem.validateData(testData, invalidSchema)).toBe(false);
            });
            
            test('should handle circular reference in data', () => {
                const circularData = { name: 'test' };
                circularData.self = circularData;
                
                // Should not crash when trying to save circular data
                expect(() => storageSystem.saveGameState(circularData)).not.toThrow();
                
                // Should return false due to JSON.stringify error
                const result = storageSystem.saveGameState(circularData);
                expect(result).toBe(false);
            });
        });
        
        describe('Edge Cases and Boundary Conditions', () => {
            test('should handle very large data sets', () => {
                // Create a large game state object
                const largeGameState = {
                    score: 999999,
                    level: 100,
                    lives: 3,
                    largeArray: new Array(10000).fill(0).map((_, i) => ({ id: i, data: 'test'.repeat(100) }))
                };
                
                // Should handle large data gracefully
                expect(() => storageSystem.saveGameState(largeGameState)).not.toThrow();
            });
            
            test('should handle special characters in data', () => {
                const specialCharData = {
                    name: 'Player™ 🎮 ñáéíóú',
                    score: 1000,
                    specialChars: '!@#$%^&*()_+-=[]{}|;:,.<>?'
                };
                
                const saveResult = storageSystem.saveGameState(specialCharData);
                expect(saveResult).toBe(true);
                
                const loadResult = storageSystem.loadGameState();
                expect(loadResult.name).toBe(specialCharData.name);
                expect(loadResult.specialChars).toBe(specialCharData.specialChars);
            });
            
            test('should handle empty objects and arrays', () => {
                expect(storageSystem.saveGameState({})).toBe(true);
                expect(storageSystem.saveHighScores([])).toBe(true);
                expect(storageSystem.saveSettings({})).toBe(true);
                expect(storageSystem.saveStatistics({})).toBe(true);
                
                expect(storageSystem.loadGameState()).toEqual({});
                expect(storageSystem.loadHighScores()).toEqual([]);
            });
            
            test('should handle concurrent access attempts', () => {
                const gameState1 = { score: 100, player: 'Player1' };
                const gameState2 = { score: 200, player: 'Player2' };
                
                // Simulate concurrent saves
                const result1 = storageSystem.saveGameState(gameState1);
                const result2 = storageSystem.saveGameState(gameState2);
                
                expect(result1).toBe(true);
                expect(result2).toBe(true);
                
                // Last save should win
                const loaded = storageSystem.loadGameState();
                expect(loaded.player).toBe('Player2');
            });
        });
    });
});