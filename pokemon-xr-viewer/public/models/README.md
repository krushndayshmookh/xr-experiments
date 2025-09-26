# Pokemon GLB Models

Place your Pokemon GLB models in this directory using one of the following naming conventions:

## Naming Options

1. **ID-based naming (preferred)**:
   - Format: `1.glb`, `2.glb`, `151.glb`
   - Simple numeric IDs matching the Pokedex number

2. **Name-based naming (alternative)**:
   - Format: `bulbasaur.glb`, `pikachu.glb`, `mew.glb`
   - Names should be lowercase with no spaces or special characters

The application will first try to load the model using the ID-based filename. If that fails, it will try the name-based filename as a fallback.

## Model Requirements

- Models should be properly scaled and centered
- The default orientation should face forward (negative Z axis in A-Frame)
- Keep file sizes reasonable for web loading (ideally under 5MB per model)
- Animations are supported if included in the GLB files

## Example Model Sources

- [SketchFab](https://sketchfab.com/search?q=pokemon&type=models)
- [TurboSquid](https://www.turbosquid.com/Search/Index.cfm?keyword=pokemon)
- [CGTrader](https://www.cgtrader.com/3d-models?keywords=pokemon)

Remember to ensure you have proper rights/licenses for any models you use.
