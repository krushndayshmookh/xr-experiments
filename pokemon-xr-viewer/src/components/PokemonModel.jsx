import { useEffect, useState, useRef } from 'react'
// A-Frame is already loaded by the App component

const PokemonModel = ({ pokemon, userScale = 1.0 }) => {
  const [modelLoaded, setModelLoaded] = useState(false)
  const [modelError, setModelError] = useState(false)
  const modelRef = useRef(null)

  // Function to normalize Pokémon name for file paths
  const getNormalizedName = (name) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') // Remove special characters
      .replace(/\s+/g, '') // Remove spaces
  }

  // Generate model path based on Pokemon ID or name
  const getModelPath = () => {
    // Models are named simply by their ID numbers: 1.glb, 2.glb, 151.glb
    const idPath = `/models/${pokemon.id}.glb`

    // Keep name-based path as fallback
    const namePath = `/models/${getNormalizedName(pokemon.name)}.glb`

    return { idPath, namePath }
  }

  // Get appropriate scale for the model based on Pokemon
  const getModelScale = () => {
    // Some models may need custom scaling
    const specialScales = {
      // ID: [x, y, z] scale - adjusted for better visibility
      1: [1.0, 1.0, 1.0], // Bulbasaur - standard size
      25: [0.8, 0.8, 0.8], // Pikachu - increase from 0.3 to 0.8
      143: [1.2, 1.2, 1.2], // Snorlax - larger
      150: [1.0, 1.0, 1.0], // Mewtwo - standard size
      151: [0.8, 0.8, 0.8], // Mew - increase from 0.3 to 0.8

      // Smaller Pokémon need larger scales
      10: [0.9, 0.9, 0.9], // Caterpie
      13: [0.9, 0.9, 0.9], // Weedle
      16: [0.9, 0.9, 0.9], // Pidgey
      19: [0.9, 0.9, 0.9], // Rattata
      39: [0.9, 0.9, 0.9], // Jigglypuff
      172: [0.8, 0.8, 0.8], // Pichu
      95: [40, 40, 40], // Onix
      96: [0.02, 0.02, 0.02], // Drowzee
      97: [0.02, 0.02, 0.02], // Hypno
    }

    // Return special scale or default to a larger standard scale
    return specialScales[pokemon.id] || [1.0, 1.0, 1.0]
  }

  // Get appropriate position adjustment based on Pokemon
  const getModelPosition = () => {
    // Some models may need position adjustments
    const specialPositions = {
      // ID: [x, y, z] position
      6: [0, -1.0, 0], // Charizard - lower for large size
      130: [0, -1.2, 0], // Gyarados - lower for very large size
      143: [0, -1.0, 0], // Snorlax - lower for large size
      149: [0, -1.0, 0], // Dragonite - lower for large size
      31: [0, -1.0, 0], // Nidoqueen - lower for large size
      34: [0, -1.0, 0], // Nidoking - lower for large size
      59: [0, -1.0, 0], // Arcanine - lower for large size
      68: [0, -1.0, 0], // Machamp - lower for large size
      95: [0, -1.2, 0], // Onix - lower for very large size
      110: [0, -1.0, 0], // Weezing - lower for large size
    }

    // Return special position or default
    return specialPositions[pokemon.id] || [0, -0.75, 0]
  }

  // Get the scale and position, incorporating user scale adjustment
  const modelScale = getModelScale().map((value) => value * userScale)
  const modelPosition = getModelPosition()
  const scaleStr = modelScale.join(' ')
  const positionStr = modelPosition.join(' ')

  useEffect(() => {
    setModelLoaded(false)
    setModelError(false)

    // In a real application, we could check if the model exists
    // For now, we'll just simulate the loading
    const timer = setTimeout(() => {
      setModelLoaded(true)
    }, 1000)

    // Setup model error listener
    const handleGltfModelError = () => {
      console.error(`Error loading model for ${pokemon.name}`)
      setModelError(true)
    }

    // Add event listener for model errors
    document.addEventListener('gltf-model-error', handleGltfModelError)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('gltf-model-error', handleGltfModelError)
    }
  }, [pokemon.id, pokemon.name])

  // Transform Pokémon type to color for fallback
  const getTypeColor = (type) => {
    const typeColors = {
      normal: '#A8A878',
      fire: '#F08030',
      water: '#6890F0',
      electric: '#F8D030',
      grass: '#78C850',
      ice: '#98D8D8',
      fighting: '#C03028',
      poison: '#A040A0',
      ground: '#E0C068',
      flying: '#A890F0',
      psychic: '#F85888',
      bug: '#A8B820',
      rock: '#B8A038',
      ghost: '#705898',
      dragon: '#7038F8',
      dark: '#705848',
      steel: '#B8B8D0',
      fairy: '#EE99AC',
    }
    return typeColors[type] || '#68A090'
  }

  const mainType = pokemon.types[0].type.name
  const typeColor = getTypeColor(mainType)

  // Get sprite as fallback
  const frontSprite =
    pokemon.sprites.other['official-artwork'].front_default ||
    pokemon.sprites.front_default

  // Get model paths
  const { idPath, namePath } = getModelPath()

  if (!modelLoaded) {
    return (
      <a-entity position="0 1.6 -3" scale="0.5 0.5 0.5">
        <a-text
          value={`Loading ${pokemon.name}...`}
          align="center"
          color="#333333"
          position="0 0 0"
          scale="2 2 2"></a-text>
      </a-entity>
    )
  }

  return (
    <>
      {/* Pokemon 3D representation */}
      <a-entity position="0 1.6 -3" scale="0.5 0.5 0.5">
        {/* GLB model with fallback to image cube */}
        {!modelError ? (
          <a-entity
            position="0 0 0"
            animation="property: rotation; to: 0 360 0; dur: 20000; easing: linear; loop: true">
            {/* Try loading by ID first */}
            <a-entity
              ref={modelRef}
              gltf-model={idPath}
              position={positionStr}
              scale={scaleStr}
              model-error
              model-loaded></a-entity>

            {/* Fallback to name-based model if needed */}
            {modelError && (
              <a-entity
                gltf-model={namePath}
                position={positionStr}
                scale={scaleStr}
                model-error
                model-loaded></a-entity>
            )}
          </a-entity>
        ) : (
          /* Fallback to image cube if model loading failed */
          <a-box
            color={typeColor}
            width="2"
            height="2"
            depth="2"
            animation="property: rotation; to: 0 360 0; dur: 10000; easing: linear; loop: true">
            {/* Front image */}
            <a-image
              src={frontSprite}
              position="0 0 1.01"
              width="2"
              height="2"></a-image>
          </a-box>
        )}

        {/* Pokemon name */}
        <a-text
          value={pokemon.name}
          align="center"
          color="#333333"
          position="0 3 0"
          scale="2 2 2"></a-text>

        {/* Pokemon info */}
        <a-text
          value={`#${pokemon.id} - ${pokemon.types
            .map((t) => t.type.name)
            .join(', ')}`}
          align="center"
          color="#333333"
          position="0 2.5 0"
          scale="1 1 1"></a-text>

        {/* Stats */}
        <a-entity position="0 -2 0">
          {pokemon.stats.slice(0, 3).map((stat, index) => (
            <a-entity key={stat.stat.name} position={`${(index - 1) * 2} 0 0`}>
              <a-text
                value={stat.stat.name}
                align="center"
                color="#333333"
                position="0 0.5 0"
                scale="0.7 0.7 0.7"></a-text>
              <a-text
                value={stat.base_stat}
                align="center"
                color="#333333"
                position="0 0 0"
                scale="0.7 0.7 0.7"></a-text>
            </a-entity>
          ))}
        </a-entity>
      </a-entity>
    </>
  )
}

export default PokemonModel
