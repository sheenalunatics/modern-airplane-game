/**
 * Tests for AudioSystem functionality
 */
import { AudioSystem } from '../../src/systems/AudioSystem.js';
import * as fc from 'fast-check';

// Mock Web Audio API for testing
const mockAudioContext = () => ({
    state: 'running',
    currentTime: 0,
    destination: {},
    createBufferSource: jest.fn(() => ({
        buffer: null,
        loop: false,
        connect: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
        onended: null
    })),
    createGain: jest.fn(() => ({
        gain: {
            value: 1,
            setValueAtTime: jest.fn(),
            exponentialRampToValueAtTime: jest.fn()
        },
        connect: jest.fn()
    })),
    createOscillator: jest.fn(() => ({
        type: 'sine',
        frequency: {
            setValueAtTime: jest.fn()
        },
        connect: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
        onended: null
    })),
    decodeAudioData: jest.fn(() => Promise.resolve({})),
    resume: jest.fn(() => Promise.resolve())
});

// Mock fetch for audio loading
global.fetch = jest.fn(() => 
    Promise.resolve({
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
    })
);

describe('AudioSystem', () => {
    let audioSystem;
    let mockContext;
    
    beforeEach(() => {
        // Mock AudioContext constructor
        mockContext = mockAudioContext();
        global.AudioContext = jest.fn(() => mockContext);
        global.webkitAudioContext = jest.fn(() => mockContext);
        
        audioSystem = new AudioSystem();
        audioSystem.audioContext = mockContext;
        
        // Clear all mocks
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
    });
    
    describe('Initialization', () => {
        test('should initialize with default settings', () => {
            expect(audioSystem.masterVolume).toBe(1.0);
            expect(audioSystem.soundEnabled).toBe(true);
            expect(audioSystem.musicEnabled).toBe(true);
            expect(audioSystem.sounds).toBeInstanceOf(Map);
            expect(audioSystem.activeSounds).toBeInstanceOf(Set);
        });
        
        test('should preload game sounds', async () => {
            await audioSystem.preloadAllSounds();
            
            // Check that essential game sounds are loaded
            expect(audioSystem.sounds.has('shoot')).toBe(true);
            expect(audioSystem.sounds.has('explosion')).toBe(true);
            expect(audioSystem.sounds.has('powerup')).toBe(true);
            expect(audioSystem.sounds.has('gameover')).toBe(true);
        });
    });
    
    describe('Sound Management', () => {
        beforeEach(async () => {
            await audioSystem.preloadAllSounds();
        });
        
        test('should play sound when enabled', () => {
            const soundInstance = audioSystem.playSound('shoot');
            
            expect(soundInstance).not.toBeNull();
            expect(mockContext.createOscillator).toHaveBeenCalled();
            expect(mockContext.createGain).toHaveBeenCalled();
        });
        
        test('should not play sound when disabled', () => {
            audioSystem.setSoundEnabled(false);
            
            const soundInstance = audioSystem.playSound('shoot');
            
            expect(soundInstance).toBeNull();
        });
        
        test('should not play music when music disabled', () => {
            audioSystem.setMusicEnabled(false);
            
            const musicInstance = audioSystem.playMusic('backgroundMusic');
            
            expect(musicInstance).toBeNull();
        });
        
        test('should stop all sounds', () => {
            const sound1 = audioSystem.playSound('shoot');
            const sound2 = audioSystem.playSound('explosion');
            
            const stopSpy1 = jest.spyOn(sound1, 'stop');
            const stopSpy2 = jest.spyOn(sound2, 'stop');
            
            audioSystem.stopAllSounds();
            
            expect(stopSpy1).toHaveBeenCalled();
            expect(stopSpy2).toHaveBeenCalled();
            expect(audioSystem.activeSounds.size).toBe(0);
        });
    });
    
    describe('Volume Control', () => {
        beforeEach(async () => {
            await audioSystem.preloadAllSounds();
        });
        
        test('should set master volume', () => {
            audioSystem.setMasterVolume(0.5);
            
            expect(audioSystem.masterVolume).toBe(0.5);
        });
        
        test('should clamp volume to valid range', () => {
            audioSystem.setMasterVolume(-0.5);
            expect(audioSystem.masterVolume).toBe(0);
            
            audioSystem.setMasterVolume(1.5);
            expect(audioSystem.masterVolume).toBe(1);
        });
        
        test('should set category volume', () => {
            audioSystem.setCategoryVolume('sfx', 0.8);
            
            expect(audioSystem.volumes.sfx).toBe(0.8);
        });
    });
    
    describe('Property-Based Tests', () => {
        /**
         * **Feature: modern-airplane-game, Property 2: Audio Response Completeness**
         * **Validates: Requirements 2.1, 2.2, 2.3, 2.4**
         * 
         * For any game event that should trigger audio (shooting, collision, power-up collection), 
         * the audio system should play the appropriate sound
         */
        test('Property 2: Audio response completeness', async () => {
            // Ensure sounds are preloaded
            await audioSystem.preloadAllSounds();
            
            fc.assert(fc.property(
                // Generator for game events that should trigger audio
                fc.constantFrom(
                    'shoot',        // Requirement 2.1: WHEN เครื่องบินยิงกระสุน THEN Audio_System SHALL เล่นเสียงยิง
                    'explosion',    // Requirement 2.2: WHEN กระสุนชนศัตรู THEN Audio_System SHALL เล่นเสียงระเบิด
                    'gameover',     // Requirement 2.3: WHEN เครื่องบินชนศัตรู THEN Audio_System SHALL เล่นเสียงเกมจบ
                    'powerup'       // Requirement 2.4: WHEN ผู้เล่นได้รับ Power_Up THEN Audio_System SHALL เล่นเสียงพิเศษ
                ),
                // Generator for audio system states
                fc.record({
                    soundEnabled: fc.boolean(),
                    musicEnabled: fc.boolean(),
                    masterVolume: fc.float({ min: 0, max: 1, noNaN: true }),
                    categoryVolume: fc.float({ min: 0, max: 1, noNaN: true })
                }),
                // Generator for sound parameters
                fc.record({
                    volume: fc.float({ min: 0, max: 1, noNaN: true }),
                    loop: fc.boolean(),
                    category: fc.constantFrom('sfx', 'music', 'ui')
                }),
                (eventType, systemState, soundParams) => {
                    // Set up audio system state
                    audioSystem.setSoundEnabled(systemState.soundEnabled);
                    audioSystem.setMusicEnabled(systemState.musicEnabled);
                    audioSystem.setMasterVolume(systemState.masterVolume);
                    audioSystem.setCategoryVolume(soundParams.category, systemState.categoryVolume);
                    
                    // Clear previous calls
                    jest.clearAllMocks();
                    
                    // Attempt to play the sound for the game event
                    const soundInstance = audioSystem.playSound(
                        eventType, 
                        soundParams.volume, 
                        soundParams.loop, 
                        soundParams.category
                    );
                    
                    // Property 1: Sound should exist in the system
                    expect(audioSystem.sounds.has(eventType)).toBe(true);
                    
                    // Property 2: Audio response should be consistent with system state
                    if (soundParams.category === 'music' && !systemState.musicEnabled) {
                        // Music should not play when music is disabled
                        expect(soundInstance).toBeNull();
                    } else if (soundParams.category !== 'music' && !systemState.soundEnabled) {
                        // Non-music sounds should not play when sound is disabled
                        expect(soundInstance).toBeNull();
                    } else {
                        // Sound should play when appropriate category is enabled
                        expect(soundInstance).not.toBeNull();
                        
                        // Property 3: Audio context methods should be called for sound generation
                        expect(mockContext.createOscillator).toHaveBeenCalled();
                        expect(mockContext.createGain).toHaveBeenCalled();
                        
                        // Property 4: Sound instance should have required methods
                        expect(soundInstance).toHaveProperty('stop');
                        expect(typeof soundInstance.stop).toBe('function');
                        
                        // Property 5: Sound should be tracked in active sounds
                        expect(audioSystem.activeSounds.has(soundInstance)).toBe(true);
                        
                        // Property 6: Sound should have correct category assigned
                        expect(soundInstance.category).toBe(soundParams.category);
                    }
                    
                    // Property 7: System state should remain consistent after playing sound
                    expect(audioSystem.soundEnabled).toBe(systemState.soundEnabled);
                    expect(audioSystem.musicEnabled).toBe(systemState.musicEnabled);
                    expect(audioSystem.masterVolume).toBe(systemState.masterVolume);
                    expect(audioSystem.volumes[soundParams.category]).toBe(systemState.categoryVolume);
                    
                    // Property 8: Multiple identical events should each produce a sound instance
                    const secondInstance = audioSystem.playSound(
                        eventType, 
                        soundParams.volume, 
                        soundParams.loop, 
                        soundParams.category
                    );
                    
                    // Both instances should be valid or both should be null (consistent behavior)
                    expect((soundInstance === null) === (secondInstance === null)).toBe(true);
                    
                    if (soundInstance && secondInstance) {
                        // Both should be tracked separately
                        expect(audioSystem.activeSounds.has(soundInstance)).toBe(true);
                        expect(audioSystem.activeSounds.has(secondInstance)).toBe(true);
                        expect(soundInstance).not.toBe(secondInstance);
                    }
                }
            ), { numRuns: 100 });
        });
        
        /**
         * Additional property test for sound lifecycle management
         */
        test('Property: Sound lifecycle consistency', async () => {
            await audioSystem.preloadAllSounds();
            
            fc.assert(fc.property(
                fc.constantFrom('shoot', 'explosion', 'powerup', 'gameover'),
                fc.record({
                    volume: fc.float({ min: 0, max: 1, noNaN: true }),
                    category: fc.constantFrom('sfx', 'music', 'ui')
                }),
                (soundName, params) => {
                    // Ensure sound is enabled for this test
                    audioSystem.setSoundEnabled(true);
                    audioSystem.setMusicEnabled(true);
                    
                    const initialActiveCount = audioSystem.activeSounds.size;
                    
                    // Play sound
                    const soundInstance = audioSystem.playSound(soundName, params.volume, false, params.category);
                    
                    if (soundInstance) {
                        // Property: Active sounds count should increase
                        expect(audioSystem.activeSounds.size).toBe(initialActiveCount + 1);
                        
                        // Property: Sound should be stoppable
                        audioSystem.stopSound(soundInstance);
                        
                        // Property: Stopping should work without errors
                        expect(() => audioSystem.stopSound(soundInstance)).not.toThrow();
                        
                        // Property: Stopping non-existent sound should not cause errors
                        expect(() => audioSystem.stopSound(null)).not.toThrow();
                        expect(() => audioSystem.stopSound(undefined)).not.toThrow();
                    }
                }
            ), { numRuns: 50 });
        });
    });
});