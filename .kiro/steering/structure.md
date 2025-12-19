# Project Structure

## File Organization
```
/
├── index.html          # Main HTML file with embedded CSS and game UI
├── game.js            # Complete game implementation
├── .kiro/             # Kiro IDE configuration
└── .vscode/           # VS Code settings
```

## Code Organization

### HTML Structure (`index.html`)
- Document structure with Thai language support (`lang="th"`)
- Embedded CSS for styling and layout
- Game canvas element (800x600px)
- UI overlays for controls and score display
- Script tag loading game.js

### JavaScript Architecture (`game.js`)
- **Single Game class** containing all game logic
- **Constructor**: Initializes canvas, game objects, and event listeners
- **Game objects**: plane, bullets[], flies[] with position and dimension properties
- **Game loop**: Uses requestAnimationFrame for smooth 60fps rendering
- **Event handling**: Keyboard input for movement and shooting
- **Collision detection**: Rectangle-based collision system
- **Rendering**: Canvas 2D context for drawing game objects

## Coding Conventions
- Thai language for user-facing text and comments
- English for code variables and function names
- ES6+ class syntax and modern JavaScript features
- Consistent indentation (4 spaces)
- Object properties: x, y, width, height for all game entities
- Color coding: white airplane, yellow bullets, green flies, black background

## Game State Management
- Score and speed level tracked in Game class
- Real-time DOM updates for score display
- Game reset on collision (game over)
- Progressive difficulty through speed increases