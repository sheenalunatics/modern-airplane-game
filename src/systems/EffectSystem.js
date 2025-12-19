import { GameObjectPools } from './ObjectPool.js';

/**
 * EffectSystem - Manages visual effects and particles with performance optimizations
 */
export class EffectSystem {
    constructor() {
        this.effects = [];
        this.particles = [];
        this.nextId = 1;
        this.nextParticleId = 1;
        
        // Performance optimizations
        this.objectPools = new GameObjectPools();
        this.maxParticles = 500;
        this.maxEffects = 100;
        this.qualityMultiplier = 1.0;
    }
    
    /**
     * Create new effect using object pool
     */
    createEffect(type, position, properties = {}) {
        // Check effect limit
        if (this.effects.length >= this.maxEffects) {
            return null;
        }
        
        // Try to get effect from pool
        let effect = this.objectPools.getEffect();
        
        if (effect) {
            // Reset pooled effect
            effect.id = this.nextId++;
            effect.type = type;
            effect.position = { ...position };
            effect.properties = { ...properties };
            effect.active = true;
            effect.startTime = performance.now();
            effect.duration = properties.duration || 1000;
        } else {
            // Create new effect if pool is empty
            effect = {
                id: this.nextId++,
                type,
                position: { ...position },
                properties: { ...properties },
                active: true,
                startTime: performance.now(),
                duration: properties.duration || 1000
            };
        }
        
        // Set default properties based on effect type
        this.setDefaultProperties(effect);
        
        this.effects.push(effect);
        return effect;
    }
    
    /**
     * Set default properties for effect types
     */
    setDefaultProperties(effect) {
        switch (effect.type) {
            case 'EXPLOSION':
                effect.properties = {
                    size: 0,
                    maxSize: effect.properties.maxSize || 30,
                    alpha: 1.0,
                    duration: effect.properties.duration || 500,
                    ...effect.properties
                };
                break;
                
            case 'TRAIL':
                effect.properties = {
                    alpha: 1.0,
                    duration: effect.properties.duration || 300,
                    ...effect.properties
                };
                break;
                
            case 'SCORE_TEXT':
                effect.properties = {
                    text: effect.properties.text || '+10',
                    alpha: 1.0,
                    velocity: { x: 0, y: -50 },
                    duration: effect.properties.duration || 1000,
                    ...effect.properties
                };
                break;
                
            case 'SPAWN_FADE':
                effect.properties = {
                    alpha: 0.0,
                    targetAlpha: 1.0,
                    duration: effect.properties.duration || 500,
                    ...effect.properties
                };
                break;
                
            case 'PARTICLE_EXPLOSION':
                effect.properties = {
                    particleCount: effect.properties.particleCount || 15,
                    duration: effect.properties.duration || 800,
                    ...effect.properties
                };
                this.createExplosionParticles(effect);
                break;
                
            case 'ENGINE_TRAIL':
                effect.properties = {
                    particleCount: effect.properties.particleCount || 3,
                    duration: effect.properties.duration || 200,
                    ...effect.properties
                };
                this.createTrailParticles(effect);
                break;
                
            case 'POWERUP_RING':
                effect.properties = {
                    size: 0,
                    maxSize: effect.properties.maxSize || 40,
                    alpha: 1.0,
                    color: effect.properties.color || '#ffffff',
                    duration: effect.properties.duration || 800,
                    ...effect.properties
                };
                break;
        }
    }
    
    /**
     * Update all effects with pooling
     */
    update(deltaTime) {
        const currentTime = performance.now();
        
        // Update effects and return completed ones to pool
        this.effects = this.effects.filter(effect => {
            if (!effect.active) {
                this.objectPools.releaseEffect(effect);
                return false;
            }
            
            const elapsed = currentTime - effect.startTime;
            const progress = Math.min(elapsed / effect.duration, 1.0);
            
            // Update effect based on type
            this.updateEffect(effect, progress, deltaTime);
            
            // Remove completed effects
            if (progress >= 1.0) {
                effect.active = false;
                this.objectPools.releaseEffect(effect);
                return false;
            }
            
            return true;
        });
        
        // Update particles and return completed ones to pool
        this.particles = this.particles.filter(particle => {
            if (!particle.active) {
                this.objectPools.releaseParticle(particle);
                return false;
            }
            
            const elapsed = currentTime - particle.startTime;
            const progress = Math.min(elapsed / particle.duration, 1.0);
            
            this.updateParticle(particle, progress, deltaTime);
            
            if (progress >= 1.0) {
                particle.active = false;
                this.objectPools.releaseParticle(particle);
                return false;
            }
            
            return true;
        });
    }
    
    /**
     * Update individual effect
     */
    updateEffect(effect, progress, deltaTime) {
        switch (effect.type) {
            case 'EXPLOSION':
                this.updateExplosion(effect, progress);
                break;
            case 'TRAIL':
                this.updateTrail(effect, progress);
                break;
            case 'SCORE_TEXT':
                this.updateScoreText(effect, progress, deltaTime);
                break;
            case 'SPAWN_FADE':
                this.updateSpawnFade(effect, progress);
                break;
            case 'PARTICLE_EXPLOSION':
            case 'ENGINE_TRAIL':
                // Particle effects are updated separately
                break;
            case 'POWERUP_RING':
                this.updatePowerUpRing(effect, progress);
                break;
        }
    }
    
    /**
     * Update explosion effect
     */
    updateExplosion(effect, progress) {
        // Grow then shrink
        if (progress < 0.5) {
            effect.properties.size = effect.properties.maxSize * (progress * 2);
        } else {
            effect.properties.size = effect.properties.maxSize * (2 - progress * 2);
        }
        
        // Fade out
        effect.properties.alpha = 1.0 - progress;
    }
    
    /**
     * Update trail effect
     */
    updateTrail(effect, progress) {
        // Simple fade out
        effect.properties.alpha = 1.0 - progress;
    }
    
    /**
     * Update floating score text
     */
    updateScoreText(effect, progress, deltaTime) {
        // Move upward
        effect.position.y += effect.properties.velocity.y * deltaTime;
        
        // Fade out
        effect.properties.alpha = 1.0 - progress;
    }
    
    /**
     * Update spawn fade effect
     */
    updateSpawnFade(effect, progress) {
        // Fade in
        effect.properties.alpha = effect.properties.targetAlpha * progress;
    }
    
    /**
     * Update power-up ring effect
     */
    updatePowerUpRing(effect, progress) {
        // Expand ring
        effect.properties.size = effect.properties.maxSize * progress;
        
        // Fade out
        effect.properties.alpha = 1.0 - progress;
    }
    
    /**
     * Create explosion particles with quality scaling
     */
    createExplosionParticles(effect) {
        const { x, y } = effect.position;
        const baseParticleCount = effect.properties.particleCount;
        const particleCount = Math.floor(baseParticleCount * this.qualityMultiplier);
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.5;
            const speed = 50 + Math.random() * 100;
            const size = 2 + Math.random() * 4;
            const duration = 400 + Math.random() * 400;
            
            const particle = this.createParticle({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                velocity: {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                },
                size: size,
                color: this.getExplosionColor(),
                duration: duration,
                gravity: 20
            });
            
            // Break if we hit particle limit
            if (!particle) break;
        }
    }
    
    /**
     * Create trail particles with quality scaling
     */
    createTrailParticles(effect) {
        const { x, y } = effect.position;
        const baseParticleCount = effect.properties.particleCount;
        const particleCount = Math.floor(baseParticleCount * this.qualityMultiplier);
        
        for (let i = 0; i < particleCount; i++) {
            const particle = this.createParticle({
                x: x + (Math.random() - 0.5) * 8,
                y: y + Math.random() * 5,
                velocity: {
                    x: (Math.random() - 0.5) * 20,
                    y: Math.random() * 30 + 10
                },
                size: 1 + Math.random() * 2,
                color: this.getTrailColor(),
                duration: 150 + Math.random() * 100,
                gravity: 0
            });
            
            // Break if we hit particle limit
            if (!particle) break;
        }
    }
    
    /**
     * Create individual particle using object pool
     */
    createParticle(properties) {
        // Check particle limit
        if (this.particles.length >= this.maxParticles) {
            return null;
        }
        
        // Try to get particle from pool
        let particle = this.objectPools.getParticle();
        
        if (particle) {
            // Reset pooled particle
            particle.id = this.nextParticleId++;
            particle.position.x = properties.x || properties.position?.x || 0;
            particle.position.y = properties.y || properties.position?.y || 0;
            particle.velocity.x = properties.velocity?.x || 0;
            particle.velocity.y = properties.velocity?.y || 0;
            particle.size = properties.size || 2;
            particle.currentSize = particle.size;
            particle.color = properties.color || '#ffffff';
            particle.alpha = 1.0;
            particle.duration = properties.duration || 500;
            particle.gravity = properties.gravity || 0;
            particle.startTime = performance.now();
            particle.active = true;
        } else {
            // Create new particle if pool is empty
            particle = {
                id: this.nextParticleId++,
                position: { x: properties.x || properties.position?.x || 0, y: properties.y || properties.position?.y || 0 },
                velocity: { ...properties.velocity || { x: 0, y: 0 } },
                size: properties.size || 2,
                currentSize: properties.size || 2,
                color: properties.color || '#ffffff',
                alpha: 1.0,
                duration: properties.duration || 500,
                gravity: properties.gravity || 0,
                startTime: performance.now(),
                active: true
            };
        }
        
        this.particles.push(particle);
        return particle;
    }
    
    /**
     * Update individual particle
     */
    updateParticle(particle, progress, deltaTime) {
        // Update position
        particle.position.x += particle.velocity.x * deltaTime;
        particle.position.y += particle.velocity.y * deltaTime;
        
        // Apply gravity
        if (particle.gravity > 0) {
            particle.velocity.y += particle.gravity * deltaTime;
        }
        
        // Update alpha (fade out)
        particle.alpha = 1.0 - progress;
        
        // Update size (shrink over time)
        const sizeProgress = Math.min(progress * 2, 1.0);
        particle.currentSize = particle.size * (1.0 - sizeProgress * 0.5);
    }
    
    /**
     * Get explosion particle color
     */
    getExplosionColor() {
        const colors = ['#ff4400', '#ff6600', '#ff8800', '#ffaa00', '#ffcc00'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    /**
     * Get trail particle color
     */
    getTrailColor() {
        const colors = ['#0088ff', '#00aaff', '#00ccff', '#ffffff'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    /**
     * Get all active effects
     */
    getEffects() {
        return this.effects.filter(effect => effect.active);
    }
    
    /**
     * Get all active particles
     */
    getParticles() {
        return this.particles.filter(particle => particle.active);
    }
    
    /**
     * Remove effect by ID
     */
    removeEffect(id) {
        const index = this.effects.findIndex(effect => effect.id === id);
        if (index > -1) {
            this.effects[index].active = false;
        }
    }
    
    /**
     * Set quality multiplier for performance scaling
     */
    setQualityMultiplier(multiplier) {
        this.qualityMultiplier = Math.max(0.1, Math.min(1.0, multiplier));
    }
    
    /**
     * Set maximum limits for performance
     */
    setLimits(maxParticles, maxEffects) {
        this.maxParticles = maxParticles;
        this.maxEffects = maxEffects;
    }
    
    /**
     * Get performance statistics
     */
    getStats() {
        return {
            activeEffects: this.effects.length,
            activeParticles: this.particles.length,
            maxEffects: this.maxEffects,
            maxParticles: this.maxParticles,
            qualityMultiplier: this.qualityMultiplier,
            poolStats: this.objectPools.getStats()
        };
    }
    
    /**
     * Clear all effects and return to pools
     */
    clear() {
        // Return all active effects to pools
        this.effects.forEach(effect => {
            if (effect.active) {
                this.objectPools.releaseEffect(effect);
            }
        });
        
        // Return all active particles to pools
        this.particles.forEach(particle => {
            if (particle.active) {
                this.objectPools.releaseParticle(particle);
            }
        });
        
        this.effects = [];
        this.particles = [];
        this.nextId = 1;
        this.nextParticleId = 1;
    }
    
    /**
     * Create explosion at position
     */
    createExplosion(x, y, size = 30) {
        // Create both simple explosion and particle explosion
        this.createEffect('EXPLOSION', { x, y }, {
            maxSize: size,
            duration: 500
        });
        
        return this.createEffect('PARTICLE_EXPLOSION', { x, y }, {
            particleCount: Math.floor(size / 2),
            duration: 800
        });
    }
    
    /**
     * Create trail effect
     */
    createTrail(x, y) {
        // Create both simple trail and particle trail
        this.createEffect('TRAIL', { x, y }, {
            duration: 300
        });
        
        return this.createEffect('ENGINE_TRAIL', { x, y }, {
            particleCount: 3,
            duration: 200
        });
    }
    
    /**
     * Create floating score text
     */
    createScoreText(x, y, points) {
        return this.createEffect('SCORE_TEXT', { x, y }, {
            text: `+${points}`,
            duration: 1000,
            velocity: { x: 0, y: -50 }
        });
    }
    
    /**
     * Create spawn fade effect
     */
    createSpawnFade(x, y) {
        return this.createEffect('SPAWN_FADE', { x, y }, {
            duration: 500
        });
    }
    
    /**
     * Create power-up collection effect
     */
    createPowerUpEffect(x, y, powerUpType) {
        // Create a burst of colored particles based on power-up type
        let color;
        switch (powerUpType) {
            case 'RAPID_FIRE':
                color = '#ff4444';
                break;
            case 'MULTI_SHOT':
                color = '#44ff44';
                break;
            case 'SHIELD':
                color = '#4444ff';
                break;
            default:
                color = '#ffffff';
        }
        
        // Create particle burst
        const particleCount = 12;
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 80 + Math.random() * 40;
            const size = 3 + Math.random() * 2;
            const duration = 600 + Math.random() * 200;
            
            this.createParticle({
                x: x + (Math.random() - 0.5) * 5,
                y: y + (Math.random() - 0.5) * 5,
                velocity: {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                },
                size: size,
                color: color,
                duration: duration,
                gravity: -10 // Negative gravity for upward effect
            });
        }
        
        // Create a glowing ring effect
        return this.createEffect('POWERUP_RING', { x, y }, {
            color: color,
            maxSize: 40,
            duration: 800
        });
    }
}