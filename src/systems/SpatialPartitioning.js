/**
 * SpatialPartitioning - Efficient collision detection using spatial grid
 */
export class SpatialGrid {
    constructor(width, height, cellSize = 64) {
        this.width = width;
        this.height = height;
        this.cellSize = cellSize;
        this.cols = Math.ceil(width / cellSize);
        this.rows = Math.ceil(height / cellSize);
        
        this.grid = [];
        this.entityCells = new Map(); // Track which cells each entity is in
        
        this.clear();
    }
    
    /**
     * Clear the grid
     */
    clear() {
        this.grid = [];
        for (let i = 0; i < this.rows * this.cols; i++) {
            this.grid[i] = [];
        }
        this.entityCells.clear();
    }
    
    /**
     * Get grid cell index from coordinates
     */
    getCellIndex(x, y) {
        const col = Math.floor(x / this.cellSize);
        const row = Math.floor(y / this.cellSize);
        
        if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
            return -1; // Out of bounds
        }
        
        return row * this.cols + col;
    }
    
    /**
     * Get all cell indices that an entity occupies
     */
    getEntityCells(entity) {
        const pos = entity.position;
        const cells = [];
        
        const startCol = Math.max(0, Math.floor(pos.x / this.cellSize));
        const endCol = Math.min(this.cols - 1, Math.floor((pos.x + pos.width) / this.cellSize));
        const startRow = Math.max(0, Math.floor(pos.y / this.cellSize));
        const endRow = Math.min(this.rows - 1, Math.floor((pos.y + pos.height) / this.cellSize));
        
        for (let row = startRow; row <= endRow; row++) {
            for (let col = startCol; col <= endCol; col++) {
                cells.push(row * this.cols + col);
            }
        }
        
        return cells;
    }
    
    /**
     * Insert entity into grid
     */
    insert(entity) {
        const cells = this.getEntityCells(entity);
        this.entityCells.set(entity.id, cells);
        
        cells.forEach(cellIndex => {
            if (cellIndex >= 0 && cellIndex < this.grid.length) {
                this.grid[cellIndex].push(entity);
            }
        });
    }
    
    /**
     * Remove entity from grid
     */
    remove(entity) {
        const cells = this.entityCells.get(entity.id);
        if (!cells) return;
        
        cells.forEach(cellIndex => {
            if (cellIndex >= 0 && cellIndex < this.grid.length) {
                const cell = this.grid[cellIndex];
                const index = cell.indexOf(entity);
                if (index > -1) {
                    cell.splice(index, 1);
                }
            }
        });
        
        this.entityCells.delete(entity.id);
    }
    
    /**
     * Update entity position in grid
     */
    update(entity) {
        this.remove(entity);
        this.insert(entity);
    }
    
    /**
     * Get nearby entities for collision checking
     */
    getNearbyEntities(entity) {
        const cells = this.getEntityCells(entity);
        const nearby = new Set();
        
        cells.forEach(cellIndex => {
            if (cellIndex >= 0 && cellIndex < this.grid.length) {
                this.grid[cellIndex].forEach(other => {
                    if (other.id !== entity.id) {
                        nearby.add(other);
                    }
                });
            }
        });
        
        return Array.from(nearby);
    }
    
    /**
     * Get entities in a specific region
     */
    getEntitiesInRegion(x, y, width, height) {
        const entities = new Set();
        
        const startCol = Math.max(0, Math.floor(x / this.cellSize));
        const endCol = Math.min(this.cols - 1, Math.floor((x + width) / this.cellSize));
        const startRow = Math.max(0, Math.floor(y / this.cellSize));
        const endRow = Math.min(this.rows - 1, Math.floor((y + height) / this.cellSize));
        
        for (let row = startRow; row <= endRow; row++) {
            for (let col = startCol; col <= endCol; col++) {
                const cellIndex = row * this.cols + col;
                this.grid[cellIndex].forEach(entity => entities.add(entity));
            }
        }
        
        return Array.from(entities);
    }
    
    /**
     * Get grid statistics
     */
    getStats() {
        let totalEntities = 0;
        let occupiedCells = 0;
        let maxEntitiesPerCell = 0;
        
        this.grid.forEach(cell => {
            if (cell.length > 0) {
                occupiedCells++;
                totalEntities += cell.length;
                maxEntitiesPerCell = Math.max(maxEntitiesPerCell, cell.length);
            }
        });
        
        return {
            totalCells: this.grid.length,
            occupiedCells,
            totalEntities,
            maxEntitiesPerCell,
            averageEntitiesPerOccupiedCell: occupiedCells > 0 ? totalEntities / occupiedCells : 0
        };
    }
}

/**
 * CollisionManager - Manages collision detection using spatial partitioning
 */
export class CollisionManager {
    constructor(width, height, cellSize = 64) {
        this.spatialGrid = new SpatialGrid(width, height, cellSize);
        this.collisionPairs = new Set();
        this.collisionCallbacks = new Map();
    }
    
    /**
     * Register collision callback for entity types
     */
    registerCollision(type1, type2, callback) {
        const key = this.getCollisionKey(type1, type2);
        this.collisionCallbacks.set(key, callback);
    }
    
    /**
     * Get collision key for two entity types
     */
    getCollisionKey(type1, type2) {
        // Ensure consistent ordering
        return type1 <= type2 ? `${type1}-${type2}` : `${type2}-${type1}`;
    }
    
    /**
     * Update spatial grid with entities
     */
    updateGrid(entities) {
        this.spatialGrid.clear();
        
        entities.forEach(entity => {
            if (entity.active) {
                this.spatialGrid.insert(entity);
            }
        });
    }
    
    /**
     * Check collisions efficiently using spatial partitioning
     */
    checkCollisions(entities) {
        this.collisionPairs.clear();
        const collisions = [];
        
        entities.forEach(entity => {
            if (!entity.active) return;
            
            const nearby = this.spatialGrid.getNearbyEntities(entity);
            
            nearby.forEach(other => {
                if (!other.active) return;
                
                // Create unique pair identifier
                const pairId = entity.id < other.id ? 
                    `${entity.id}-${other.id}` : 
                    `${other.id}-${entity.id}`;
                
                // Skip if we've already checked this pair
                if (this.collisionPairs.has(pairId)) return;
                this.collisionPairs.add(pairId);
                
                // Check if collision callback exists for these types
                const collisionKey = this.getCollisionKey(entity.type, other.type);
                const callback = this.collisionCallbacks.get(collisionKey);
                
                if (callback && this.isColliding(entity, other)) {
                    collisions.push({
                        entity1: entity,
                        entity2: other,
                        callback: callback
                    });
                }
            });
        });
        
        return collisions;
    }
    
    /**
     * Check if two entities are colliding (AABB collision)
     */
    isColliding(entity1, entity2) {
        const pos1 = entity1.position;
        const pos2 = entity2.position;
        
        return pos1.x < pos2.x + pos2.width &&
               pos1.x + pos1.width > pos2.x &&
               pos1.y < pos2.y + pos2.height &&
               pos1.y + pos1.height > pos2.y;
    }
    
    /**
     * Process all collisions
     */
    processCollisions(entities) {
        this.updateGrid(entities);
        const collisions = this.checkCollisions(entities);
        
        collisions.forEach(collision => {
            collision.callback(collision.entity1, collision.entity2);
        });
        
        return collisions.length;
    }
    
    /**
     * Get entities near a point
     */
    getEntitiesNearPoint(x, y, radius = 32) {
        return this.spatialGrid.getEntitiesInRegion(
            x - radius, 
            y - radius, 
            radius * 2, 
            radius * 2
        );
    }
    
    /**
     * Get collision statistics
     */
    getStats() {
        return {
            ...this.spatialGrid.getStats(),
            registeredCollisionTypes: this.collisionCallbacks.size,
            lastFrameCollisionPairs: this.collisionPairs.size
        };
    }
    
    /**
     * Clear all collision data
     */
    clear() {
        this.spatialGrid.clear();
        this.collisionPairs.clear();
    }
}