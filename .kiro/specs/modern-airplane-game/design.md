# Design Document

## Overview

การออกแบบเกมเครื่องบินยิงแมลงวันที่ปรับปรุงใหม่ให้มีความทันสมัย โดยใช้สถาปัตยกรรมแบบ Component-based และ State Management ที่มีประสิทธิภาพ เพื่อรองรับฟีเจอร์ใหม่ๆ และการขยายตัวในอนาคต

## Architecture

### High-Level Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Game Engine   │────│  State Manager  │────│  Event System   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Render System   │    │ Audio System    │    │ Input Manager   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Entity Manager  │    │ Effect System   │    │ Storage System  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Core Principles

- **Separation of Concerns**: แยกระบบต่างๆ ออกจากกันอย่างชัดเจน
- **Event-Driven**: ใช้ Event System ในการสื่อสารระหว่าง Components
- **Performance First**: เน้นประสิทธิภาพและการจัดการหน่วยความจำ
- **Responsive Design**: รองรับทั้งเดสก์ท็อปและมือถือ

## Components and Interfaces

### 1. Game Engine (Core)

```javascript
class GameEngine {
    constructor(canvas)
    start()
    pause()
    resume()
    stop()
    update(deltaTime)
    render()
}
```

**หน้าที่:**
- จัดการ Game Loop หลัก
- ควบคุมสถานะเกมโดยรวม
- ประสานงานระหว่าง Systems ต่างๆ

### 2. State Manager

```javascript
class StateManager {
    getCurrentState()
    setState(newState)
    pushState(state)
    popState()
    
    // States: MENU, PLAYING, PAUSED, GAME_OVER, HIGH_SCORES
}
```

**หน้าที่:**
- จัดการสถานะเกม (Menu, Playing, Paused, etc.)
- Handle State Transitions
- บันทึกและโหลดสถานะเกม

### 3. Entity Manager

```javascript
class EntityManager {
    createEntity(type, properties)
    removeEntity(id)
    updateEntities(deltaTime)
    getEntitiesByType(type)
    checkCollisions()
}
```

**หน้าที่:**
- จัดการ Game Objects ทั้งหมด (Airplane, Enemies, Bullets, PowerUps)
- ตรวจสอบการชนกัน
- อัพเดท Entity ต่างๆ

### 4. Render System

```javascript
class RenderSystem {
    render(entities, effects)
    drawEntity(entity)
    drawEffect(effect)
    drawUI(gameState)
    setViewport(width, height)
}
```

**หน้าที่:**
- วาดภาพทั้งหมดบน Canvas
- จัดการ Viewport และ Camera
- Render UI Elements

### 5. Audio System

```javascript
class AudioSystem {
    loadSound(name, url)
    playSound(name, volume, loop)
    stopSound(name)
    setMasterVolume(volume)
    preloadAllSounds()
}
```

**หน้าที่:**
- จัดการเสียงทั้งหมด
- Preload และ Cache เสียง
- ควบคุมระดับเสียง

### 6. Input Manager

```javascript
class InputManager {
    setupKeyboard()
    setupTouch()
    setupMouse()
    getInputState()
    isPressed(key)
    getTouchPosition()
}
```

**หน้าที่:**
- จัดการ Input จากทุกอุปกรณ์
- แปลง Input เป็น Game Commands
- รองรับ Multi-touch

### 7. Effect System

```javascript
class EffectSystem {
    createEffect(type, position, properties)
    updateEffects(deltaTime)
    renderEffects(renderSystem)
    removeExpiredEffects()
}
```

**หน้าที่:**
- จัดการ Visual Effects
- Particle Systems
- Animation Effects

### 8. Storage System

```javascript
class StorageSystem {
    saveHighScores(scores)
    loadHighScores()
    saveGameState(state)
    loadGameState()
    saveSettings(settings)
    loadSettings()
}
```

**หน้าที่:**
- บันทึกและโหลดข้อมูล
- จัดการ Local Storage
- Backup และ Recovery

## Data Models

### Game State

```javascript
const GameState = {
    currentState: 'MENU', // MENU, PLAYING, PAUSED, GAME_OVER, HIGH_SCORES
    score: 0,
    level: 1,
    lives: 3,
    time: 0,
    powerUps: [],
    settings: {
        soundEnabled: true,
        musicEnabled: true,
        difficulty: 'NORMAL'
    }
}
```

### Entity Base

```javascript
const Entity = {
    id: 'unique_id',
    type: 'AIRPLANE', // AIRPLANE, ENEMY, BULLET, POWERUP
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    size: { width: 40, height: 30 },
    health: 1,
    active: true,
    sprite: 'airplane_sprite'
}
```

### Enemy Types

```javascript
const EnemyTypes = {
    FLY: {
        health: 1,
        speed: 2,
        points: 10,
        sprite: 'fly_sprite'
    },
    FAST_FLY: {
        health: 1,
        speed: 4,
        points: 20,
        sprite: 'fast_fly_sprite'
    },
    UFO: {
        health: 3,
        speed: 1.5,
        points: 50,
        sprite: 'ufo_sprite'
    }
}
```

### Power-Up Types

```javascript
const PowerUpTypes = {
    RAPID_FIRE: {
        duration: 5000, // milliseconds
        effect: 'increaseFireRate',
        sprite: 'rapid_fire_sprite'
    },
    MULTI_SHOT: {
        duration: 8000,
        effect: 'enableMultiShot',
        sprite: 'multi_shot_sprite'
    },
    SHIELD: {
        duration: 10000,
        effect: 'enableShield',
        sprite: 'shield_sprite'
    }
}
```

### High Score Entry

```javascript
const HighScoreEntry = {
    name: 'Player Name',
    score: 1000,
    level: 5,
    date: '2024-01-01',
    enemiesDestroyed: 100,
    playTime: 300 // seconds
}
```
##
 Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated to eliminate redundancy:

- Audio properties (2.1-2.4) can be combined into a single comprehensive audio response property
- Visual effects properties (3.1-3.4) can be combined into a single visual feedback property  
- Score-related properties (4.2, 5.1) are redundant and can be merged
- State management properties (1.2, 1.5, 8.1, 8.3, 8.4) can be consolidated into state transition properties

### Core Properties

**Property 1: State Transition Consistency**
*For any* valid game state and user action, transitioning to a new state should maintain system integrity and allow proper state recovery
**Validates: Requirements 1.2, 1.5, 8.1, 8.3, 8.4**

**Property 2: Audio Response Completeness**
*For any* game event that should trigger audio (shooting, collision, power-up collection), the audio system should play the appropriate sound
**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

**Property 3: Settings Persistence**
*For any* settings change (audio on/off, difficulty level), the change should be saved to local storage and persist across game sessions
**Validates: Requirements 2.5**

**Property 4: Visual Feedback Consistency**
*For any* game event that should trigger visual effects (explosions, movement trails, spawn effects, score display), the appropriate visual effect should be created and rendered
**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

**Property 5: Enemy Generation Variety**
*For any* game session, the system should generate all defined enemy types (normal fly, fast fly, UFO) with appropriate distribution
**Validates: Requirements 4.1**

**Property 6: Score Calculation Accuracy**
*For any* enemy destruction event, the score should increase by the exact amount defined for that enemy type
**Validates: Requirements 4.2, 5.1**

**Property 7: Power-Up Lifecycle Management**
*For any* power-up collection and expiration, the system should correctly apply the effect, maintain it for the specified duration, then remove it
**Validates: Requirements 4.3, 4.4, 4.5**

**Property 8: High Score Management**
*For any* game completion with a score, if the score qualifies for top 10, it should be saved to local storage with all required metadata
**Validates: Requirements 5.2**

**Property 9: Statistics Tracking Accuracy**
*For any* game session, all statistics (play time, enemies destroyed, etc.) should be accurately tracked and displayed
**Validates: Requirements 5.4, 5.5**

**Property 10: Input Response Universality**
*For any* supported input method (keyboard arrows, WASD, touch), the airplane should respond with consistent movement behavior
**Validates: Requirements 6.1, 6.3, 6.4**

**Property 11: Device Adaptation**
*For any* device type (desktop, mobile), the control system should automatically adapt to show appropriate input methods
**Validates: Requirements 6.5, 7.5**

**Property 12: Game State Serialization Round-Trip**
*For any* valid game state, saving then loading the state should produce an equivalent game state
**Validates: Requirements 8.1, 8.3**

**Property 13: Data Cleanup Consistency**
*For any* new game start, all previous game data should be properly cleared while preserving settings and high scores
**Validates: Requirements 8.4**

## Error Handling

### Error Categories

1. **Input Validation Errors**
   - Invalid touch coordinates
   - Malformed keyboard input
   - Corrupted save data

2. **Resource Loading Errors**
   - Missing audio files
   - Failed image loading
   - Network connectivity issues

3. **Storage Errors**
   - Local storage quota exceeded
   - Corrupted save data
   - Browser storage disabled

4. **Performance Errors**
   - Frame rate drops
   - Memory exhaustion
   - Canvas rendering failures

### Error Recovery Strategies

```javascript
const ErrorRecovery = {
    GRACEFUL_DEGRADATION: 'Continue with reduced functionality',
    RETRY_WITH_BACKOFF: 'Attempt operation again with delays',
    FALLBACK_TO_DEFAULT: 'Use default values/behavior',
    USER_NOTIFICATION: 'Inform user and request action',
    AUTOMATIC_RECOVERY: 'Self-heal when possible'
}
```

### Critical Error Handling

- **Save Data Corruption**: Validate data integrity, fallback to defaults if corrupted
- **Audio Loading Failure**: Continue game silently, show audio disabled indicator
- **Canvas Context Loss**: Reinitialize rendering system, restore game state
- **Memory Pressure**: Reduce particle effects, cleanup unused resources

## Testing Strategy

### Dual Testing Approach

This project will use both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests** verify specific examples, edge cases, and error conditions
- **Property tests** verify universal properties that should hold across all inputs
- Together they provide comprehensive coverage: unit tests catch concrete bugs, property tests verify general correctness

### Property-Based Testing Framework

**Framework**: fast-check (JavaScript property-based testing library)
**Configuration**: Minimum 100 iterations per property test
**Tagging Format**: Each property-based test must be tagged with: `**Feature: modern-airplane-game, Property {number}: {property_text}**`

### Unit Testing Framework

**Framework**: Jest (JavaScript testing framework)
**Focus Areas**:
- Component initialization and cleanup
- Error boundary conditions
- Integration between systems
- Specific user interaction scenarios

### Test Categories

1. **State Management Tests**
   - State transitions
   - Save/load functionality
   - Error recovery

2. **Game Logic Tests**
   - Collision detection
   - Score calculation
   - Power-up effects

3. **Rendering Tests**
   - Canvas operations
   - Effect generation
   - UI updates

4. **Input Tests**
   - Keyboard handling
   - Touch events
   - Device detection

5. **Performance Tests**
   - Frame rate consistency
   - Memory usage
   - Resource loading

### Property Test Generators

```javascript
// Example generators for property testing
const Generators = {
    gameState: fc.record({
        score: fc.nat(1000000),
        level: fc.integer(1, 100),
        lives: fc.integer(0, 5)
    }),
    
    enemyType: fc.oneof(
        fc.constant('FLY'),
        fc.constant('FAST_FLY'), 
        fc.constant('UFO')
    ),
    
    powerUpType: fc.oneof(
        fc.constant('RAPID_FIRE'),
        fc.constant('MULTI_SHOT'),
        fc.constant('SHIELD')
    ),
    
    inputEvent: fc.record({
        type: fc.oneof(fc.constant('keyboard'), fc.constant('touch')),
        key: fc.string(),
        position: fc.record({ x: fc.nat(800), y: fc.nat(600) })
    })
}
```

### Testing Requirements

- Each correctness property MUST be implemented by a SINGLE property-based test
- Property-based tests MUST run a minimum of 100 iterations
- Property-based tests MUST be tagged with the exact format specified above
- Unit tests MUST cover specific examples and edge cases not covered by properties
- All tests MUST pass before considering any task complete