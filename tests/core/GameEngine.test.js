/**
 * Tests for GameEngine core functionality
 */
import { GameEngine } from '../../src/core/GameEngine.js';

describe('GameEngine', () => {
    let canvas;
    let gameEngine;
    
    beforeEach(() => {
        // Create mock canvas
        canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 600;
        
        gameEngine = new GameEngine(canvas);
    });
    
    afterEach(() => {
        if (gameEngine.isRunning) {
            gameEngine.stop();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with canvas', () => {
            expect(gameEngine.canvas).toBe(canvas);
            expect(gameEngine.width).toBe(800);
            expect(gameEngine.height).toBe(600);
            expect(gameEngine.isRunning).toBe(false);
            expect(gameEngine.isPaused).toBe(false);
        });
        
        test('should have null systems before initialization', () => {
            expect(gameEngine.stateManager).toBeNull();
            expect(gameEngine.renderSystem).toBeNull();
            expect(gameEngine.inputManager).toBeNull();
        });
    });
    
    describe('System Management', () => {
        test('should initialize systems correctly', () => {
            const mockSystems = {
                stateManager: { update: jest.fn() },
                renderSystem: { render: jest.fn() },
                inputManager: { update: jest.fn() },
                audioSystem: { playSound: jest.fn() },
                entityManager: { update: jest.fn(), getEntities: jest.fn(() => []) },
                effectSystem: { update: jest.fn(), getEffects: jest.fn(() => []) },
                storageSystem: { saveGameState: jest.fn() }
            };
            
            gameEngine.initialize(mockSystems);
            
            expect(gameEngine.stateManager).toBe(mockSystems.stateManager);
            expect(gameEngine.renderSystem).toBe(mockSystems.renderSystem);
            expect(gameEngine.inputManager).toBe(mockSystems.inputManager);
        });
    });
    
    describe('Game Loop Control', () => {
        test('should start game loop', () => {
            gameEngine.start();
            
            expect(gameEngine.isRunning).toBe(true);
            expect(gameEngine.isPaused).toBe(false);
        });
        
        test('should not start if already running', () => {
            gameEngine.start();
            const firstStartTime = gameEngine.lastFrameTime;
            
            gameEngine.start(); // Try to start again
            
            expect(gameEngine.lastFrameTime).toBe(firstStartTime);
        });
        
        test('should pause game', () => {
            gameEngine.start();
            gameEngine.pause();
            
            expect(gameEngine.isRunning).toBe(true);
            expect(gameEngine.isPaused).toBe(true);
        });
        
        test('should resume game', () => {
            gameEngine.start();
            gameEngine.pause();
            gameEngine.resume();
            
            expect(gameEngine.isRunning).toBe(true);
            expect(gameEngine.isPaused).toBe(false);
        });
        
        test('should stop game', () => {
            gameEngine.start();
            gameEngine.stop();
            
            expect(gameEngine.isRunning).toBe(false);
            expect(gameEngine.isPaused).toBe(false);
        });
    });
    
    describe('Update and Render', () => {
        test('should call system updates when not paused', () => {
            const mockSystems = {
                stateManager: { update: jest.fn() },
                renderSystem: { render: jest.fn() },
                inputManager: { update: jest.fn() },
                entityManager: { update: jest.fn(), getEntities: jest.fn(() => []) },
                effectSystem: { update: jest.fn(), getEffects: jest.fn(() => []) }
            };
            
            gameEngine.initialize(mockSystems);
            
            gameEngine.update(0.016); // 60fps delta
            
            expect(mockSystems.inputManager.update).toHaveBeenCalled();
            expect(mockSystems.entityManager.update).toHaveBeenCalledWith(0.016);
            expect(mockSystems.effectSystem.update).toHaveBeenCalledWith(0.016);
            expect(mockSystems.stateManager.update).toHaveBeenCalledWith(0.016);
        });
        
        test('should call render system', () => {
            const mockEntities = [{ id: 1, type: 'AIRPLANE' }];
            const mockEffects = [{ id: 1, type: 'EXPLOSION' }];
            const mockParticles = [{ id: 1, position: { x: 100, y: 100 } }];
            const mockState = { state: 'PLAYING', score: 100 };
            
            const mockSystems = {
                renderSystem: { render: jest.fn() },
                entityManager: { getEntities: jest.fn(() => mockEntities) },
                effectSystem: { 
                    getEffects: jest.fn(() => mockEffects),
                    getParticles: jest.fn(() => mockParticles)
                },
                stateManager: { getCurrentState: jest.fn(() => mockState) }
            };
            
            gameEngine.initialize(mockSystems);
            
            gameEngine.render();
            
            expect(mockSystems.renderSystem.render).toHaveBeenCalledWith(
                mockEntities,
                mockEffects,
                mockState,
                mockParticles
            );
        });
    });
});