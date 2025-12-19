/**
 * InputManager - Unified input handling for keyboard, mouse, and touch
 */
export class InputManager {
    constructor(eventSystem) {
        this.eventSystem = eventSystem;
        
        // Input state
        this.keys = new Map();
        this.mousePosition = { x: 0, y: 0 };
        this.touchPosition = { x: 0, y: 0 };
        this.previousTouchPosition = { x: 0, y: 0 };
        this.isTouchDevice = false;
        this.deviceType = 'desktop'; // 'desktop', 'mobile', 'tablet'
        
        // Input buffering for smooth movement
        this.inputBuffer = [];
        this.bufferSize = 5;
        this.smoothingFactor = 0.8;
        
        // Touch controls state
        this.touchStartTime = 0;
        this.touchStartPosition = { x: 0, y: 0 };
        this.isTouch = false;
        this.touchSensitivity = 2.0;
        
        // Movement smoothing
        this.smoothedMovement = { x: 0, y: 0 };
        this.movementHistory = [];
        this.maxHistorySize = 3;
        
        this.setupKeyboard();
        this.setupMouse();
        this.setupTouch();
        this.detectDevice();
        this.adaptControlsToDevice();
    }
    
    /**
     * Setup keyboard event listeners
     */
    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            this.keys.set(e.code, true);
            this.handleKeyDown(e);
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys.set(e.code, false);
            this.handleKeyUp(e);
        });
    }
    
    /**
     * Setup mouse event listeners
     */
    setupMouse() {
        document.addEventListener('mousemove', (e) => {
            this.mousePosition.x = e.clientX;
            this.mousePosition.y = e.clientY;
        });
        
        document.addEventListener('mousedown', (e) => {
            this.handleMouseDown(e);
        });
        
        document.addEventListener('mouseup', (e) => {
            this.handleMouseUp(e);
        });
    }
    
    /**
     * Setup touch event listeners
     */
    setupTouch() {
        document.addEventListener('touchstart', (e) => {
            this.isTouchDevice = true;
            this.handleTouchStart(e);
        }, { passive: false });
        
        document.addEventListener('touchmove', (e) => {
            this.handleTouchMove(e);
        }, { passive: false });
        
        document.addEventListener('touchend', (e) => {
            this.handleTouchEnd(e);
        }, { passive: false });
    }
    
    /**
     * Detect device type and capabilities
     */
    detectDevice() {
        // Basic touch detection
        this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        
        // More detailed device detection
        const userAgent = navigator.userAgent.toLowerCase();
        const screenWidth = window.screen.width;
        const screenHeight = window.screen.height;
        const pixelRatio = window.devicePixelRatio || 1;
        
        // Detect mobile devices
        const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
        
        // Detect tablet vs phone
        const isTablet = this.isTouchDevice && (
            (screenWidth >= 768 && screenHeight >= 1024) || 
            (screenWidth >= 1024 && screenHeight >= 768)
        );
        
        if (isMobile && !isTablet) {
            this.deviceType = 'mobile';
        } else if (isTablet) {
            this.deviceType = 'tablet';
        } else {
            this.deviceType = 'desktop';
        }
        
        // Adjust touch sensitivity based on device
        if (this.deviceType === 'mobile') {
            this.touchSensitivity = 1.5;
        } else if (this.deviceType === 'tablet') {
            this.touchSensitivity = 2.0;
        }
        
        console.log(`Device detected: ${this.deviceType}, Touch: ${this.isTouchDevice}`);
    }
    
    /**
     * Adapt controls to detected device
     */
    adaptControlsToDevice() {
        // Show/hide appropriate control elements
        const touchControls = document.getElementById('touchControls');
        const keyboardHints = document.getElementById('keyboardHints');
        
        if (this.isTouchDevice) {
            // Show touch controls
            if (touchControls) {
                touchControls.style.display = 'block';
            }
            // Hide keyboard hints
            if (keyboardHints) {
                keyboardHints.style.display = 'none';
            }
        } else {
            // Hide touch controls
            if (touchControls) {
                touchControls.style.display = 'none';
            }
            // Show keyboard hints
            if (keyboardHints) {
                keyboardHints.style.display = 'block';
            }
        }
        
        // Emit device adaptation event
        if (this.eventSystem) {
            this.eventSystem.emit('DEVICE_ADAPTED', {
                deviceType: this.deviceType,
                isTouchDevice: this.isTouchDevice,
                touchSensitivity: this.touchSensitivity
            });
        }
    }
    
    /**
     * Handle key down
     */
    handleKeyDown(e) {
        // Prevent default for game keys
        if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 
             'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyP', 'KeyH', 'Escape'].includes(e.code)) {
            e.preventDefault();
        }
    }
    
    /**
     * Handle key up
     */
    handleKeyUp(e) {
        // Key released
    }
    
    /**
     * Handle mouse down
     */
    handleMouseDown(e) {
        // Mouse click handling
    }
    
    /**
     * Handle mouse up
     */
    handleMouseUp(e) {
        // Mouse release handling
    }
    
    /**
     * Handle touch start
     */
    handleTouchStart(e) {
        e.preventDefault();
        
        if (e.touches.length > 0) {
            const touch = e.touches[0];
            const rect = e.target.getBoundingClientRect();
            
            // Convert to canvas coordinates
            this.touchStartPosition.x = touch.clientX - rect.left;
            this.touchStartPosition.y = touch.clientY - rect.top;
            this.touchPosition.x = this.touchStartPosition.x;
            this.touchPosition.y = this.touchStartPosition.y;
            this.previousTouchPosition.x = this.touchPosition.x;
            this.previousTouchPosition.y = this.touchPosition.y;
            
            this.touchStartTime = performance.now();
            this.isTouch = true;
            
            // Add to movement history for smoothing
            this.addToMovementHistory(this.touchPosition.x, this.touchPosition.y);
        }
    }
    
    /**
     * Handle touch move
     */
    handleTouchMove(e) {
        e.preventDefault();
        
        if (e.touches.length > 0 && this.isTouch) {
            const touch = e.touches[0];
            const rect = e.target.getBoundingClientRect();
            
            // Store previous position
            this.previousTouchPosition.x = this.touchPosition.x;
            this.previousTouchPosition.y = this.touchPosition.y;
            
            // Update current position (canvas coordinates)
            this.touchPosition.x = touch.clientX - rect.left;
            this.touchPosition.y = touch.clientY - rect.top;
            
            // Add to movement history for smoothing
            this.addToMovementHistory(this.touchPosition.x, this.touchPosition.y);
            
            // Calculate smoothed movement
            this.updateSmoothedMovement();
        }
    }
    
    /**
     * Handle touch end
     */
    handleTouchEnd(e) {
        e.preventDefault();
        
        const touchDuration = performance.now() - this.touchStartTime;
        const touchDistance = Math.sqrt(
            Math.pow(this.touchPosition.x - this.touchStartPosition.x, 2) +
            Math.pow(this.touchPosition.y - this.touchStartPosition.y, 2)
        );
        
        // Detect tap vs drag
        const isTap = touchDuration < 200 && touchDistance < 10;
        
        if (isTap) {
            // Emit tap event for shooting
            if (this.eventSystem) {
                this.eventSystem.emit('TOUCH_TAP', {
                    position: { x: this.touchPosition.x, y: this.touchPosition.y },
                    duration: touchDuration
                });
            }
        }
        
        this.isTouch = false;
        this.clearMovementHistory();
    }
    
    /**
     * Add position to movement history for smoothing
     */
    addToMovementHistory(x, y) {
        this.movementHistory.push({ x, y, timestamp: performance.now() });
        
        // Keep only recent history
        if (this.movementHistory.length > this.maxHistorySize) {
            this.movementHistory.shift();
        }
    }
    
    /**
     * Update smoothed movement based on history
     */
    updateSmoothedMovement() {
        if (this.movementHistory.length < 2) return;
        
        // Calculate average movement vector
        let totalDx = 0;
        let totalDy = 0;
        let count = 0;
        
        for (let i = 1; i < this.movementHistory.length; i++) {
            const prev = this.movementHistory[i - 1];
            const curr = this.movementHistory[i];
            const timeDelta = curr.timestamp - prev.timestamp;
            
            if (timeDelta > 0) {
                totalDx += (curr.x - prev.x) / timeDelta;
                totalDy += (curr.y - prev.y) / timeDelta;
                count++;
            }
        }
        
        if (count > 0) {
            const avgDx = totalDx / count;
            const avgDy = totalDy / count;
            
            // Apply smoothing
            this.smoothedMovement.x = this.smoothedMovement.x * this.smoothingFactor + 
                                   avgDx * (1 - this.smoothingFactor);
            this.smoothedMovement.y = this.smoothedMovement.y * this.smoothingFactor + 
                                   avgDy * (1 - this.smoothingFactor);
        }
    }
    
    /**
     * Clear movement history
     */
    clearMovementHistory() {
        this.movementHistory = [];
        this.smoothedMovement.x = 0;
        this.smoothedMovement.y = 0;
    }
    
    /**
     * Check if key is pressed
     */
    isPressed(key) {
        return this.keys.get(key) === true;
    }
    
    /**
     * Check if any of the keys are pressed
     */
    isAnyPressed(keys) {
        return keys.some(key => this.isPressed(key));
    }
    
    /**
     * Get input state for game controls
     */
    getInputState() {
        const keyboardInput = {
            moveLeft: this.isAnyPressed(['ArrowLeft', 'KeyA']),
            moveRight: this.isAnyPressed(['ArrowRight', 'KeyD']),
            moveUp: this.isAnyPressed(['ArrowUp', 'KeyW']),
            moveDown: this.isAnyPressed(['ArrowDown', 'KeyS']),
            shoot: this.isPressed('Space'),
            pause: this.isPressed('KeyP'),
            menu: this.isPressed('Escape'),
            highScores: this.isPressed('KeyH')
        };
        
        // Add touch input if available
        if (this.isTouchDevice && this.isTouch) {
            const touchInput = this.getTouchInputState();
            return {
                ...keyboardInput,
                ...touchInput,
                // Touch overrides keyboard for movement
                moveLeft: touchInput.moveLeft || keyboardInput.moveLeft,
                moveRight: touchInput.moveRight || keyboardInput.moveRight,
                moveUp: touchInput.moveUp || keyboardInput.moveUp,
                moveDown: touchInput.moveDown || keyboardInput.moveDown,
                shoot: touchInput.shoot || keyboardInput.shoot
            };
        }
        
        return keyboardInput;
    }
    
    /**
     * Get touch-based input state
     */
    getTouchInputState() {
        if (!this.isTouch) {
            return {
                moveLeft: false,
                moveRight: false,
                moveUp: false,
                moveDown: false,
                shoot: false
            };
        }
        
        // Calculate movement based on touch position relative to screen center
        const canvas = document.querySelector('canvas');
        if (!canvas) {
            return {
                moveLeft: false,
                moveRight: false,
                moveUp: false,
                moveDown: false,
                shoot: true // Auto-shoot on touch
            };
        }
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        
        // Calculate movement direction based on touch position
        const deltaX = this.touchPosition.x - centerX;
        const deltaY = this.touchPosition.y - centerY;
        
        // Apply sensitivity and deadzone
        const deadzone = 20;
        const sensitivity = this.touchSensitivity;
        
        return {
            moveLeft: deltaX < -deadzone,
            moveRight: deltaX > deadzone,
            moveUp: deltaY < -deadzone,
            moveDown: deltaY > deadzone,
            shoot: true, // Auto-shoot when touching
            touchDelta: {
                x: Math.abs(deltaX) > deadzone ? deltaX * sensitivity : 0,
                y: Math.abs(deltaY) > deadzone ? deltaY * sensitivity : 0
            }
        };
    }
    
    /**
     * Get touch position
     */
    getTouchPosition() {
        return { ...this.touchPosition };
    }
    
    /**
     * Get mouse position
     */
    getMousePosition() {
        return { ...this.mousePosition };
    }
    
    /**
     * Check if device is touch-enabled
     */
    isTouchEnabled() {
        return this.isTouchDevice;
    }
    
    /**
     * Get device type
     */
    getDeviceType() {
        return this.deviceType;
    }
    
    /**
     * Get touch sensitivity
     */
    getTouchSensitivity() {
        return this.touchSensitivity;
    }
    
    /**
     * Set touch sensitivity
     */
    setTouchSensitivity(sensitivity) {
        this.touchSensitivity = Math.max(0.1, Math.min(5.0, sensitivity));
    }
    
    /**
     * Get smoothed movement vector for touch
     */
    getSmoothedMovement() {
        return { ...this.smoothedMovement };
    }
    
    /**
     * Check if currently touching
     */
    isTouching() {
        return this.isTouch;
    }
    
    /**
     * Force device re-detection (useful for testing or device changes)
     */
    redetectDevice() {
        this.detectDevice();
        this.adaptControlsToDevice();
    }
    
    /**
     * Update input state (called each frame)
     */
    update(deltaTime) {
        // Process input buffer for smoothing
        this.processInputBuffer();
        
        // Update touch movement smoothing
        if (this.isTouchDevice && this.isTouch) {
            this.updateSmoothedMovement();
        }
        
        // Clean up old movement history
        const now = performance.now();
        this.movementHistory = this.movementHistory.filter(
            entry => now - entry.timestamp < 100 // Keep last 100ms
        );
    }
    
    /**
     * Process input buffer for smoothing
     */
    processInputBuffer() {
        // Add current input state to buffer
        const currentInput = this.getRawInputState();
        this.inputBuffer.push({
            ...currentInput,
            timestamp: performance.now()
        });
        
        // Keep buffer size manageable
        if (this.inputBuffer.length > this.bufferSize) {
            this.inputBuffer.shift();
        }
    }
    
    /**
     * Get raw input state without processing
     */
    getRawInputState() {
        return {
            moveLeft: this.isAnyPressed(['ArrowLeft', 'KeyA']),
            moveRight: this.isAnyPressed(['ArrowRight', 'KeyD']),
            moveUp: this.isAnyPressed(['ArrowUp', 'KeyW']),
            moveDown: this.isAnyPressed(['ArrowDown', 'KeyS']),
            shoot: this.isPressed('Space'),
            pause: this.isPressed('KeyP'),
            menu: this.isPressed('Escape'),
            highScores: this.isPressed('KeyH')
        };
    }
    
    /**
     * Get smoothed input state from buffer
     */
    getSmoothedInputState() {
        if (this.inputBuffer.length === 0) {
            return this.getInputState();
        }
        
        // Calculate smoothed values from buffer
        const recentInputs = this.inputBuffer.slice(-3); // Last 3 frames
        const smoothed = {};
        
        // For boolean inputs, use majority vote
        const booleanKeys = ['moveLeft', 'moveRight', 'moveUp', 'moveDown', 'shoot', 'pause', 'menu', 'highScores'];
        booleanKeys.forEach(key => {
            const trueCount = recentInputs.filter(input => input[key]).length;
            smoothed[key] = trueCount > recentInputs.length / 2;
        });
        
        return smoothed;
    }
    
    /**
     * Clear all input state
     */
    clear() {
        this.keys.clear();
        this.inputBuffer = [];
    }
}
