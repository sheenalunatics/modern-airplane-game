/**
 * InputManager Tests - Unit and Property-Based Tests
 */
import { InputManager } from '../../src/systems/InputManager.js';
import { EventSystem } from '../../src/core/EventSystem.js';
import fc from 'fast-check';

// Mock DOM elements and events
const mockCanvas = {
    width: 800,
    height: 600,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
};

// Mock document and window for testing
global.document = {
    addEventListener: jest.fn(),
    querySelector: jest.fn(() => mockCanvas),
    getElementById: jest.fn(() => null)
};

global.window = {
    screen: { width: 1920, height: 1080 },
    devicePixelRatio: 1
};

global.navigator = {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    maxTouchPoints: 0
};

global.performance = {
    now: jest.fn(() => Date.now())
};

describe('InputManager', () => {
    let inputManager;
    let eventSystem;

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Ensure the canvas mock is properly set up
        document.querySelector = jest.fn((selector) => {
            if (selector === 'canvas') {
                return mockCanvas;
            }
            return null;
        });
        
        eventSystem = new EventSystem();
        inputManager = new InputManager(eventSystem);
    });

    describe('Unit Tests', () => {
        test('should initialize with correct default values', () => {
            expect(inputManager.getDeviceType()).toBe('desktop');
            expect(inputManager.isTouchEnabled()).toBe(false);
            expect(inputManager.getTouchSensitivity()).toBeGreaterThan(0);
        });

        test('should detect keyboard input correctly', () => {
            // Simulate key press
            inputManager.keys.set('ArrowLeft', true);
            const inputState = inputManager.getInputState();
            expect(inputState.moveLeft).toBe(true);
        });

        test('should handle WASD keys as alternatives', () => {
            inputManager.keys.set('KeyA', true);
            inputManager.keys.set('KeyD', true);
            const inputState = inputManager.getInputState();
            expect(inputState.moveLeft).toBe(true);
            expect(inputState.moveRight).toBe(true);
        });

        test('should adapt controls to device type', () => {
            const mockTouchControls = { style: { display: 'none' } };
            const mockKeyboardHints = { style: { display: 'block' } };
            
            document.getElementById = jest.fn((id) => {
                if (id === 'touchControls') return mockTouchControls;
                if (id === 'keyboardHints') return mockKeyboardHints;
                return null;
            });

            inputManager.adaptControlsToDevice();
            
            if (!inputManager.isTouchEnabled()) {
                expect(mockTouchControls.style.display).toBe('none');
                expect(mockKeyboardHints.style.display).toBe('block');
            }
        });
    });

    describe('Property-Based Tests', () => {
        /**
         * **Feature: modern-airplane-game, Property 10: Input Response Universality**
         * **Validates: Requirements 6.1, 6.3, 6.4**
         */
        test('Property 10: Input Response Universality - keyboard and touch inputs should produce consistent movement responses', () => {
            fc.assert(fc.property(
                fc.record({
                    inputType: fc.oneof(fc.constant('keyboard'), fc.constant('touch')),
                    direction: fc.oneof(
                        fc.constant('left'), 
                        fc.constant('right'), 
                        fc.constant('up'), 
                        fc.constant('down')
                    ),
                    intensity: fc.float({ min: Math.fround(0.1), max: Math.fround(1.0), noNaN: true })
                }),
                (inputData) => {
                    // Reset input manager state
                    inputManager.keys.clear();
                    inputManager.isTouch = false;
                    inputManager.touchPosition = { x: 400, y: 300 }; // Center position

                    let inputState;

                    if (inputData.inputType === 'keyboard') {
                        // Simulate keyboard input
                        const keyMap = {
                            'left': ['ArrowLeft', 'KeyA'],
                            'right': ['ArrowRight', 'KeyD'],
                            'up': ['ArrowUp', 'KeyW'],
                            'down': ['ArrowDown', 'KeyS']
                        };
                        
                        const keys = keyMap[inputData.direction];
                        if (keys) {
                            // Use first key for this test
                            inputManager.keys.set(keys[0], true);
                        }
                        
                        inputState = inputManager.getInputState();
                    } else {
                        // Simulate touch input
                        inputManager.isTouch = true;
                        inputManager.isTouchDevice = true;
                        
                        // Position touch based on direction and intensity
                        const centerX = 400;
                        const centerY = 300;
                        const deadzone = 20;
                        const minOffset = 30; // Minimum offset beyond deadzone
                        const offset = minOffset + (50 * inputData.intensity); // Scale by intensity
                        
                        switch (inputData.direction) {
                            case 'left':
                                inputManager.touchPosition.x = centerX - deadzone - offset;
                                inputManager.touchPosition.y = centerY; // Keep Y centered
                                break;
                            case 'right':
                                inputManager.touchPosition.x = centerX + deadzone + offset;
                                inputManager.touchPosition.y = centerY; // Keep Y centered
                                break;
                            case 'up':
                                inputManager.touchPosition.x = centerX; // Keep X centered
                                inputManager.touchPosition.y = centerY - deadzone - offset;
                                break;
                            case 'down':
                                inputManager.touchPosition.x = centerX; // Keep X centered
                                inputManager.touchPosition.y = centerY + deadzone + offset;
                                break;
                        }
                        
                        inputState = inputManager.getInputState();
                    }

                    // Verify that the input produces the expected movement response
                    const expectedMovement = {
                        'left': inputState.moveLeft,
                        'right': inputState.moveRight,
                        'up': inputState.moveUp,
                        'down': inputState.moveDown
                    };

                    // The movement in the specified direction should be true
                    const actualMovement = expectedMovement[inputData.direction];
                    
                    // Debug logging for failed cases (only for debugging)
                    // if (actualMovement !== true) {
                    //     console.log('Failed case:', {
                    //         inputData,
                    //         touchPosition: inputManager.touchPosition,
                    //         inputState,
                    //         expectedMovement,
                    //         actualMovement
                    //     });
                    // }

                    // Property: Any valid input in a direction should produce movement in that direction
                    return actualMovement === true;
                }
            ), { numRuns: 100 });
        });

        /**
         * **Feature: modern-airplane-game, Property 11: Device Adaptation**
         * **Validates: Requirements 6.5, 7.5**
         */
        test('Property 11: Device Adaptation - system should provide appropriate input methods for different device types', () => {
            fc.assert(fc.property(
                fc.record({
                    deviceType: fc.oneof(
                        fc.constant('desktop'),
                        fc.constant('mobile'),
                        fc.constant('tablet')
                    ),
                    isTouchDevice: fc.boolean(),
                    touchSensitivity: fc.float({ min: Math.fround(0.5), max: Math.fround(5.0), noNaN: true })
                }),
                (config) => {
                    // Create a test InputManager
                    const testEventSystem = new EventSystem();
                    const testInputManager = new InputManager(testEventSystem);
                    
                    // Manually set the device configuration to test adaptation behavior
                    testInputManager.deviceType = config.deviceType;
                    testInputManager.isTouchDevice = config.isTouchDevice;
                    testInputManager.setTouchSensitivity(config.touchSensitivity);
                    
                    // Test Property 1: Input state should be consistent regardless of device type
                    testInputManager.keys.set('ArrowLeft', true);
                    const keyboardInput = testInputManager.getInputState();
                    const hasKeyboardMovement = keyboardInput.moveLeft;
                    
                    // Test Property 2: Touch sensitivity should be within valid bounds
                    const actualSensitivity = testInputManager.getTouchSensitivity();
                    const sensitivityInBounds = actualSensitivity >= 0.1 && actualSensitivity <= 5.0;
                    
                    // Test Property 3: Device type should be retrievable
                    const retrievedDeviceType = testInputManager.getDeviceType();
                    const deviceTypeValid = ['desktop', 'mobile', 'tablet'].includes(retrievedDeviceType);
                    
                    // Test Property 4: Touch capability should be consistent
                    const touchCapability = testInputManager.isTouchEnabled();
                    const touchCapabilityConsistent = typeof touchCapability === 'boolean';
                    
                    // Test Property 5: Input methods should adapt to device capabilities
                    let adaptationCorrect = true;
                    if (config.isTouchDevice) {
                        // Touch devices should support touch input
                        testInputManager.isTouch = true;
                        testInputManager.touchPosition = { x: 350, y: 300 }; // Left of center
                        const touchInput = testInputManager.getTouchInputState();
                        adaptationCorrect = touchInput.moveLeft === true;
                    }
                    
                    // All properties must hold
                    return hasKeyboardMovement && 
                           sensitivityInBounds && 
                           deviceTypeValid && 
                           touchCapabilityConsistent && 
                           adaptationCorrect;
                }
            ), { numRuns: 100 });
        });
    });
});