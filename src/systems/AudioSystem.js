/**
 * AudioSystem - Modern Web Audio API implementation
 */
export class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.sounds = new Map();
        this.masterVolume = 1.0;
        this.soundEnabled = true;
        this.musicEnabled = true;
        this.activeSounds = new Set();
        this.musicInstance = null;
        
        // Volume categories
        this.volumes = {
            sfx: 0.7,
            music: 0.5,
            ui: 0.6
        };
        
        this.initializeAudioContext();
    }
    
    /**
     * Initialize Web Audio API context
     */
    async initializeAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Handle browser autoplay policy
            if (this.audioContext.state === 'suspended') {
                document.addEventListener('click', () => {
                    this.audioContext.resume();
                }, { once: true });
            }
        } catch (error) {
            console.error('Failed to initialize audio context:', error);
        }
    }
    
    /**
     * Load sound from URL
     */
    async loadSound(name, url) {
        if (!this.audioContext) return false;
        
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            this.sounds.set(name, audioBuffer);
            return true;
        } catch (error) {
            console.error(`Failed to load sound ${name}:`, error);
            return false;
        }
    }
    
    /**
     * Create sound from oscillator (for generated sounds)
     */
    createGeneratedSound(name, type, frequency, duration) {
        if (!this.audioContext) return;
        
        // Store sound configuration for generated sounds
        this.sounds.set(name, {
            type: 'generated',
            oscillatorType: type,
            frequency: frequency,
            duration: duration
        });
    }
    
    /**
     * Play sound with category-based volume
     */
    playSound(name, volume = 1.0, loop = false, category = 'sfx') {
        if (!this.audioContext) return null;
        
        // Check if sound should be played based on category
        if (category === 'music' && !this.musicEnabled) return null;
        if (category !== 'music' && !this.soundEnabled) return null;
        
        const sound = this.sounds.get(name);
        if (!sound) {
            console.warn(`Sound ${name} not found`);
            return null;
        }
        
        try {
            const categoryVolume = this.volumes[category] || 1.0;
            const finalVolume = volume * categoryVolume * this.masterVolume;
            
            let soundInstance;
            if (sound.type === 'generated') {
                soundInstance = this.playGeneratedSound(sound, finalVolume);
            } else {
                soundInstance = this.playBufferedSound(sound, finalVolume, loop);
            }
            
            if (soundInstance) {
                this.activeSounds.add(soundInstance);
                
                // Clean up when sound ends
                const cleanup = () => {
                    this.activeSounds.delete(soundInstance);
                };
                
                if (soundInstance.source) {
                    soundInstance.source.onended = cleanup;
                } else if (soundInstance.oscillator) {
                    soundInstance.oscillator.onended = cleanup;
                }
                
                // Store category for volume updates
                soundInstance.category = category;
            }
            
            return soundInstance;
        } catch (error) {
            console.error(`Failed to play sound ${name}:`, error);
            return null;
        }
    }
    
    /**
     * Play buffered sound
     */
    playBufferedSound(audioBuffer, volume, loop) {
        const source = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();
        
        source.buffer = audioBuffer;
        source.loop = loop;
        
        gainNode.gain.value = volume * this.masterVolume;
        
        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        source.start();
        
        return {
            source,
            gainNode,
            stop: () => source.stop()
        };
    }
    
    /**
     * Play generated sound
     */
    playGeneratedSound(soundConfig, volume) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.type = soundConfig.oscillatorType;
        oscillator.frequency.setValueAtTime(soundConfig.frequency, this.audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(volume * this.masterVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + soundConfig.duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + soundConfig.duration);
        
        return {
            oscillator,
            gainNode,
            stop: () => oscillator.stop()
        };
    }
    
    /**
     * Stop sound
     */
    stopSound(soundInstance) {
        if (soundInstance && soundInstance.stop) {
            soundInstance.stop();
        }
    }
    
    /**
     * Set master volume
     */
    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        this.updateActiveVolumes();
    }
    
    /**
     * Set category volume
     */
    setCategoryVolume(category, volume) {
        this.volumes[category] = Math.max(0, Math.min(1, volume));
        this.updateActiveVolumes();
    }
    
    /**
     * Update volumes of all active sounds
     */
    updateActiveVolumes() {
        this.activeSounds.forEach(soundInstance => {
            if (soundInstance.gainNode && soundInstance.category) {
                const categoryVolume = this.volumes[soundInstance.category] || 1.0;
                const newVolume = categoryVolume * this.masterVolume;
                soundInstance.gainNode.gain.setValueAtTime(newVolume, this.audioContext.currentTime);
            }
        });
    }
    
    /**
     * Enable/disable sound effects
     */
    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
        
        if (!enabled) {
            // Stop all non-music sounds
            this.activeSounds.forEach(soundInstance => {
                if (soundInstance.category !== 'music') {
                    this.stopSound(soundInstance);
                }
            });
        }
    }
    
    /**
     * Enable/disable music
     */
    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
        
        if (!enabled && this.musicInstance) {
            this.stopSound(this.musicInstance);
            this.musicInstance = null;
        }
    }
    
    /**
     * Stop all sounds
     */
    stopAllSounds() {
        this.activeSounds.forEach(soundInstance => {
            this.stopSound(soundInstance);
        });
        this.activeSounds.clear();
    }
    
    /**
     * Stop sounds by category
     */
    stopSoundsByCategory(category) {
        this.activeSounds.forEach(soundInstance => {
            if (soundInstance.category === category) {
                this.stopSound(soundInstance);
            }
        });
    }
    
    /**
     * Preload all game sounds
     */
    async preloadAllSounds() {
        // Create enhanced generated sounds for the game
        this.createGeneratedSound('shoot', 'square', 800, 0.1);
        this.createGeneratedSound('explosion', 'sawtooth', 200, 0.3);
        this.createGeneratedSound('powerup', 'sine', 1200, 0.5);
        this.createGeneratedSound('gameover', 'triangle', 150, 1.0);
        
        // Additional sound effects
        this.createGeneratedSound('enemyHit', 'square', 400, 0.15);
        this.createGeneratedSound('playerHit', 'sawtooth', 100, 0.8);
        this.createGeneratedSound('menuSelect', 'sine', 600, 0.1);
        this.createGeneratedSound('menuConfirm', 'sine', 800, 0.2);
        this.createGeneratedSound('levelUp', 'sine', 1000, 0.7);
        
        console.log('Audio system initialized with generated sounds');
    }
    
    /**
     * Play UI sound
     */
    playUISound(name) {
        return this.playSound(name, 1.0, false, 'ui');
    }
    
    /**
     * Play game sound effect
     */
    playSFX(name, volume = 1.0) {
        return this.playSound(name, volume, false, 'sfx');
    }
    
    /**
     * Play background music
     */
    playMusic(name, volume = 1.0) {
        // Stop current music if playing
        if (this.musicInstance) {
            this.stopSound(this.musicInstance);
        }
        
        this.musicInstance = this.playSound(name, volume, true, 'music');
        return this.musicInstance;
    }
    
    /**
     * Fade out sound
     */
    fadeOut(soundInstance, duration = 1.0) {
        if (!soundInstance || !soundInstance.gainNode) return;
        
        const currentTime = this.audioContext.currentTime;
        soundInstance.gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + duration);
        
        setTimeout(() => {
            this.stopSound(soundInstance);
        }, duration * 1000);
    }
    
    /**
     * Fade in sound
     */
    fadeIn(soundInstance, duration = 1.0, targetVolume = 1.0) {
        if (!soundInstance || !soundInstance.gainNode) return;
        
        const currentTime = this.audioContext.currentTime;
        soundInstance.gainNode.gain.setValueAtTime(0.01, currentTime);
        soundInstance.gainNode.gain.exponentialRampToValueAtTime(targetVolume, currentTime + duration);
    }
    
    /**
     * Get audio context state
     */
    getState() {
        return {
            contextState: this.audioContext?.state || 'unavailable',
            soundEnabled: this.soundEnabled,
            musicEnabled: this.musicEnabled,
            masterVolume: this.masterVolume,
            soundsLoaded: this.sounds.size
        };
    }
}