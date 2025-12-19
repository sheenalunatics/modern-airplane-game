/**
 * ResourceManager - Handles preloading and caching of game resources
 */
export class ResourceManager {
    constructor() {
        this.resources = new Map();
        this.loadingPromises = new Map();
        this.loadedCount = 0;
        this.totalCount = 0;
        this.loadingCallbacks = [];
        
        // Resource types
        this.resourceTypes = {
            IMAGE: 'image',
            AUDIO: 'audio',
            JSON: 'json',
            TEXT: 'text'
        };
        
        // Cache settings
        this.cacheEnabled = true;
        this.maxCacheSize = 50 * 1024 * 1024; // 50MB
        this.currentCacheSize = 0;
    }
    
    /**
     * Add loading progress callback
     */
    onProgress(callback) {
        this.loadingCallbacks.push(callback);
    }
    
    /**
     * Update loading progress
     */
    updateProgress() {
        const progress = this.totalCount > 0 ? this.loadedCount / this.totalCount : 0;
        this.loadingCallbacks.forEach(callback => {
            callback(progress, this.loadedCount, this.totalCount);
        });
    }
    
    /**
     * Preload image resource
     */
    preloadImage(name, url) {
        if (this.resources.has(name)) {
            return Promise.resolve(this.resources.get(name));
        }
        
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name);
        }
        
        this.totalCount++;
        
        const promise = new Promise((resolve, reject) => {
            const img = new Image();
            
            img.onload = () => {
                this.resources.set(name, {
                    type: this.resourceTypes.IMAGE,
                    data: img,
                    size: this.estimateImageSize(img),
                    url: url,
                    loadTime: performance.now()
                });
                
                this.loadedCount++;
                this.updateProgress();
                this.loadingPromises.delete(name);
                resolve(img);
            };
            
            img.onerror = () => {
                console.error(`Failed to load image: ${url}`);
                this.loadingPromises.delete(name);
                reject(new Error(`Failed to load image: ${url}`));
            };
            
            img.src = url;
        });
        
        this.loadingPromises.set(name, promise);
        return promise;
    }
    
    /**
     * Preload audio resource
     */
    preloadAudio(name, url) {
        if (this.resources.has(name)) {
            return Promise.resolve(this.resources.get(name));
        }
        
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name);
        }
        
        this.totalCount++;
        
        const promise = new Promise((resolve, reject) => {
            const audio = new Audio();
            
            const onCanPlayThrough = () => {
                audio.removeEventListener('canplaythrough', onCanPlayThrough);
                audio.removeEventListener('error', onError);
                
                this.resources.set(name, {
                    type: this.resourceTypes.AUDIO,
                    data: audio,
                    size: this.estimateAudioSize(audio),
                    url: url,
                    loadTime: performance.now()
                });
                
                this.loadedCount++;
                this.updateProgress();
                this.loadingPromises.delete(name);
                resolve(audio);
            };
            
            const onError = () => {
                audio.removeEventListener('canplaythrough', onCanPlayThrough);
                audio.removeEventListener('error', onError);
                
                console.error(`Failed to load audio: ${url}`);
                this.loadingPromises.delete(name);
                reject(new Error(`Failed to load audio: ${url}`));
            };
            
            audio.addEventListener('canplaythrough', onCanPlayThrough);
            audio.addEventListener('error', onError);
            
            audio.preload = 'auto';
            audio.src = url;
        });
        
        this.loadingPromises.set(name, promise);
        return promise;
    }
    
    /**
     * Preload JSON resource
     */
    preloadJSON(name, url) {
        if (this.resources.has(name)) {
            return Promise.resolve(this.resources.get(name));
        }
        
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name);
        }
        
        this.totalCount++;
        
        const promise = fetch(url)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                this.resources.set(name, {
                    type: this.resourceTypes.JSON,
                    data: data,
                    size: JSON.stringify(data).length * 2, // Rough estimate
                    url: url,
                    loadTime: performance.now()
                });
                
                this.loadedCount++;
                this.updateProgress();
                this.loadingPromises.delete(name);
                return data;
            })
            .catch(error => {
                console.error(`Failed to load JSON: ${url}`, error);
                this.loadingPromises.delete(name);
                throw error;
            });
        
        this.loadingPromises.set(name, promise);
        return promise;
    }
    
    /**
     * Preload text resource
     */
    preloadText(name, url) {
        if (this.resources.has(name)) {
            return Promise.resolve(this.resources.get(name));
        }
        
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name);
        }
        
        this.totalCount++;
        
        const promise = fetch(url)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.text();
            })
            .then(text => {
                this.resources.set(name, {
                    type: this.resourceTypes.TEXT,
                    data: text,
                    size: text.length * 2, // Rough estimate for UTF-16
                    url: url,
                    loadTime: performance.now()
                });
                
                this.loadedCount++;
                this.updateProgress();
                this.loadingPromises.delete(name);
                return text;
            })
            .catch(error => {
                console.error(`Failed to load text: ${url}`, error);
                this.loadingPromises.delete(name);
                throw error;
            });
        
        this.loadingPromises.set(name, promise);
        return promise;
    }
    
    /**
     * Preload multiple resources
     */
    preloadAll(resourceList) {
        const promises = resourceList.map(resource => {
            switch (resource.type) {
                case this.resourceTypes.IMAGE:
                    return this.preloadImage(resource.name, resource.url);
                case this.resourceTypes.AUDIO:
                    return this.preloadAudio(resource.name, resource.url);
                case this.resourceTypes.JSON:
                    return this.preloadJSON(resource.name, resource.url);
                case this.resourceTypes.TEXT:
                    return this.preloadText(resource.name, resource.url);
                default:
                    console.warn(`Unknown resource type: ${resource.type}`);
                    return Promise.resolve();
            }
        });
        
        return Promise.all(promises);
    }
    
    /**
     * Get resource by name
     */
    get(name) {
        const resource = this.resources.get(name);
        return resource ? resource.data : null;
    }
    
    /**
     * Check if resource exists
     */
    has(name) {
        return this.resources.has(name);
    }
    
    /**
     * Remove resource from cache
     */
    remove(name) {
        const resource = this.resources.get(name);
        if (resource) {
            this.currentCacheSize -= resource.size;
            this.resources.delete(name);
        }
    }
    
    /**
     * Clear all resources
     */
    clear() {
        this.resources.clear();
        this.loadingPromises.clear();
        this.currentCacheSize = 0;
        this.loadedCount = 0;
        this.totalCount = 0;
    }
    
    /**
     * Estimate image size in bytes
     */
    estimateImageSize(img) {
        // Rough estimate: width * height * 4 bytes per pixel (RGBA)
        return img.width * img.height * 4;
    }
    
    /**
     * Estimate audio size in bytes
     */
    estimateAudioSize(audio) {
        // Very rough estimate based on duration
        // Assume 128kbps compression
        return audio.duration ? audio.duration * 16000 : 100000;
    }
    
    /**
     * Get cache statistics
     */
    getCacheStats() {
        let totalSize = 0;
        const typeStats = {};
        
        this.resources.forEach((resource, name) => {
            totalSize += resource.size;
            
            if (!typeStats[resource.type]) {
                typeStats[resource.type] = { count: 0, size: 0 };
            }
            
            typeStats[resource.type].count++;
            typeStats[resource.type].size += resource.size;
        });
        
        return {
            totalResources: this.resources.size,
            totalSize: totalSize,
            maxSize: this.maxCacheSize,
            utilizationPercent: (totalSize / this.maxCacheSize) * 100,
            typeStats: typeStats,
            loadingProgress: {
                loaded: this.loadedCount,
                total: this.totalCount,
                percent: this.totalCount > 0 ? (this.loadedCount / this.totalCount) * 100 : 0
            }
        };
    }
    
    /**
     * Cleanup old or unused resources
     */
    cleanup() {
        if (this.currentCacheSize <= this.maxCacheSize) {
            return;
        }
        
        // Sort resources by last access time (if we were tracking it)
        // For now, just remove oldest loaded resources
        const resourceArray = Array.from(this.resources.entries());
        resourceArray.sort((a, b) => a[1].loadTime - b[1].loadTime);
        
        // Remove oldest resources until we're under the limit
        while (this.currentCacheSize > this.maxCacheSize * 0.8 && resourceArray.length > 0) {
            const [name, resource] = resourceArray.shift();
            this.remove(name);
        }
    }
    
    /**
     * Create a clone of an image for independent manipulation
     */
    cloneImage(name) {
        const resource = this.resources.get(name);
        if (!resource || resource.type !== this.resourceTypes.IMAGE) {
            return null;
        }
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = resource.data;
        
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        const clonedImg = new Image();
        clonedImg.src = canvas.toDataURL();
        
        return clonedImg;
    }
    
    /**
     * Preload common game resources
     */
    preloadGameResources() {
        // This would typically load actual image/audio files
        // For this demo, we'll create placeholder resources
        const gameResources = [
            // Images would go here if we had actual files
            // { name: 'airplane', type: this.resourceTypes.IMAGE, url: 'assets/airplane.png' },
            // { name: 'enemy_fly', type: this.resourceTypes.IMAGE, url: 'assets/fly.png' },
            
            // Audio would go here if we had actual files
            // { name: 'shoot', type: this.resourceTypes.AUDIO, url: 'assets/shoot.wav' },
            // { name: 'explosion', type: this.resourceTypes.AUDIO, url: 'assets/explosion.wav' },
        ];
        
        return this.preloadAll(gameResources);
    }
}