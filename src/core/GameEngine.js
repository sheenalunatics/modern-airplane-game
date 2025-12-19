import { PerformanceManager } from '../systems/PerformanceManager.js';
import { ResourceManager } from '../systems/ResourceManager.js';

/**
 * GameEngine - Core game loop and system coordination with performance optimizations
 */
export class GameEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        
        this.isRunning = false;
        this.isPaused = false;
        this.lastFrameTime = 0;
        this.deltaTime = 0;
        
        // Performance management
        this.performanceManager = new PerformanceManager();
        this.resourceManager = new ResourceManager();
        
        // Systems will be injected
        this.stateManager = null;
        this.renderSystem = null;
        this.inputManager = null;
        this.audioSystem = null;
        this.entityManager = null;
        this.effectSystem = null;
        this.storageSystem = null;
        this.powerUpSystem = null;
        this.menuSystem = null;
    }
    
    /**
     * Initialize all game systems
     */
    initialize(systems) {
        this.stateManager = systems.stateManager;
        this.renderSystem = systems.renderSystem;
        this.inputManager = systems.inputManager;
        this.audioSystem = systems.audioSystem;
        this.entityManager = systems.entityManager;
        this.effectSystem = systems.effectSystem;
        this.storageSystem = systems.storageSystem;
        this.powerUpSystem = systems.powerUpSystem;
        this.menuSystem = systems.menuSystem;
        this.game = systems.game; // Add reference to main game instance
    }
    
    /**
     * Start the game engine
     */
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.isPaused = false;
        this.lastFrameTime = performance.now();
        this.gameLoop(this.lastFrameTime);
    }
    
    /**
     * Pause the game
     */
    pause() {
        this.isPaused = true;
    }
    
    /**
     * Resume the game
     */
    resume() {
        this.isPaused = false;
        this.lastFrameTime = performance.now();
    }
    
    /**
     * Stop the game engine
     */
    stop() {
        this.isRunning = false;
        this.isPaused = false;
    }
    
    /**
     * Main game loop with performance monitoring
     */
    gameLoop(currentTime) {
        if (!this.isRunning) return;
        
        // Calculate delta time
        this.deltaTime = (currentTime - this.lastFrameTime) / 1000; // Convert to seconds
        this.lastFrameTime = currentTime;
        
        // Update performance metrics
        this.performanceManager.update(this.deltaTime);
        
        // Update and render if not paused
        if (!this.isPaused) {
            this.update(this.deltaTime);
            this.render();
            
            // Update entity counts for performance monitoring
            if (this.entityManager && this.effectSystem) {
                const entityCount = this.entityManager.getEntities().length;
                const particleCount = this.effectSystem.getParticles().length;
                const effectCount = this.effectSystem.getEffects().length;
                
                this.performanceManager.updateEntityCounts(entityCount, particleCount, effectCount);
            }
            
            // Apply adaptive quality settings
            this.applyQualitySettings();
        }
        
        // Continue loop
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    /**
     * Apply quality settings based on performance
     */
    applyQualitySettings() {
        const qualitySettings = this.performanceManager.getQualitySettings();
        
        // Apply to effect system
        if (this.effectSystem) {
            this.effectSystem.setQualityMultiplier(qualitySettings.particleQuality);
            this.effectSystem.setLimits(qualitySettings.maxParticles, qualitySettings.maxEffects);
        }
        
        // Apply to render system
        if (this.renderSystem) {
            this.renderSystem.setRenderQuality(qualitySettings.renderQuality);
        }
    }
    
    /**
     * Get performance metrics
     */
    getPerformanceMetrics() {
        return this.performanceManager.getMetrics();
    }
    
    /**
     * Get performance status
     */
    getPerformanceStatus() {
        return this.performanceManager.getPerformanceStatus();
    }
    
    /**
     * Preload game resources
     */
    async preloadResources() {
        return this.resourceManager.preloadGameResources();
    }
    
    /**
     * Update all game systems
     */
    update(deltaTime) {
        // Update input
        if (this.inputManager) {
            this.inputManager.update();
        }
        
        // Update main game logic (player movement, shooting, enemy spawning)
        if (this.game) {
            this.game.update(deltaTime);
        }
        
        // Update entities
        if (this.entityManager) {
            this.entityManager.update(deltaTime);
        }
        
        // Update effects
        if (this.effectSystem) {
            this.effectSystem.update(deltaTime);
        }
        
        // Update state
        if (this.stateManager) {
            this.stateManager.update(deltaTime);
        }
        
        // Update menu system
        if (this.menuSystem) {
            this.menuSystem.update(deltaTime);
        }
    }
    
    /**
     * Render all game systems
     */
    render() {
        if (this.renderSystem) {
            this.renderSystem.render(
                this.entityManager?.getEntities() || [],
                this.effectSystem?.getEffects() || [],
                this.stateManager?.getCurrentState() || {},
                this.effectSystem?.getParticles() || []
            );
        }
    }
}
