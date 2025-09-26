# Pokemon XR Viewer

A WebXR application that lets you view Pokemon in 3D using React and A-Frame. Designed to work with Meta Quest 3 and other WebXR-compatible devices.

## Features

- Browse the original 151 Pokemon
- View Pokemon in 3D with their official artwork
- View Pokemon stats and types
- Full VR experience with Meta Quest 3

## Requirements

- Node.js 16+ and npm
- Meta Quest 3 or another WebXR-compatible device/browser
- Modern web browser (Chrome, Firefox, etc.) for desktop viewing

## Installation

1. Clone this repository
2. Install dependencies:

    ```bash
    npm install
    ```

3. Start the development server:

    ```bash
    npm run dev
    ```

4. Access the application in your browser at `https://localhost:5173`

## Usage with Meta Quest 3

1. Make sure your Meta Quest 3 and your development computer are on the same network
2. Run the development server with `npm run dev`
3. Find your local IP address (e.g., 192.168.1.x)
4. Open the browser on your Meta Quest 3 and navigate to `https://[YOUR_IP_ADDRESS]:5173`
5. Click the "Enter VR" button to start the VR experience

## Technologies Used

- React.js
- A-Frame (WebXR framework)
- Vite (Build tool)
- PokeAPI (Pokemon data)

## Credits

- Pokemon data provided by [PokeAPI](https://pokeapi.co/)
- Built with [A-Frame](https://aframe.io/) and [React](https://react.dev/)
