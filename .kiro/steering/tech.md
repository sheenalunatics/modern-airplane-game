# Technology Stack

## Core Technologies
- **HTML5**: Structure and canvas element for game rendering
- **CSS3**: Styling, layout, and UI positioning
- **Vanilla JavaScript (ES6+)**: Game logic and mechanics using modern class syntax
- **Canvas API**: 2D graphics rendering for game objects

## Architecture
- Object-oriented design with ES6 classes
- Single-page application with embedded styles and scripts
- No external dependencies or frameworks
- Client-side only (no server required)

## Development Setup
This is a simple static web project that requires no build process.

### Running the Game
```bash
# Simply open index.html in any modern web browser
# Or serve via local HTTP server:
python -m http.server 8000
# Then visit http://localhost:8000
```

### File Structure
- `index.html` - Main HTML file with embedded CSS
- `game.js` - Complete game logic and rendering

## Browser Compatibility
- Requires modern browser with Canvas API support
- Tested with Chrome, Firefox, Safari, Edge
- Mobile browsers supported (responsive design)