/**
 * Tests for PerformanceManager
 */
import { PerformanceManager } from '../../src/systems/PerformanceManager.js';

describe('PerformanceManager', () => {
    let performanceManager;
    
    beforeEach(() => {
        performanceManager = new PerformanceManager();
    });
    
    describe('Initialization', () => {
        test('should initialize with default values', () => {
            const metrics = performanceManager.getMetrics();
            
            expect(metrics.fps).toBe(60);
            expect(metrics.averageFrameTime).toBe(16.67);
            expect(performanceManager.isPerformanceAcceptable()).toBe(true);
        });
        
        test('should initialize quality settings', () => {
            const quality = performanceManager.getQualitySettings();
            
            expect(quality.particleQuality).toBe(1.0);
            expect(quality.effectQuality).toBe(1.0);
            expect(quality.renderQuality).toBe(1.0);
            expect(quality.maxParticles).toBe(500);
            expect(quality.maxEffects).toBe(100);
        });
    });
    
    describe('Performance Monitoring', () => {
        test('should update frame time metrics', () => {
            // Simulate some frame updates
            for (let i = 0; i < 10; i++) {
                performanceManager.update(0.016); // 60fps
            }
            
            const metrics = performanceManager.getMetrics();
            expect(metrics.fps).toBeGreaterThan(0);
        });
        
        test('should track entity counts', () => {
            performanceManager.updateEntityCounts(50, 200, 30);
            
            const metrics = performanceManager.getMetrics();
            expect(metrics.entityCount).toBe(50);
            expect(metrics.particleCount).toBe(200);
            expect(metrics.effectCount).toBe(30);
        });
    });
    
    describe('Adaptive Quality', () => {
        test('should reduce quality on poor performance', () => {
            // Disable adaptive quality temporarily to set up test
            performanceManager.setAdaptiveQuality(false);
            
            // Manually set poor performance metrics
            performanceManager.performanceMetrics.fps = 25; // Below threshold
            
            // Re-enable and trigger adjustment
            performanceManager.setAdaptiveQuality(true);
            performanceManager.adjustQualitySettings();
            
            const quality = performanceManager.getQualitySettings();
            expect(quality.particleQuality).toBeLessThan(1.0);
            expect(quality.maxParticles).toBeLessThan(500);
        });
        
        test('should increase quality on good performance', () => {
            // Start with reduced quality
            performanceManager.qualitySettings.particleQuality = 0.5;
            performanceManager.qualitySettings.maxParticles = 200;
            
            // Set good performance
            performanceManager.performanceMetrics.fps = 60;
            performanceManager.adjustQualitySettings();
            
            const quality = performanceManager.getQualitySettings();
            expect(quality.particleQuality).toBeGreaterThan(0.5);
            expect(quality.maxParticles).toBeGreaterThan(200);
        });
    });
    
    describe('Performance Status', () => {
        test('should return correct performance status', () => {
            performanceManager.performanceMetrics.fps = 60;
            expect(performanceManager.getPerformanceStatus()).toBe('excellent');
            
            performanceManager.performanceMetrics.fps = 50;
            expect(performanceManager.getPerformanceStatus()).toBe('good');
            
            performanceManager.performanceMetrics.fps = 35;
            expect(performanceManager.getPerformanceStatus()).toBe('poor');
            
            performanceManager.performanceMetrics.fps = 20;
            expect(performanceManager.getPerformanceStatus()).toBe('critical');
        });
    });
    
    describe('Quality Settings Management', () => {
        test('should allow manual quality settings', () => {
            const newSettings = {
                particleQuality: 0.7,
                maxParticles: 300
            };
            
            performanceManager.setQualitySettings(newSettings);
            const quality = performanceManager.getQualitySettings();
            
            expect(quality.particleQuality).toBe(0.7);
            expect(quality.maxParticles).toBe(300);
        });
        
        test('should enable/disable adaptive quality', () => {
            performanceManager.setAdaptiveQuality(false);
            expect(performanceManager.adaptiveQualityEnabled).toBe(false);
            
            performanceManager.setAdaptiveQuality(true);
            expect(performanceManager.adaptiveQualityEnabled).toBe(true);
        });
    });
    
    describe('Reset Functionality', () => {
        test('should reset all metrics', () => {
            // Modify some metrics
            performanceManager.updateEntityCounts(100, 300, 50);
            performanceManager.performanceMetrics.fps = 30;
            
            // Reset
            performanceManager.reset();
            
            const metrics = performanceManager.getMetrics();
            expect(metrics.fps).toBe(60);
            expect(metrics.entityCount).toBe(0);
            expect(metrics.particleCount).toBe(0);
            expect(metrics.effectCount).toBe(0);
        });
    });
});