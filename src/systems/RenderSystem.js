/**
 * RenderSystem - Handles all rendering operations with performance optimizations
 */
export class RenderSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        
        // Rendering settings
        this.backgroundColor = '#000000';
        this.enableSmoothing = true;
        
        // Performance optimizations
        this.dirtyRectangles = [];
        this.enableDirtyRectangles = false; // Disabled by default for simplicity
        this.lastFrameEntities = new Map();
        this.renderQuality = 1.0;
        
        // Debug tracking
        this.lastScore = 0;
        
        // Offscreen canvas for complex effects
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCtx = this.offscreenCanvas.getContext('2d');
        this.offscreenCanvas.width = canvas.width;
        this.offscreenCanvas.height = canvas.height;
        
        this.setupCanvas();
    }
    
    /**
     * Setup canvas properties
     */
    setupCanvas() {
        this.ctx.imageSmoothingEnabled = this.enableSmoothing;
        this.offscreenCtx.imageSmoothingEnabled = this.enableSmoothing;
    }
    
    /**
     * Add dirty rectangle for optimized rendering
     */
    addDirtyRectangle(x, y, width, height) {
        if (!this.enableDirtyRectangles) return;
        
        this.dirtyRectangles.push({
            x: Math.max(0, Math.floor(x - 5)), // Add small padding
            y: Math.max(0, Math.floor(y - 5)),
            width: Math.min(this.width, Math.ceil(width + 10)),
            height: Math.min(this.height, Math.ceil(height + 10))
        });
    }
    
    /**
     * Clear dirty rectangles only
     */
    clearDirtyRectangles() {
        if (!this.enableDirtyRectangles || this.dirtyRectangles.length === 0) {
            // Fallback to full clear
            this.clear();
            return;
        }
        
        this.ctx.fillStyle = this.backgroundColor;
        this.dirtyRectangles.forEach(rect => {
            this.ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
        });
        
        this.dirtyRectangles = [];
    }
    
    /**
     * Set render quality for performance scaling
     */
    setRenderQuality(quality) {
        this.renderQuality = Math.max(0.1, Math.min(1.0, quality));
    }
    
    /**
     * Enable/disable dirty rectangle optimization
     */
    setDirtyRectangles(enabled) {
        this.enableDirtyRectangles = enabled;
    }
    
    /**
     * Main render method with performance optimizations
     */
    render(entities, effects, gameState, particles = []) {
        // Track entity positions for dirty rectangles
        if (this.enableDirtyRectangles) {
            this.trackEntityChanges(entities);
            this.clearDirtyRectangles();
        } else {
            this.clear();
        }
        
        // Render based on current state
        switch (gameState.state) {
            case 'MENU':
                this.renderMenu(gameState);
                break;
            case 'PLAYING':
                this.renderGame(entities, effects, gameState);
                this.renderParticles(particles);
                break;
            case 'PAUSED':
                this.renderGame(entities, effects, gameState);
                this.renderParticles(particles);
                this.renderPauseOverlay();
                break;
            case 'GAME_OVER':
                this.renderGameOver(gameState);
                break;
            case 'HIGH_SCORES':
                this.renderHighScores(gameState);
                break;
        }
        
        // Update last frame entity positions
        if (this.enableDirtyRectangles) {
            this.updateLastFrameEntities(entities);
        }
    }
    
    /**
     * Track entity changes for dirty rectangles
     */
    trackEntityChanges(entities) {
        entities.forEach(entity => {
            const lastPos = this.lastFrameEntities.get(entity.id);
            const currentPos = entity.position;
            
            if (!lastPos || 
                lastPos.x !== currentPos.x || 
                lastPos.y !== currentPos.y) {
                
                // Add dirty rectangle for old position
                if (lastPos) {
                    this.addDirtyRectangle(lastPos.x, lastPos.y, lastPos.width, lastPos.height);
                }
                
                // Add dirty rectangle for new position
                this.addDirtyRectangle(currentPos.x, currentPos.y, currentPos.width, currentPos.height);
            }
        });
    }
    
    /**
     * Update last frame entity positions
     */
    updateLastFrameEntities(entities) {
        this.lastFrameEntities.clear();
        entities.forEach(entity => {
            this.lastFrameEntities.set(entity.id, { ...entity.position });
        });
    }
    
    /**
     * Clear the canvas
     */
    clear() {
        this.ctx.fillStyle = this.backgroundColor;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
    
    /**
     * Render game entities and effects
     */
    renderGame(entities, effects, gameState) {
        // Render entities
        entities.forEach(entity => {
            this.drawEntity(entity);
        });
        
        // Render effects
        effects.forEach(effect => {
            this.drawEffect(effect);
        });
        
        // Render UI
        this.drawUI(gameState);
    }
    
    /**
     * Draw a single entity
     */
    drawEntity(entity) {
        this.ctx.save();
        
        switch (entity.type) {
            case 'AIRPLANE':
                this.drawAirplane(entity);
                break;
            case 'BULLET':
                this.drawBullet(entity);
                break;
            case 'ENEMY':
                this.drawEnemy(entity);
                break;
            case 'POWERUP':
                this.drawPowerUp(entity);
                break;
        }
        
        this.ctx.restore();
    }
    
    /**
     * Draw airplane
     */
    drawAirplane(airplane) {
        const { x, y, width, height } = airplane.position;
        
        // Draw shield effect if active
        if (airplane.shield) {
            this.drawShieldEffect(x + width/2, y + height/2, Math.max(width, height) * 0.8);
        }
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        
        // Main body
        this.ctx.fillRect(x + width * 0.375, y, width * 0.25, height * 0.83);
        
        // Left wing
        this.ctx.fillRect(x, y + height * 0.33, width * 0.375, height * 0.27);
        
        // Right wing
        this.ctx.fillRect(x + width * 0.625, y + height * 0.33, width * 0.375, height * 0.27);
        
        // Nose
        this.ctx.fillRect(x + width * 0.425, y - height * 0.17, width * 0.15, height * 0.27);
    }
    
    /**
     * Draw shield effect around airplane
     */
    drawShieldEffect(centerX, centerY, radius) {
        const time = Date.now() * 0.01;
        
        this.ctx.save();
        this.ctx.globalAlpha = Math.sin(time) * 0.3 + 0.5;
        this.ctx.strokeStyle = '#4444ff';
        this.ctx.lineWidth = 2;
        
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Add inner shield ring
        this.ctx.globalAlpha = Math.sin(time + 1) * 0.2 + 0.3;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius * 0.7, 0, Math.PI * 2);
        this.ctx.stroke();
        
        this.ctx.restore();
    }
    
    /**
     * Draw bullet
     */
    drawBullet(bullet) {
        const { x, y, width, height } = bullet.position;
        
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(x, y, width, height);
    }
    
    /**
     * Draw enemy
     */
    drawEnemy(enemy) {
        const { x, y, width, height } = enemy.position;
        
        // Use enemy color if available, otherwise fallback to type-based colors
        let fillColor = enemy.color;
        if (!fillColor) {
            switch (enemy.enemyType) {
                case 'FLY':
                    fillColor = '#00ff00';
                    break;
                case 'FAST_FLY':
                    fillColor = '#ff8800';
                    break;
                case 'UFO':
                    fillColor = '#8800ff';
                    break;
                case 'BOMBER':
                    fillColor = '#ff4444';
                    break;
                default:
                    fillColor = '#00ff00';
            }
        }
        
        this.ctx.fillStyle = fillColor;
        this.ctx.beginPath();
        
        // Draw different shapes based on enemy type
        switch (enemy.enemyType) {
            case 'UFO':
                this.drawUFO(x, y, width, height);
                break;
            case 'BOMBER':
                this.drawBomber(x, y, width, height);
                break;
            default:
                this.drawBasicEnemy(x, y, width, height);
        }
        
        // Draw health bar for enemies with more than 1 health
        if (enemy.health > 1 || (enemy.maxHealth && enemy.maxHealth > 1)) {
            this.drawEnemyHealthBar(enemy);
        }
    }
    
    /**
     * Draw basic enemy shape
     */
    drawBasicEnemy(x, y, width, height) {
        // Body
        this.ctx.fillRect(x + width * 0.33, y + height * 0.25, width * 0.33, height * 0.75);
        
        // Left wing
        this.ctx.fillRect(x, y, width * 0.4, height * 0.4);
        
        // Right wing
        this.ctx.fillRect(x + width * 0.6, y, width * 0.4, height * 0.4);
        
        // Head
        this.ctx.fillRect(x + width * 0.4, y + height * 0.1, width * 0.2, height * 0.3);
    }
    
    /**
     * Draw UFO shape
     */
    drawUFO(x, y, width, height) {
        // Main body (ellipse)
        this.ctx.beginPath();
        this.ctx.ellipse(x + width/2, y + height/2, width/2, height/3, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Top dome
        this.ctx.beginPath();
        this.ctx.ellipse(x + width/2, y + height/3, width/3, height/4, 0, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    /**
     * Draw bomber shape
     */
    drawBomber(x, y, width, height) {
        // Main body (larger and more angular)
        this.ctx.fillRect(x + width * 0.25, y + height * 0.2, width * 0.5, height * 0.8);
        
        // Wings (swept back)
        this.ctx.beginPath();
        this.ctx.moveTo(x, y + height * 0.3);
        this.ctx.lineTo(x + width * 0.3, y + height * 0.1);
        this.ctx.lineTo(x + width * 0.3, y + height * 0.5);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.moveTo(x + width, y + height * 0.3);
        this.ctx.lineTo(x + width * 0.7, y + height * 0.1);
        this.ctx.lineTo(x + width * 0.7, y + height * 0.5);
        this.ctx.fill();
        
        // Nose
        this.ctx.fillRect(x + width * 0.4, y, width * 0.2, height * 0.3);
    }
    
    /**
     * Draw enemy health bar
     */
    drawEnemyHealthBar(enemy) {
        const { x, y, width } = enemy.position;
        const maxHealth = enemy.maxHealth || enemy.health;
        const currentHealth = enemy.health || 1;
        
        if (maxHealth <= 1) return;
        
        const barWidth = width;
        const barHeight = 3;
        const barY = y - 8;
        
        // Background
        this.ctx.fillStyle = '#333333';
        this.ctx.fillRect(x, barY, barWidth, barHeight);
        
        // Health
        const healthPercent = currentHealth / maxHealth;
        const healthColor = healthPercent > 0.6 ? '#00ff00' : 
                           healthPercent > 0.3 ? '#ffff00' : '#ff0000';
        
        this.ctx.fillStyle = healthColor;
        this.ctx.fillRect(x, barY, barWidth * healthPercent, barHeight);
    }
    
    /**
     * Draw power-up
     */
    drawPowerUp(powerUp) {
        const { x, y, width, height } = powerUp.position;
        
        // Use power-up specific color or fallback
        const color = powerUp.color || '#ff00ff';
        this.ctx.fillStyle = color;
        
        // Draw main power-up shape (rounded rectangle or fallback to regular rect)
        this.ctx.beginPath();
        const radius = Math.min(width, height) * 0.2;
        
        if (this.ctx.roundRect) {
            this.ctx.roundRect(x, y, width, height, radius);
        } else {
            // Fallback for browsers without roundRect support
            this.ctx.rect(x, y, width, height);
        }
        this.ctx.fill();
        
        // Add pulsing effect
        const time = Date.now() * 0.005;
        const pulseAlpha = Math.sin(time) * 0.3 + 0.7;
        this.ctx.globalAlpha = pulseAlpha;
        
        // Add inner glow
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        
        if (this.ctx.roundRect) {
            this.ctx.roundRect(x + 2, y + 2, width - 4, height - 4, radius - 1);
        } else {
            this.ctx.rect(x + 2, y + 2, width - 4, height - 4);
        }
        this.ctx.fill();
        
        this.ctx.globalAlpha = 1.0;
        
        // Add visual indicator for power-up type
        this.ctx.fillStyle = '#000000';
        this.ctx.font = 'bold 10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        let symbol = '?';
        switch (powerUp.powerUpType) {
            case 'RAPID_FIRE':
                symbol = 'R';
                break;
            case 'MULTI_SHOT':
                symbol = 'M';
                break;
            case 'SHIELD':
                symbol = 'S';
                break;
        }
        
        this.ctx.fillText(symbol, x + width/2, y + height/2);
    }
    
    /**
     * Draw visual effect
     */
    drawEffect(effect) {
        this.ctx.save();
        
        switch (effect.type) {
            case 'EXPLOSION':
                this.drawExplosion(effect);
                break;
            case 'TRAIL':
                this.drawTrail(effect);
                break;
            case 'SCORE_TEXT':
                this.drawScoreText(effect);
                break;
            case 'POWERUP_RING':
                this.drawPowerUpRing(effect);
                break;
        }
        
        this.ctx.restore();
    }
    
    /**
     * Draw explosion effect
     */
    drawExplosion(effect) {
        const { x, y } = effect.position;
        const { size, alpha } = effect.properties;
        
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = '#ff4400';
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    /**
     * Draw trail effect
     */
    drawTrail(effect) {
        const { x, y } = effect.position;
        const { alpha } = effect.properties;
        
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = '#0088ff';
        this.ctx.fillRect(x - 2, y, 4, 8);
    }
    
    /**
     * Draw floating score text
     */
    drawScoreText(effect) {
        const { x, y } = effect.position;
        const { text, alpha } = effect.properties;
        
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = '#ffff00';
        this.ctx.font = '16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(text, x, y);
    }
    
    /**
     * Draw power-up ring effect
     */
    drawPowerUpRing(effect) {
        const { x, y } = effect.position;
        const { size, alpha, color } = effect.properties;
        
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 3;
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Add inner ring
        this.ctx.globalAlpha = alpha * 0.5;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
        this.ctx.stroke();
        
        this.ctx.restore();
    }
    
    /**
     * Draw game UI
     */
    drawUI(gameState) {
        // Update DOM elements instead of canvas for better performance
        const scoreElement = document.getElementById('score');
        const levelElement = document.getElementById('level');
        const livesElement = document.getElementById('lives');
        
        if (scoreElement) {
            scoreElement.textContent = gameState.score || 0;
        }
        if (levelElement) {
            levelElement.textContent = gameState.level || 1;
        }
        if (livesElement) {
            livesElement.textContent = gameState.lives || 3;
        }
        
        // Debug: Only log when score actually changes
        if (this.lastScore !== gameState.score) {
            console.log('UI Score Updated:', this.lastScore, '->', gameState.score);
            this.lastScore = gameState.score;
        }
    }
    
    /**
     * Render menu screen
     */
    renderMenu(gameState) {
        // Menu is now handled by MenuSystem and DOM elements
        // Just render a subtle background pattern
        this.renderMenuBackground();
    }
    
    /**
     * Render pause overlay
     */
    renderPauseOverlay() {
        // Pause overlay is now handled by MenuSystem and DOM elements
        // Just add a subtle darkening effect
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
    
    /**
     * Render game over screen
     */
    renderGameOver(gameState) {
        // Game over screen is now handled by MenuSystem and DOM elements
        // Just render a subtle background effect
        this.renderGameOverBackground();
    }
    
    /**
     * Render high scores screen
     */
    renderHighScores(gameState) {
        // High scores screen is now handled by MenuSystem and DOM elements
        // Just render a subtle background pattern
        this.renderMenuBackground();
    }
    
    /**
     * Render menu background pattern
     */
    renderMenuBackground() {
        // Create a subtle animated background pattern
        const time = Date.now() * 0.001;
        
        // Draw animated stars
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        for (let i = 0; i < 50; i++) {
            const x = (i * 137.5) % this.width;
            const y = (i * 73.3 + time * 10) % this.height;
            const size = Math.sin(time + i) * 0.5 + 1;
            
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    /**
     * Render game over background effect
     */
    renderGameOverBackground() {
        // Create a subtle red tint effect
        this.ctx.fillStyle = 'rgba(255, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Add some particle effects
        const time = Date.now() * 0.002;
        this.ctx.fillStyle = 'rgba(255, 100, 100, 0.2)';
        
        for (let i = 0; i < 20; i++) {
            const x = (i * 200 + Math.sin(time + i) * 50) % this.width;
            const y = (i * 150 + Math.cos(time + i) * 30) % this.height;
            const size = Math.sin(time * 2 + i) * 2 + 3;
            
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    /**
     * Render particles
     */
    renderParticles(particles) {
        this.ctx.save();
        
        particles.forEach(particle => {
            this.drawParticle(particle);
        });
        
        this.ctx.restore();
    }
    
    /**
     * Draw individual particle
     */
    drawParticle(particle) {
        const { x, y } = particle.position;
        const size = particle.currentSize || particle.size;
        
        this.ctx.save();
        this.ctx.globalAlpha = particle.alpha;
        this.ctx.fillStyle = particle.color;
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
    }
    
    /**
     * Set viewport size
     */
    setViewport(width, height) {
        this.width = width;
        this.height = height;
        this.canvas.width = width;
        this.canvas.height = height;
    }
}