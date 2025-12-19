/**
 * Enemy - Base enemy class and specific enemy types
 */

export class Enemy {
    constructor(type, x, y, config = {}) {
        this.type = type;
        this.position = { x, y };
        this.velocity = { x: 0, y: 0 };
        this.size = { width: config.width || 30, height: config.height || 20 };
        this.health = config.health || 1;
        this.maxHealth = this.health;
        this.points = config.points || 10;
        this.speed = config.speed || 60;
        this.color = config.color || '#00ff00';
        
        // AI properties
        this.aiState = 'MOVING';
        this.aiTimer = 0;
        this.targetX = x;
        this.targetY = y;
        
        // Movement pattern
        this.movementPattern = config.movementPattern || 'STRAIGHT';
        this.patternTimer = 0;
        this.patternData = {};
        
        this.initializeMovementPattern();
    }
    
    /**
     * Initialize movement pattern
     */
    initializeMovementPattern() {
        switch (this.movementPattern) {
            case 'STRAIGHT':
                this.velocity.y = this.speed;
                break;
            case 'ZIGZAG':
                this.velocity.y = this.speed * 0.8;
                this.patternData.amplitude = 100;
                this.patternData.frequency = 0.02;
                break;
            case 'CIRCULAR':
                this.velocity.y = this.speed * 0.6;
                this.patternData.radius = 50;
                this.patternData.centerX = this.position.x;
                this.patternData.angle = 0;
                break;
            case 'DIVE':
                this.velocity.y = this.speed * 0.5;
                this.patternData.diveChance = 0.01;
                this.patternData.isDiving = false;
                break;
        }
    }
    
    /**
     * Update enemy
     */
    update(deltaTime) {
        this.aiTimer += deltaTime;
        this.patternTimer += deltaTime;
        
        this.updateMovementPattern(deltaTime);
        this.updateAI(deltaTime);
        this.updatePosition(deltaTime);
    }
    
    /**
     * Update movement pattern
     */
    updateMovementPattern(deltaTime) {
        switch (this.movementPattern) {
            case 'ZIGZAG':
                this.updateZigzagPattern(deltaTime);
                break;
            case 'CIRCULAR':
                this.updateCircularPattern(deltaTime);
                break;
            case 'DIVE':
                this.updateDivePattern(deltaTime);
                break;
        }
    }
    
    /**
     * Update zigzag movement pattern
     */
    updateZigzagPattern(deltaTime) {
        const { amplitude, frequency } = this.patternData;
        this.velocity.x = Math.sin(this.patternTimer * frequency * Math.PI * 2) * amplitude;
    }
    
    /**
     * Update circular movement pattern
     */
    updateCircularPattern(deltaTime) {
        const { radius, centerX } = this.patternData;
        this.patternData.angle += deltaTime * 2;
        
        this.targetX = centerX + Math.cos(this.patternData.angle) * radius;
        this.velocity.x = (this.targetX - this.position.x) * 2;
    }
    
    /**
     * Update dive pattern
     */
    updateDivePattern(deltaTime) {
        const { diveChance } = this.patternData;
        
        if (!this.patternData.isDiving && Math.random() < diveChance) {
            this.patternData.isDiving = true;
            this.velocity.y = this.speed * 2;
            this.velocity.x = (Math.random() - 0.5) * this.speed;
        }
        
        if (this.patternData.isDiving && this.position.y > 400) {
            this.patternData.isDiving = false;
            this.velocity.y = this.speed * 0.5;
            this.velocity.x = 0;
        }
    }
    
    /**
     * Update AI behavior
     */
    updateAI(deltaTime) {
        // Override in subclasses for specific AI behaviors
    }
    
    /**
     * Update position
     */
    updatePosition(deltaTime) {
        this.position.x += this.velocity.x * deltaTime;
        this.position.y += this.velocity.y * deltaTime;
        
        // Keep within horizontal bounds
        this.position.x = Math.max(0, Math.min(800 - this.size.width, this.position.x));
    }
    
    /**
     * Take damage
     */
    takeDamage(damage = 1) {
        this.health -= damage;
        return this.health <= 0;
    }
    
    /**
     * Get render data
     */
    getRenderData() {
        return {
            position: this.position,
            size: this.size,
            color: this.color,
            health: this.health,
            maxHealth: this.maxHealth
        };
    }
}

/**
 * Fly - Basic enemy type
 */
export class Fly extends Enemy {
    constructor(x, y) {
        super('FLY', x, y, {
            width: 30,
            height: 20,
            health: 1,
            points: 10,
            speed: 60,
            color: '#00ff00',
            movementPattern: 'STRAIGHT'
        });
    }
}

/**
 * FastFly - Faster enemy with zigzag movement
 */
export class FastFly extends Enemy {
    constructor(x, y) {
        super('FAST_FLY', x, y, {
            width: 25,
            height: 18,
            health: 1,
            points: 20,
            speed: 120,
            color: '#ff8800',
            movementPattern: 'ZIGZAG'
        });
    }
}

/**
 * UFO - Tough enemy with circular movement
 */
export class UFO extends Enemy {
    constructor(x, y) {
        super('UFO', x, y, {
            width: 40,
            height: 25,
            health: 3,
            points: 50,
            speed: 40,
            color: '#8800ff',
            movementPattern: 'CIRCULAR'
        });
    }
    
    /**
     * UFO-specific AI behavior
     */
    updateAI(deltaTime) {
        // UFOs occasionally change direction
        if (this.aiTimer > 2 && Math.random() < 0.1) {
            this.patternData.centerX = Math.random() * 600 + 100;
            this.aiTimer = 0;
        }
    }
}

/**
 * Bomber - Diving enemy that attacks aggressively
 */
export class Bomber extends Enemy {
    constructor(x, y) {
        super('BOMBER', x, y, {
            width: 35,
            height: 22,
            health: 2,
            points: 30,
            speed: 80,
            color: '#ff4444',
            movementPattern: 'DIVE'
        });
    }
    
    /**
     * Bomber-specific AI behavior
     */
    updateAI(deltaTime) {
        // Bombers are more aggressive with diving
        if (!this.patternData.isDiving && this.position.y > 100 && Math.random() < 0.02) {
            this.patternData.isDiving = true;
            this.velocity.y = this.speed * 2.5;
            this.velocity.x = (Math.random() - 0.5) * this.speed * 1.5;
        }
    }
}

/**
 * EnemyFactory - Creates enemies of different types
 */
export class EnemyFactory {
    static createEnemy(type, x, y) {
        switch (type) {
            case 'FLY':
                return new Fly(x, y);
            case 'FAST_FLY':
                return new FastFly(x, y);
            case 'UFO':
                return new UFO(x, y);
            case 'BOMBER':
                return new Bomber(x, y);
            default:
                return new Fly(x, y);
        }
    }
    
    /**
     * Get enemy types with weights based on difficulty
     */
    static getEnemyTypes(level = 1, difficulty = 'NORMAL') {
        const baseTypes = [
            { type: 'FLY', weight: 0.5 },
            { type: 'FAST_FLY', weight: 0.3 },
            { type: 'UFO', weight: 0.2 }
        ];
        
        // Add more enemy types as level increases
        if (level >= 3) {
            baseTypes.push({ type: 'BOMBER', weight: 0.15 });
        }
        
        // Adjust weights based on difficulty
        switch (difficulty) {
            case 'EASY':
                baseTypes.forEach(enemy => {
                    if (enemy.type === 'FLY') enemy.weight = 0.7;
                    else enemy.weight *= 0.7;
                });
                break;
            case 'HARD':
                baseTypes.forEach(enemy => {
                    if (enemy.type !== 'FLY') enemy.weight *= 1.5;
                    else enemy.weight *= 0.6;
                });
                break;
        }
        
        return baseTypes;
    }
    
    /**
     * Select random enemy type based on weights
     */
    static selectRandomEnemyType(level = 1, difficulty = 'NORMAL') {
        const enemyTypes = this.getEnemyTypes(level, difficulty);
        const totalWeight = enemyTypes.reduce((sum, enemy) => sum + enemy.weight, 0);
        
        let random = Math.random() * totalWeight;
        
        for (const enemy of enemyTypes) {
            random -= enemy.weight;
            if (random <= 0) {
                return enemy.type;
            }
        }
        
        return 'FLY'; // Fallback
    }
}