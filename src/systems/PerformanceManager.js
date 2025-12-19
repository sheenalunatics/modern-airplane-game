/**
 * PerformanceManager - Monitors and manages game performance
 */
export class PerformanceManager {
    constructor() {
        this.frameRate = 60;
        this.targetFrameTime = 1000 / this.frameRate; // 16.67ms for 60fps
        this.frameTimes = [];
        this.maxFrameTimeHistory = 60; // Keep last 60 frames
        
        this.performanceMetrics = {
            fps: 60,
            averageFrameTime: 16.67,
            worstFrameTime: 16.67,
            memoryUsage: 0,
            entityCount: 0,
            particleCount: 0,
            effectCount: 0
        };
        
        this.qualitySettings = {
            particleQuality: 1.0,    // 0.0 to 1.0
            effectQuality: 1.0,      // 0.0 to 1.0
            renderQuality: 1.0,      // 0.0 to 1.0
            maxParticles: 500,
            maxEffects: 100,
            adaptiveQuality: true
        };
        
        this.lastFrameTime = performance.now();
        this.frameCount = 0;
        this.lastFpsUpdate = performance.now();
        
        // Performance thresholds
        this.lowPerformanceThreshold = 45; // fps
        this.criticalPerformanceThreshold = 30; // fps
        this.adaptiveQualityEnabled = true;
        
        this.setupMemoryMonitoring();
    }
    
    /**
     * Setup memory monitoring if available
     */
    setupMemoryMonitoring() {
        this.memoryMonitoringAvailable = 'memory' in performance;
        
        if (this.memoryMonitoringAvailable) {
            setInterval(() => {
                this.updateMemoryMetrics();
            }, 1000); // Update every second
        }
    }
    
    /**
     * Update performance metrics
     */
    update(deltaTime) {
        const currentTime = performance.now();
        const frameTime = currentTime - this.lastFrameTime;
        
        // Track frame times
        this.frameTimes.push(frameTime);
        if (this.frameTimes.length > this.maxFrameTimeHistory) {
            this.frameTimes.shift();
        }
        
        // Update FPS counter
        this.frameCount++;
        if (currentTime - this.lastFpsUpdate >= 1000) {
            this.performanceMetrics.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsUpdate = currentTime;
            
            // Update frame time metrics
            this.updateFrameTimeMetrics();
            
            // Check if adaptive quality adjustment is needed
            if (this.adaptiveQualityEnabled) {
                this.adjustQualitySettings();
            }
        }
        
        this.lastFrameTime = currentTime;
    }
    
    /**
     * Update frame time metrics
     */
    updateFrameTimeMetrics() {
        if (this.frameTimes.length === 0) return;
        
        const sum = this.frameTimes.reduce((a, b) => a + b, 0);
        this.performanceMetrics.averageFrameTime = sum / this.frameTimes.length;
        this.performanceMetrics.worstFrameTime = Math.max(...this.frameTimes);
    }
    
    /**
     * Update memory metrics
     */
    updateMemoryMetrics() {
        if (this.memoryMonitoringAvailable) {
            const memInfo = performance.memory;
            this.performanceMetrics.memoryUsage = {
                used: memInfo.usedJSHeapSize,
                total: memInfo.totalJSHeapSize,
                limit: memInfo.jsHeapSizeLimit
            };
        }
    }
    
    /**
     * Update entity counts for monitoring
     */
    updateEntityCounts(entityCount, particleCount, effectCount) {
        this.performanceMetrics.entityCount = entityCount;
        this.performanceMetrics.particleCount = particleCount;
        this.performanceMetrics.effectCount = effectCount;
    }
    
    /**
     * Adjust quality settings based on performance
     */
    adjustQualitySettings() {
        const currentFps = this.performanceMetrics.fps;
        
        if (currentFps < this.criticalPerformanceThreshold) {
            // Critical performance - reduce quality significantly
            this.qualitySettings.particleQuality = Math.max(0.3, this.qualitySettings.particleQuality - 0.2);
            this.qualitySettings.effectQuality = Math.max(0.3, this.qualitySettings.effectQuality - 0.2);
            this.qualitySettings.maxParticles = Math.max(100, this.qualitySettings.maxParticles - 50);
            this.qualitySettings.maxEffects = Math.max(20, this.qualitySettings.maxEffects - 10);
            
            console.log('Performance critical - reducing quality settings');
        } else if (currentFps < this.lowPerformanceThreshold) {
            // Low performance - reduce quality moderately
            this.qualitySettings.particleQuality = Math.max(0.5, this.qualitySettings.particleQuality - 0.1);
            this.qualitySettings.effectQuality = Math.max(0.5, this.qualitySettings.effectQuality - 0.1);
            this.qualitySettings.maxParticles = Math.max(200, this.qualitySettings.maxParticles - 25);
            this.qualitySettings.maxEffects = Math.max(50, this.qualitySettings.maxEffects - 5);
            
            console.log('Performance low - reducing quality settings');
        } else if (currentFps > this.frameRate - 5) {
            // Good performance - gradually increase quality
            this.qualitySettings.particleQuality = Math.min(1.0, this.qualitySettings.particleQuality + 0.05);
            this.qualitySettings.effectQuality = Math.min(1.0, this.qualitySettings.effectQuality + 0.05);
            this.qualitySettings.maxParticles = Math.min(500, this.qualitySettings.maxParticles + 10);
            this.qualitySettings.maxEffects = Math.min(100, this.qualitySettings.maxEffects + 2);
        }
    }
    
    /**
     * Get current performance metrics
     */
    getMetrics() {
        return { ...this.performanceMetrics };
    }
    
    /**
     * Get current quality settings
     */
    getQualitySettings() {
        return { ...this.qualitySettings };
    }
    
    /**
     * Set quality settings manually
     */
    setQualitySettings(settings) {
        this.qualitySettings = { ...this.qualitySettings, ...settings };
    }
    
    /**
     * Enable/disable adaptive quality
     */
    setAdaptiveQuality(enabled) {
        this.adaptiveQualityEnabled = enabled;
    }
    
    /**
     * Check if performance is acceptable
     */
    isPerformanceAcceptable() {
        return this.performanceMetrics.fps >= this.lowPerformanceThreshold;
    }
    
    /**
     * Get performance status
     */
    getPerformanceStatus() {
        const fps = this.performanceMetrics.fps;
        
        if (fps >= this.frameRate - 5) {
            return 'excellent';
        } else if (fps >= this.lowPerformanceThreshold) {
            return 'good';
        } else if (fps >= this.criticalPerformanceThreshold) {
            return 'poor';
        } else {
            return 'critical';
        }
    }
    
    /**
     * Reset performance metrics
     */
    reset() {
        this.frameTimes = [];
        this.frameCount = 0;
        this.lastFrameTime = performance.now();
        this.lastFpsUpdate = performance.now();
        
        this.performanceMetrics = {
            fps: 60,
            averageFrameTime: 16.67,
            worstFrameTime: 16.67,
            memoryUsage: 0,
            entityCount: 0,
            particleCount: 0,
            effectCount: 0
        };
    }
}