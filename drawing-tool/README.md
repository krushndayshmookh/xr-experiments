# VR Drawing Tool

A simple VR drawing application built with Vue 3 and A-Frame that uses hand tracking and pinch gestures.

## Features
- Hand tracking with pinch gestures for drawing
- Color selection (red, green, blue, black)
- 5m x 5m white canvas for drawing
- 1-meter grid floor for reference

## Setup and Usage

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open the application in a WebXR-compatible browser on a device with hand tracking support.

## How to Use
- Use your right hand to hold the paintbrush
- Dip the brush into one of the color circles to change the drawing color
- Pinch with your right hand to start drawing on the canvas
- Release the pinch to stop drawing

## Requirements
- WebXR-compatible browser
- Device with hand tracking support (e.g., Meta Quest)
