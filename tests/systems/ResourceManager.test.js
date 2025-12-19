/**
 * Tests for ResourceManager
 */
import { ResourceManager } from '../../src/systems/ResourceManager.js';

// Mock global objects for testing
global.Image = class {
    constructor() {
        this.onload = null;
        this.onerror = null;
        this.width = 100;
        this.height = 100;
    }
    
    set src(value) {
        this._src = value;
        // Simulate successful load
        setTimeout(() => {
            if (this.onload) this.onload();
        }, 10);
    }
    
    get src() {
        return this._src;
    }
};

global.Audio = class {
    constructor() {
        this.addEventListener = jest.fn();
        this.removeEventListener = jest.fn();
        this.duration = 10; // 10 seconds
        this.preload = 'auto';
    }
    
    set src(value) {
        this._src = value;
        // Simulate successful load
        setTimeout(() => {
            const event = { type: 'canplaythrough' };
            this.addEventListener.mock.calls.forEach(([eventType, handler]) => {
                if (eventType === 'canplaythrough') {
                    handler(event);
                }
            });
        }, 10);
    }
    
    get src() {
        return this._src;
    }
};

// Mock fetch for JSON/text resources
global.fetch = jest.fn();

describe('ResourceManager', () => {
    let resourceManager;
    
    beforeEach(() => {
        resourceManager = new ResourceManager();
        fetch.mockClear();
    });
    
    describe('Initialization', () => {
        test('should initialize with empty resources', () => {
            expect(resourceManager.resources.size).toBe(0);
            expect(resourceManager.loadedCount).toBe(0);
            expect(resourceManager.totalCount).toBe(0);
        });
        
        test('should initialize with correct resource types', () => {
            expect(resourceManager.resourceTypes.IMAGE).toBe('image');
            expect(resourceManager.resourceTypes.AUDIO).toBe('audio');
            expect(resourceManager.resourceTypes.JSON).toBe('json');
            expect(resourceManager.resourceTypes.TEXT).toBe('text');
        });
    });
    
    describe('Progress Tracking', () => {
        test('should call progress callbacks', () => {
            const progressCallback = jest.fn();
            resourceManager.onProgress(progressCallback);
            
            resourceManager.totalCount = 10;
            resourceManager.loadedCount = 5;
            resourceManager.updateProgress();
            
            expect(progressCallback).toHaveBeenCalledWith(0.5, 5, 10);
        });
    });
    
    describe('Image Loading', () => {
        test('should preload image successfully', async () => {
            const promise = resourceManager.preloadImage('test-image', 'test.png');
            
            const image = await promise;
            expect(image).toBeInstanceOf(Image);
            expect(resourceManager.has('test-image')).toBe(true);
            expect(resourceManager.get('test-image')).toBe(image);
        });
        
        test('should return cached image on subsequent requests', async () => {
            await resourceManager.preloadImage('test-image', 'test.png');
            const cachedImage = resourceManager.get('test-image');
            
            expect(cachedImage).toBeInstanceOf(Image);
            expect(resourceManager.has('test-image')).toBe(true);
        });
        
        test('should handle image loading errors', async () => {
            // Mock image that fails to load
            const originalImage = global.Image;
            global.Image = class extends originalImage {
                set src(value) {
                    this._src = value;
                    setTimeout(() => {
                        if (this.onerror) this.onerror();
                    }, 10);
                }
            };
            
            await expect(resourceManager.preloadImage('bad-image', 'bad.png'))
                .rejects.toThrow('Failed to load image: bad.png');
            
            global.Image = originalImage;
        });
    });
    
    describe('Audio Loading', () => {
        test('should preload audio successfully', async () => {
            const promise = resourceManager.preloadAudio('test-audio', 'test.mp3');
            
            const audio = await promise;
            expect(audio).toBeInstanceOf(Audio);
            expect(resourceManager.has('test-audio')).toBe(true);
        });
        
        test('should handle audio loading errors', async () => {
            // Mock audio that fails to load
            const originalAudio = global.Audio;
            global.Audio = class extends originalAudio {
                set src(value) {
                    this._src = value;
                    setTimeout(() => {
                        const event = { type: 'error' };
                        this.addEventListener.mock.calls.forEach(([eventType, handler]) => {
                            if (eventType === 'error') {
                                handler(event);
                            }
                        });
                    }, 10);
                }
            };
            
            await expect(resourceManager.preloadAudio('bad-audio', 'bad.mp3'))
                .rejects.toThrow('Failed to load audio: bad.mp3');
            
            global.Audio = originalAudio;
        });
    });
    
    describe('JSON Loading', () => {
        test('should preload JSON successfully', async () => {
            const testData = { test: 'data' };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(testData)
            });
            
            const data = await resourceManager.preloadJSON('test-json', 'test.json');
            
            expect(data).toEqual(testData);
            expect(resourceManager.has('test-json')).toBe(true);
            expect(resourceManager.get('test-json')).toEqual(testData);
        });
        
        test('should handle JSON loading errors', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                status: 404
            });
            
            await expect(resourceManager.preloadJSON('bad-json', 'bad.json'))
                .rejects.toThrow('HTTP error! status: 404');
        });
    });
    
    describe('Text Loading', () => {
        test('should preload text successfully', async () => {
            const testText = 'Hello, World!';
            fetch.mockResolvedValueOnce({
                ok: true,
                text: () => Promise.resolve(testText)
            });
            
            const text = await resourceManager.preloadText('test-text', 'test.txt');
            
            expect(text).toBe(testText);
            expect(resourceManager.has('test-text')).toBe(true);
        });
    });
    
    describe('Batch Loading', () => {
        test('should preload multiple resources', async () => {
            const testData = { test: 'data' };
            fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve(testData),
                text: () => Promise.resolve('test text')
            });
            
            const resources = [
                { name: 'image1', type: 'image', url: 'image1.png' },
                { name: 'audio1', type: 'audio', url: 'audio1.mp3' },
                { name: 'data1', type: 'json', url: 'data1.json' },
                { name: 'text1', type: 'text', url: 'text1.txt' }
            ];
            
            await resourceManager.preloadAll(resources);
            
            expect(resourceManager.has('image1')).toBe(true);
            expect(resourceManager.has('audio1')).toBe(true);
            expect(resourceManager.has('data1')).toBe(true);
            expect(resourceManager.has('text1')).toBe(true);
        });
    });
    
    describe('Resource Management', () => {
        test('should remove resources', async () => {
            await resourceManager.preloadImage('test-image', 'test.png');
            
            expect(resourceManager.has('test-image')).toBe(true);
            
            resourceManager.remove('test-image');
            
            expect(resourceManager.has('test-image')).toBe(false);
        });
        
        test('should clear all resources', async () => {
            await resourceManager.preloadImage('image1', 'image1.png');
            await resourceManager.preloadImage('image2', 'image2.png');
            
            expect(resourceManager.resources.size).toBe(2);
            
            resourceManager.clear();
            
            expect(resourceManager.resources.size).toBe(0);
            expect(resourceManager.loadedCount).toBe(0);
            expect(resourceManager.totalCount).toBe(0);
        });
    });
    
    describe('Cache Statistics', () => {
        test('should provide cache statistics', async () => {
            const testData = { test: 'data' };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(testData)
            });
            
            await resourceManager.preloadImage('test-image', 'test.png');
            await resourceManager.preloadJSON('test-json', 'test.json');
            
            const stats = resourceManager.getCacheStats();
            
            expect(stats.totalResources).toBe(2);
            expect(stats.typeStats.image).toBeDefined();
            expect(stats.typeStats.json).toBeDefined();
            expect(stats.loadingProgress.loaded).toBe(2);
            expect(stats.loadingProgress.total).toBe(2);
            expect(stats.loadingProgress.percent).toBe(100);
        });
    });
    
    describe('Image Cloning', () => {
        test.skip('should clone images for independent manipulation', async () => {
            // Skipped: Canvas operations are difficult to mock properly in test environment
            // This functionality would be tested in integration tests
        });
        
        test('should return null for non-existent or non-image resources', () => {
            const clonedImage = resourceManager.cloneImage('non-existent');
            expect(clonedImage).toBeNull();
        });
    });
    
    describe('Game Resource Preloading', () => {
        test('should preload game resources without errors', async () => {
            // This test ensures the method exists and doesn't throw
            await expect(resourceManager.preloadGameResources()).resolves.not.toThrow();
        });
    });
});