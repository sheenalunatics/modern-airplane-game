# Modern Airplane Game

A modern, refactored version of the airplane shooting game built with ES6 modules, comprehensive testing, and clean architecture.

## Project Structure

```
/
├── src/
│   ├── core/                    # Core game systems
│   │   ├── GameEngine.js        # Main game loop and system coordination
│   │   ├── StateManager.js      # Game state management
│   │   └── EventSystem.js       # Event-driven communication
│   ├── systems/                 # Game systems
│   │   ├── RenderSystem.js      # Canvas rendering
│   │   ├── InputManager.js      # Input handling (keyboard, touch, mouse)
│   │   ├── AudioSystem.js       # Web Audio API implementation
│   │   ├── EntityManager.js     # Entity management and collisions
│   │   ├── EffectSystem.js      # Visual effects and particles
│   │   └── StorageSystem.js     # Local storage operations
│   ├── Game.js                  # Main game orchestration
│   └── main.js                  # Entry point
├── tests/
│   ├── core/                    # Core system tests
│   ├── integration/             # Integration tests
│   └── setup.js                 # Jest configuration
├── index.html                   # Modern UI with responsive design
├── package.json                 # Dependencies and scripts
└── babel.config.cjs             # Babel configuration for Jest

```

## Features

### Architecture
- **Modular ES6 Classes**: Clean separation of concerns with dedicated systems
- **Event-Driven**: Decoupled communication between systems
- **State Management**: Centralized game state with transitions
- **Object Pooling**: Performance optimization for entities

### Game Systems
- **GameEngine**: 60fps game loop with delta time
- **StateManager**: MENU, PLAYING, PAUSED, GAME_OVER, HIGH_SCORES states
- **RenderSystem**: Canvas 2D rendering with effects
- **InputManager**: Unified keyboard, mouse, and touch input
- **AudioSystem**: Web Audio API with generated sounds
- **EntityManager**: Entity lifecycle and collision detection
- **EffectSystem**: Particle effects and animations
- **StorageSystem**: Local storage for saves and high scores

### Testing
- **Jest**: Unit and integration testing framework
- **fast-check**: Property-based testing library
- **Coverage**: Comprehensive test coverage for all systems

## Getting Started

### Installation

```bash
npm install
```

### Running the Game

#### Option 1: CORS-enabled Node.js server (Recommended)
```bash
npm start
# or
npm run start:cors
```

#### Option 2: CORS-enabled Python server
```bash
python cors_server.py
```

#### Option 3: Standard Python server (No CORS)
```bash
npm run start:python
# or
python -m http.server 8000
```

Then open http://localhost:8000 in your browser.

**Note**: The CORS-enabled servers are recommended for development and testing, especially when accessing the game from different origins or when integrating with other web applications.

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Controls

### Desktop
- **Arrow Keys** or **WASD**: Move airplane
- **Space**: Shoot
- **P**: Pause game
- **H**: View high scores
- **ESC**: Return to menu

### Mobile
- **Touch Controls**: On-screen buttons for movement and shooting
- **Auto-detection**: Touch controls appear automatically on mobile devices

## Game States

1. **MENU**: Main menu with options to start game or view high scores
2. **PLAYING**: Active gameplay
3. **PAUSED**: Game paused, can resume or quit
4. **GAME_OVER**: End screen with score and option to restart
5. **HIGH_SCORES**: Display top 10 scores

## Development

### Adding New Features

1. Create new system in `src/systems/`
2. Initialize in `src/Game.js`
3. Add tests in `tests/`
4. Update this README

### Code Style

- ES6+ modules and classes
- Descriptive variable and function names
- JSDoc comments for public methods
- Thai language for user-facing text
- English for code and comments

## CORS Support

The project includes CORS-enabled servers to allow cross-origin requests:

### Node.js Server (server.js)
- Full CORS headers support
- Handles preflight OPTIONS requests
- Supports all HTTP methods
- MIME type detection for all game assets

### Python Server (cors_server.py)
- CORS headers for all responses
- Custom logging with emojis
- Graceful shutdown handling
- Port configuration support

### CORS Headers Included:
- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization`
- `Access-Control-Max-Age: 86400`

## Browser Compatibility

- Modern browsers with ES6 module support
- Canvas API support required
- Web Audio API for sound
- LocalStorage for saves

Tested on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Performance

- 60 FPS target frame rate
- Object pooling for bullets and enemies
- Efficient collision detection
- Optimized canvas rendering
- Responsive design with scaling

## License

MIT License - See LICENSE file for details
