/**
 * Tests for ScoreManager functionality
 */
import { ScoreManager } from '../../src/systems/ScoreManager.js';
import { StorageSystem } from '../../src/systems/StorageSystem.js';
import { EventSystem } from '../../src/core/EventSystem.js';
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

describe('ScoreManager', () => {
    let scoreManager;
    let storageSystem;
    let eventSystem;
    let mockStorage;
    
    beforeEach(() => {
        // Create fresh mock storage for each test
        mockStorage = createMockStorage();
        
        // Replace global localStorage with mock
        Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
        });
        
        // Initialize systems
        eventSystem = new EventSystem();
        storageSystem = new StorageSystem();
        scoreManager = new ScoreManager(storageSystem, eventSystem);
        
        // Clear all mocks
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
    });
    
    describe('Initialization', () => {
        test('should initialize with default game stats', () => {
            const stats = scoreManager.getCurrentStats();
            
            expect(stats.score).toBe(0);
            expect(stats.level).toBe(1);
            expect(stats.enemiesDestroyed).toBe(0);
            expect(stats.bulletsShot).toBe(0);
            expect(stats.powerUpsCollected).toBe(0);
            expect(stats.playTime).toBe(0);
        });
        
        test('should have no game start time initially', () => {
            expect(scoreManager.gameStartTime).toBeNull();
        });
    });
    
    describe('Game Session Management', () => {
        test('should start new game and set start time', () => {
            const beforeTime = Date.now();
            scoreManager.startNewGame();
            const afterTime = Date.now();
            
            expect(scoreManager.gameStartTime).toBeGreaterThanOrEqual(beforeTime);
            expect(scoreManager.gameStartTime).toBeLessThanOrEqual(afterTime);
            
            const stats = scoreManager.getCurrentStats();
            expect(stats.startTime).toBe(scoreManager.gameStartTime);
        });
        
        test('should reset stats when starting new game', () => {
            // Set some stats first
            scoreManager.addPoints(100);
            scoreManager.handleBulletShot({});
            scoreManager.handlePowerUpCollected({});
            
            // Start new game
            scoreManager.startNewGame();
            
            const stats = scoreManager.getCurrentStats();
            expect(stats.score).toBe(0);
            expect(stats.level).toBe(1);
            expect(stats.enemiesDestroyed).toBe(0);
            expect(stats.bulletsShot).toBe(0);
            expect(stats.powerUpsCollected).toBe(0);
        });
    });
    
    describe('Score Management', () => {
        test('should add points correctly', () => {
            const initialScore = scoreManager.getCurrentScore();
            const pointsToAdd = 50;
            
            const newScore = scoreManager.addPoints(pointsToAdd);
            
            expect(newScore).toBe(initialScore + pointsToAdd);
            expect(scoreManager.getCurrentScore()).toBe(newScore);
        });
        
        test('should update level based on score', () => {
            // Level should increase every 100 points
            scoreManager.addPoints(150);
            
            expect(scoreManager.getCurrentLevel()).toBe(2);
            
            scoreManager.addPoints(50); // Total 200
            expect(scoreManager.getCurrentLevel()).toBe(3);
        });
        
        test('should handle enemy destroyed events', () => {
            const enemyData = {
                enemyType: 'FLY',
                points: 10
            };
            
            scoreManager.handleEnemyDestroyed(enemyData);
            
            const stats = scoreManager.getCurrentStats();
            expect(stats.score).toBe(10);
            expect(stats.enemiesDestroyed).toBe(1);
        });
        
        test('should track bullet shots', () => {
            scoreManager.handleBulletShot({});
            scoreManager.handleBulletShot({});
            
            const stats = scoreManager.getCurrentStats();
            expect(stats.bulletsShot).toBe(2);
        });
        
        test('should track power-up collections', () => {
            scoreManager.handlePowerUpCollected({});
            scoreManager.handlePowerUpCollected({});
            scoreManager.handlePowerUpCollected({});
            
            const stats = scoreManager.getCurrentStats();
            expect(stats.powerUpsCollected).toBe(3);
        });
    });
    
    describe('High Score Management', () => {
        test('should check if score qualifies as high score', () => {
            // Empty high scores - any score should qualify
            expect(scoreManager.checkHighScore(10)).toBe(true);
            
            // Add some high scores
            const highScores = [
                { score: 100 }, { score: 90 }, { score: 80 }, { score: 70 }, { score: 60 },
                { score: 50 }, { score: 40 }, { score: 30 }, { score: 20 }, { score: 10 }
            ];
            storageSystem.saveHighScores(highScores);
            
            // Score higher than lowest should qualify
            expect(scoreManager.checkHighScore(15)).toBe(true);
            
            // Score lower than lowest should not qualify
            expect(scoreManager.checkHighScore(5)).toBe(false);
        });
        
        test('should add high score entry', () => {
            scoreManager.addPoints(100);
            
            const saved = scoreManager.addHighScore('Test Player');
            expect(saved).toBe(true);
            
            const highScores = scoreManager.getHighScores();
            expect(highScores).toHaveLength(1);
            expect(highScores[0].name).toBe('Test Player');
            expect(highScores[0].score).toBe(100);
            expect(highScores[0].level).toBe(2); // 100 points = level 2
        });
        
        test('should maintain only top 10 high scores', () => {
            // Add 12 scores
            for (let i = 0; i < 12; i++) {
                scoreManager.startNewGame();
                scoreManager.addPoints((i + 1) * 10);
                scoreManager.addHighScore(`Player ${i + 1}`);
            }
            
            const highScores = scoreManager.getHighScores();
            expect(highScores).toHaveLength(10);
            
            // Should be sorted by score (descending)
            expect(highScores[0].score).toBe(120); // Player 12
            expect(highScores[9].score).toBe(30);  // Player 3
        });
    });
    
    describe('Statistics Management', () => {
        test('should update overall statistics on game end', () => {
            scoreManager.startNewGame();
            scoreManager.addPoints(50);
            scoreManager.handleBulletShot({});
            scoreManager.handleBulletShot({});
            scoreManager.handleEnemyDestroyed({ enemyType: 'FLY', points: 10 });
            
            // Mock some play time
            scoreManager.gameStartTime = Date.now() - 5000; // 5 seconds ago
            
            scoreManager.endGame();
            
            const stats = scoreManager.getOverallStatistics();
            expect(stats.gamesPlayed).toBe(1);
            expect(stats.enemiesDestroyed).toBe(1);
            expect(stats.bulletsShot).toBe(2);
            expect(stats.highestScore).toBe(60); // 50 + 10 from enemy
        });
        
        test('should calculate accuracy correctly', () => {
            scoreManager.handleBulletShot({});
            scoreManager.handleBulletShot({});
            scoreManager.handleBulletShot({});
            scoreManager.handleBulletShot({});
            scoreManager.handleEnemyDestroyed({ enemyType: 'FLY', points: 10 });
            scoreManager.handleEnemyDestroyed({ enemyType: 'FLY', points: 10 });
            
            // 2 hits out of 4 shots = 50% accuracy
            expect(scoreManager.getAccuracy()).toBe(50);
        });
        
        test('should handle zero bullets shot for accuracy', () => {
            expect(scoreManager.getAccuracy()).toBe(0);
        });
    });
    
    describe('Utility Functions', () => {
        test('should format score with Thai locale', () => {
            const formatted = scoreManager.getFormattedScore(1234);
            expect(formatted).toBe('1,234');
        });
        
        test('should format time correctly', () => {
            expect(scoreManager.getFormattedTime(65)).toBe('1:05');
            expect(scoreManager.getFormattedTime(3661)).toBe('61:01');
            expect(scoreManager.getFormattedTime(30)).toBe('0:30');
        });
        
        test('should calculate score multiplier based on level', () => {
            scoreManager.addPoints(0); // Level 1
            expect(scoreManager.getScoreMultiplier()).toBe(1);
            
            scoreManager.addPoints(500); // Level 6
            expect(scoreManager.getScoreMultiplier()).toBe(2);
            
            scoreManager.addPoints(500); // Level 11
            expect(scoreManager.getScoreMultiplier()).toBe(3);
        });
    });
    
    describe('Event Integration', () => {
        test('should emit events when score updates', (done) => {
            eventSystem.on('SCORE_UPDATED', (data) => {
                expect(data.score).toBe(50);
                expect(data.points).toBe(50);
                expect(data.source).toBe('test');
                done();
            });
            
            scoreManager.addPoints(50, 'test');
        });
        
        test('should emit level up events', (done) => {
            eventSystem.on('LEVEL_UP', (data) => {
                expect(data.level).toBe(2);
                done();
            });
            
            scoreManager.addPoints(100);
        });
    });
    
    describe('Property-Based Tests', () => {
        /**
         * **Feature: modern-airplane-game, Property 9: Statistics Tracking Accuracy**
         * **Validates: Requirements 5.4, 5.5**
         */
        test('Property 9: Statistics Tracking Accuracy', () => {
            fc.assert(fc.property(
                // Generator for game session events
                fc.record({
                    enemyDestroyedEvents: fc.array(
                        fc.record({
                            enemyType: fc.constantFrom('FLY', 'FAST_FLY', 'UFO'),
                            points: fc.integer({ min: 10, max: 100 })
                        }),
                        { minLength: 0, maxLength: 50 }
                    ),
                    bulletShotEvents: fc.integer({ min: 0, max: 100 }),
                    powerUpCollectedEvents: fc.integer({ min: 0, max: 20 }),
                    gameSessionDuration: fc.integer({ min: 1000, max: 300000 }) // 1 second to 5 minutes in milliseconds
                }),
                (gameEvents) => {
                    // Create fresh systems for each test
                    const testMockStorage = createMockStorage();
                    Object.defineProperty(window, 'localStorage', {
                        value: testMockStorage,
                        writable: true
                    });
                    
                    const testEventSystem = new EventSystem();
                    const testStorageSystem = new StorageSystem();
                    const testScoreManager = new ScoreManager(testStorageSystem, testEventSystem);
                    
                    // Mock Date.now() to control timing
                    const baseTime = 1000000000000; // Fixed base timestamp
                    const gameStartTime = baseTime;
                    const gameEndTime = baseTime + gameEvents.gameSessionDuration;
                    
                    const originalDateNow = Date.now;
                    let currentMockTime = gameStartTime;
                    
                    Date.now = jest.fn(() => currentMockTime);
                    
                    try {
                        // Start a new game session
                        testScoreManager.startNewGame();
                        
                        // Track expected values
                        let expectedScore = 0;
                        let expectedEnemiesDestroyed = 0;
                        let expectedBulletsShot = gameEvents.bulletShotEvents;
                        let expectedPowerUpsCollected = gameEvents.powerUpCollectedEvents;
                        
                        // Simulate enemy destroyed events
                        gameEvents.enemyDestroyedEvents.forEach(event => {
                            testScoreManager.handleEnemyDestroyed(event);
                            expectedScore += event.points;
                            expectedEnemiesDestroyed++;
                        });
                        
                        // Simulate bullet shot events
                        for (let i = 0; i < gameEvents.bulletShotEvents; i++) {
                            testScoreManager.handleBulletShot({});
                        }
                        
                        // Simulate power-up collected events
                        for (let i = 0; i < gameEvents.powerUpCollectedEvents; i++) {
                            testScoreManager.handlePowerUpCollected({});
                        }
                        
                        // Advance time to simulate game session duration
                        currentMockTime = gameEndTime;
                        
                        // Get current statistics
                        const currentStats = testScoreManager.getCurrentStats();
                        
                        // Property: All statistics should be accurately tracked
                        expect(currentStats.score).toBe(expectedScore);
                        expect(currentStats.enemiesDestroyed).toBe(expectedEnemiesDestroyed);
                        expect(currentStats.bulletsShot).toBe(expectedBulletsShot);
                        expect(currentStats.powerUpsCollected).toBe(expectedPowerUpsCollected);
                        
                        // Property: Play time should be accurately calculated
                        const expectedPlayTime = Math.floor(gameEvents.gameSessionDuration / 1000);
                        expect(currentStats.playTime).toBe(expectedPlayTime);
                        
                        // Property: Level should be calculated correctly based on score
                        const expectedLevel = Math.floor(expectedScore / 100) + 1;
                        expect(currentStats.level).toBe(expectedLevel);
                        
                        // Property: Accuracy calculation should be correct
                        const expectedAccuracy = expectedBulletsShot > 0 ? 
                            Math.round((expectedEnemiesDestroyed / expectedBulletsShot) * 100) : 0;
                        expect(testScoreManager.getAccuracy()).toBe(expectedAccuracy);
                        
                        // End the game and check overall statistics update
                        const gameResult = testScoreManager.endGame();
                        const overallStats = testScoreManager.getOverallStatistics();
                        
                        // Property: Overall statistics should accumulate correctly
                        expect(overallStats.gamesPlayed).toBe(1);
                        expect(overallStats.enemiesDestroyed).toBe(expectedEnemiesDestroyed);
                        expect(overallStats.bulletsShot).toBe(expectedBulletsShot);
                        expect(overallStats.powerUpsCollected).toBe(expectedPowerUpsCollected);
                        expect(overallStats.highestScore).toBe(expectedScore);
                        expect(overallStats.highestLevel).toBe(expectedLevel);
                        
                        // Property: Game result should contain accurate final statistics
                        expect(gameResult.stats.score).toBe(expectedScore);
                        expect(gameResult.stats.enemiesDestroyed).toBe(expectedEnemiesDestroyed);
                        expect(gameResult.stats.bulletsShot).toBe(expectedBulletsShot);
                        expect(gameResult.stats.powerUpsCollected).toBe(expectedPowerUpsCollected);
                        expect(gameResult.stats.playTime).toBe(expectedPlayTime);
                        
                        return true;
                    } finally {
                        // Restore original Date.now
                        Date.now = originalDateNow;
                    }
                }
            ), { numRuns: 100 });
        });
    });
});