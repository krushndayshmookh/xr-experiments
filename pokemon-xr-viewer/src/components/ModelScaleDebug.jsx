import { useState, useEffect, useRef } from 'react'
import { fetchAllPokemon, fetchPokemonDetails } from '../utils/api'
import initialScales from '../utils/modelScales'
import '../styles/ModelScaleDebug.css'

// Access THREE.js from the window global since A-Frame adds it
const THREE = window.THREE || {}

const ModelScaleDebug = () => {
  const [pokemon, setPokemon] = useState([])
  const [loading, setLoading] = useState(true)
  const [scaleFactors, setScaleFactors] = useState({})
  const [viewPosition, setViewPosition] = useState({ x: 0, y: 1.6, z: 0 })
  const [scaleFileMessage, setScaleFileMessage] = useState('')
  const [maxModelSize, setMaxModelSize] = useState(3) // Default max model size (in meters)
  const [autoScaleEnabled, setAutoScaleEnabled] = useState(true)
  const sceneRef = useRef(null)
  const fileInputRef = useRef(null)
  const modelRefs = useRef({})

  useEffect(() => {
    const loadAllPokemon = async () => {
      try {
        setLoading(true)
        const pokemonList = await fetchAllPokemon()
        
        // Only load the first 151 Pokemon
        const originalPokemon = pokemonList.slice(0, 151)
        
        // Fetch details for all Pokemon
        const detailsPromises = originalPokemon.map(p => fetchPokemonDetails(p.url))
        const pokemonDetails = await Promise.all(detailsPromises)
        
        // Initialize scale factors from existing data or defaults
        const scales = {}
        pokemonDetails.forEach(p => {
          // Use existing scale if available, otherwise default to 1.0
          if (initialScales[p.id]) {
            scales[p.id] = initialScales[p.id][0] // Use the x component (all are the same)
          } else {
            scales[p.id] = 1.0
          }
        })
        
        setPokemon(pokemonDetails)
        setScaleFactors(scales)
        setLoading(false)
      } catch (error) {
        console.error('Error loading Pokemon:', error)
        setLoading(false)
      }
    }

    loadAllPokemon()
  }, [])

  // Handle scale changes
  const handleScaleChange = (id, value) => {
    setScaleFactors(prev => ({
      ...prev,
      [id]: parseFloat(value)
    }))
  }

  // Update maxModelSize
  const updateMaxSize = (newSize) => {
    setMaxModelSize(parseFloat(newSize))
    if (autoScaleEnabled) {
      applyAutoScaling(parseFloat(newSize))
    }
  }

  // Toggle auto scaling
  const toggleAutoScale = () => {
    const newState = !autoScaleEnabled
    setAutoScaleEnabled(newState)
    if (newState) {
      applyAutoScaling(maxModelSize)
    }
  }

  // Apply automatic scaling to all models based on their size
  const applyAutoScaling = (maxSize) => {
    // Skip if no models are loaded yet
    if (Object.keys(modelRefs.current).length === 0) return
    
    const newScales = {...scaleFactors}
    
    Object.entries(modelRefs.current).forEach(([id, modelInfo]) => {
      if (modelInfo && modelInfo.model && modelInfo.originalSize) {
        const { originalSize } = modelInfo
        
        // Get the largest dimension (width, height, or depth)
        const maxDimension = Math.max(originalSize.x, originalSize.y, originalSize.z)
        
        // Skip if model isn't abnormally large
        if (maxDimension <= maxSize) return
        
        // Calculate scaling factor to fit model within max size
        const scaleFactor = maxSize / maxDimension
        
        // Apply the new scale (base scale * constraint factor)
        const baseScale = newScales[id] || 1.0
        const adjustedScale = baseScale * scaleFactor
        
        newScales[id] = adjustedScale
      }
    })
    
    setScaleFactors(newScales)
  }

  // Track model loads to get original size information
  const handleModelLoaded = (id, model) => {
    // Skip if already measured
    if (modelRefs.current[id] && modelRefs.current[id].originalSize) return
    
    // Create a new Three.js box to measure the model
    const box = new THREE.Box3().setFromObject(model.object3D)
    const size = new THREE.Vector3()
    box.getSize(size)
    
    // Store original model size and reference
    modelRefs.current[id] = {
      model,
      originalSize: size
    }
    
    // Apply automatic scaling if enabled
    if (autoScaleEnabled) {
      const maxDimension = Math.max(size.x, size.y, size.z)
      
      if (maxDimension > maxModelSize) {
        const scaleFactor = maxModelSize / maxDimension
        const newScale = (scaleFactors[id] || 1.0) * scaleFactor
        
        // Update scale factor for this model
        setScaleFactors(prev => ({
          ...prev,
          [id]: newScale
        }))
      }
    }
  }

  // Generate config file with scaling factors
  const generateConfig = () => {
    const configObject = {}
    
    Object.keys(scaleFactors).forEach(id => {
      configObject[id] = [scaleFactors[id], scaleFactors[id], scaleFactors[id]]
    })
    
    // Format the config as JavaScript object
    const configString = `const pokemonScales = ${JSON.stringify(configObject, null, 2)
      .replace(/"(\d+)":/g, '$1:')
      .replace(/\[/g, '[')
      .replace(/\]/g, ']')
      .replace(/"/g, '')
    };\n\nexport default pokemonScales;`
    
    // Create file blob and download link
    const blob = new Blob([configString], { type: 'text/javascript' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'pokemonScales.js'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    console.log('Config generated and downloaded')
    setScaleFileMessage('Config file downloaded successfully!')
    
    // Clear message after 3 seconds
    setTimeout(() => setScaleFileMessage(''), 3000)
  }

  // Load scales from file
  const loadScalesFromFile = (event) => {
    const file = event.target.files[0]
    if (!file) return
    
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        // Extract content from JS file string
        const content = e.target.result
        
        // Use regex to extract the object from the file
        const objMatch = content.match(/const pokemonScales = ({[\s\S]+});\s*export default/)
        
        if (objMatch && objMatch[1]) {
          // Convert string to object safely using Function constructor
          const scalesObj = new Function(`return ${objMatch[1]}`)()
          
          // Apply scales to existing Pokemon
          const newScales = {...scaleFactors}
          
          Object.entries(scalesObj).forEach(([id, scales]) => {
            if (Array.isArray(scales) && scales.length > 0) {
              newScales[id] = scales[0] // Use first value (x) from scale array
            }
          })
          
          setScaleFactors(newScales)
          setScaleFileMessage('Scales loaded successfully!')
          
          // Clear message after 3 seconds
          setTimeout(() => setScaleFileMessage(''), 3000)
        } else {
          setScaleFileMessage('Error: Invalid scale file format')
          setTimeout(() => setScaleFileMessage(''), 3000)
        }
      } catch (error) {
        console.error('Error parsing scale file:', error)
        setScaleFileMessage('Error loading scales: ' + error.message)
        setTimeout(() => setScaleFileMessage(''), 3000)
      }
    }
    
    reader.readAsText(file)
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Trigger file input click
  const openFileSelector = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  // Move the camera to specific grid position
  const moveToPosition = (x, y, z) => {
    setViewPosition({ x, y, z })
  }

  // Register A-Frame components for hand tracking and slider interaction
  useEffect(() => {
    if (window.AFRAME) {
      // Register slider component for pinch interaction
      if (!window.AFRAME.components['pinch-slider']) {
        window.AFRAME.registerComponent('pinch-slider', {
          schema: {
            min: { default: 0.1 },
            max: { default: 3.0 },
            value: { default: 1.0 },
            pokemonId: { default: 0 }
          },
          
          init: function() {
            this.el.addEventListener('mousedown', this.onMouseDown.bind(this))
            this.el.addEventListener('mousemove', this.onMouseMove.bind(this))
            this.el.addEventListener('mouseup', this.onMouseUp.bind(this))
            this.el.addEventListener('mouseleave', this.onMouseLeave.bind(this))
            
            this.isDragging = false
            this.sliderWidth = 0.3
            this.updateSliderPosition()
          },
          
          onMouseDown: function() {
            this.isDragging = true
          },
          
          onMouseMove: function(evt) {
            if (!this.isDragging) return
            
            const intersection = evt.detail.intersection
            if (!intersection) return
            
            // Calculate relative position (0 to 1)
            const parent = this.el.parentElement
            const parentBoundingBox = parent.getAttribute('geometry')
            const parentWidth = parentBoundingBox.width
            
            // Get local x position within the parent
            const localX = intersection.point.x - parent.object3D.position.x + parentWidth/2
            let ratio = localX / parentWidth
            ratio = Math.max(0, Math.min(1, ratio))
            
            // Calculate new value based on min/max
            const range = this.data.max - this.data.min
            const newValue = this.data.min + (ratio * range)
            
            // Update the value
            this.data.value = newValue
            this.updateSliderPosition()
            
            // Dispatch custom event with Pokemon ID and new value
            const event = new CustomEvent('scale-change', {
              detail: {
                pokemonId: this.data.pokemonId,
                value: newValue
              }
            })
            document.dispatchEvent(event)
          },
          
          onMouseUp: function() {
            this.isDragging = false
          },
          
          onMouseLeave: function() {
            this.isDragging = false
          },
          
          updateSliderPosition: function() {
            // Convert value to position
            const range = this.data.max - this.data.min
            const ratio = (this.data.value - this.data.min) / range
            
            // Position thumb
            const parent = this.el.parentElement
            const parentBoundingBox = parent.getAttribute('geometry')
            const parentWidth = parentBoundingBox.width
            
            const position = (ratio - 0.5) * parentWidth
            this.el.setAttribute('position', `${position} 0 0.02`)
          }
        })
      }
      
      // Register model-size-tracker component
      if (!window.AFRAME.components['model-size-tracker']) {
        window.AFRAME.registerComponent('model-size-tracker', {
          schema: {
            id: { type: 'string', default: '0' }
          },
          
          init: function() {
            this.el.addEventListener('model-loaded', this.onModelLoaded.bind(this))
          },
          
          onModelLoaded: function() {
            const id = this.data.id
            // Notify the React component that the model is loaded with its size
            document.dispatchEvent(new CustomEvent('model-size-loaded', {
              detail: { id, model: this.el }
            }))
          }
        })
      }
    }
    
    // Listen for scale change events from A-Frame
    const handleScaleChangeEvent = (event) => {
      const { pokemonId, value } = event.detail
      handleScaleChange(pokemonId, value)
    }
    
    // Listen for model size loaded events
    const handleModelSizeLoaded = (event) => {
      const { id, model } = event.detail
      handleModelLoaded(id, model)
    }
    
    document.addEventListener('scale-change', handleScaleChangeEvent)
    document.addEventListener('model-size-loaded', handleModelSizeLoaded)
    
    return () => {
      document.removeEventListener('scale-change', handleScaleChangeEvent)
      document.removeEventListener('model-size-loaded', handleModelSizeLoaded)
    }
  }, [scaleFactors, maxModelSize, autoScaleEnabled])

  if (loading) {
    return <div className="loading-container">Loading Pokemon data...</div>
  }

  // Calculate grid dimensions based on number of Pokemon
  const GRID_COLS = 10
  const GRID_SPACING = 15 // Increased spacing between models
  const GRID_WIDTH = GRID_COLS * GRID_SPACING
  
  // Create navigation buttons for different sections of the grid
  const gridRows = Math.ceil(pokemon.length / GRID_COLS)
  const navButtons = []
  
  for (let row = 0; row < gridRows; row += 2) { // Jump 2 rows at a time
    const startId = row * GRID_COLS + 1
    const endId = Math.min((row + 2) * GRID_COLS, pokemon.length)
    const z = row * GRID_SPACING
    
    navButtons.push(
      <button
        key={row}
        onClick={() => moveToPosition(GRID_WIDTH / 2, 1.6, z)}
        className="nav-button"
      >
        #{startId}-{endId}
      </button>
    )
  }

  return (
    <div className="debug-page">
      <div className="nav-panel">
        <h1>Pokemon Scale Debug</h1>
        
        <div className="size-controls">
          <div className="size-control-header">
            <label htmlFor="max-size-input">Max Model Size (m):</label>
            <input
              id="max-size-input"
              type="number"
              min="0.5"
              max="10"
              step="0.5"
              value={maxModelSize}
              onChange={(e) => updateMaxSize(e.target.value)}
            />
          </div>
          
          <div className="auto-scale-toggle">
            <label>
              <input
                type="checkbox"
                checked={autoScaleEnabled}
                onChange={toggleAutoScale}
              />
              Auto-Scale Large Models
            </label>
            <button 
              className="apply-btn"
              onClick={() => applyAutoScaling(maxModelSize)}
              disabled={!autoScaleEnabled}
            >
              Apply Size Limits
            </button>
          </div>
        </div>
        
        <div className="file-actions">
          <button 
            className="load-button"
            onClick={openFileSelector}
          >
            Load Scales File
          </button>
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={loadScalesFromFile}
            accept=".js"
            style={{ display: 'none' }}
          />
          
          {scaleFileMessage && (
            <div className="file-message">{scaleFileMessage}</div>
          )}
        </div>
        
        <div className="nav-buttons">
          {navButtons}
        </div>
        
        <button 
          className="generate-button"
          onClick={generateConfig}
        >
          Generate Config
        </button>
      </div>
      
      <div className="scene-container">
        <a-scene ref={sceneRef} embedded>
          {/* Camera with controls */}
          <a-entity position={`${viewPosition.x} ${viewPosition.y} ${viewPosition.z}`}>
            <a-camera look-controls="reverseMouseDrag: false" wasd-controls>
              <a-entity cursor="fuse: true; fuseTimeout: 500"
                      position="0 0 -1"
                      geometry="primitive: ring; radiusInner: 0.02; radiusOuter: 0.03"
                      material="color: #333; shader: flat"
                      animation__click="property: scale; startEvents: click; easing: easeInCubic; dur: 150; from: 0.1 0.1 0.1; to: 1 1 1"
                      animation__fusing="property: scale; startEvents: fusing; easing: easeInCubic; dur: 1500; from: 1 1 1; to: 0.1 0.1 0.1"
                      animation__mouseleave="property: scale; startEvents: mouseleave; easing: easeInCubic; dur: 500; to: 1 1 1"
                      raycaster="objects: .clickable; far: 20;"></a-entity>
            </a-camera>
          </a-entity>
          
          {/* Hand tracking controls */}
          <a-entity hand-tracking-controls="hand: left" pinch-detector="hand: left"></a-entity>
          <a-entity hand-tracking-controls="hand: right" pinch-detector="hand: right"></a-entity>
          
          {/* Standard VR controllers */}
          <a-entity oculus-touch-controls="hand: left" laser-controls="hand: left" raycaster="objects: .clickable; lineColor: #FF5555; lineOpacity: 0.5"></a-entity>
          <a-entity oculus-touch-controls="hand: right" laser-controls="hand: right" raycaster="objects: .clickable; lineColor: #5555FF; lineOpacity: 0.5"></a-entity>
          
          {/* Sky background */}
          <a-sky color="#87CEEB"></a-sky>
          
          {/* Add a floor */}
          <a-plane 
            position="0 0 0" 
            rotation="-90 0 0" 
            width="300" 
            height="460" 
            color="#7BC8A4" 
            shadow="receive: true">
          </a-plane>
          
          {/* Floor grid for better positioning reference */}
          <a-grid 
            position="0 0 0" 
            rotation="-90 0 0" 
            width="300" 
            height="460" 
            color="#666" 
            material="opacity: 0.3">
          </a-grid>
          
          {/* Ambient light */}
          <a-light type="ambient" color="#888"></a-light>
          <a-light type="directional" position="0 1 1" color="#FFF" intensity="0.8"></a-light>
          
          {/* Generate Config Button in VR */}
          <a-entity 
            position="3 3 -5" 
            geometry="primitive: box; width: 2; height: 0.5; depth: 0.1" 
            material="color: #3c5aa6"
            text="value: Generate Config; align: center; color: white; width: 4; zOffset: 0.06" 
            class="clickable"
            onClick={generateConfig}
            animation__mouseenter="property: components.material.material.color; type: color; from: #3c5aa6; to: #ffcb05; startEvents: mouseenter; dur: 200"
            animation__mouseleave="property: components.material.material.color; type: color; from: #ffcb05; to: #3c5aa6; startEvents: mouseleave; dur: 200">
          </a-entity>
          
          {/* Pokemon models grid layout */}
          <a-entity>
            {pokemon.map((p, index) => {
              // Calculate grid position (10 columns)
              const row = Math.floor(index / GRID_COLS)
              const col = index % GRID_COLS
              const x = col * GRID_SPACING
              const z = row * GRID_SPACING
              
              // Generate model path based on Pokemon ID
              const modelPath = `/models/${p.id}.glb`
              
              return (
                <a-entity key={p.id} position={`${x} 0 ${z}`} class="pokemon-model">
                  {/* Pokemon model */}
                  <a-entity
                    gltf-model={modelPath}
                    position="0 0 0"
                    scale={`${scaleFactors[p.id]} ${scaleFactors[p.id]} ${scaleFactors[p.id]}`}
                    model-error
                    model-loaded
                    model-size-tracker={`id: ${p.id}`}>
                  </a-entity>
                  
                  {/* Pokemon ID and name */}
                  <a-text
                    value={`#${p.id}: ${p.name}`}
                    align="center"
                    color="#333333"
                    position="0 2 0"
                    scale="1 1 1"
                    look-at="[camera]">
                  </a-text>
                  
                  {/* Scale value display */}
                  <a-text
                    value={scaleFactors[p.id]?.toFixed(2)}
                    align="center"
                    color="#333333"
                    position="0 1.6 0"
                    scale="0.8 0.8 0.8"
                    look-at="[camera]">
                  </a-text>
                  
                  {/* Scale slider */}
                  <a-entity
                    position="0 1.3 0"
                    rotation="0 0 0"
                    look-at="[camera]">
                    <a-entity
                      geometry="primitive: box; width: 2; height: 0.1; depth: 0.05"
                      material="color: #666666"
                      class="slider-track">
                      
                      {/* Slider thumb */}
                      <a-entity
                        geometry="primitive: box; width: 0.15; height: 0.3; depth: 0.1"
                        material="color: #ffcb05"
                        class="clickable slider-thumb"
                        pinch-slider={`min: 0.1; max: 5.0; value: ${scaleFactors[p.id]}; pokemonId: ${p.id}`}
                        hand-slider={`min: 0.1; max: 5.0; value: ${scaleFactors[p.id]}; pokemonId: ${p.id}; axis: x; slideSpeed: 0.5`}>
                      </a-entity>
                    </a-entity>
                  </a-entity>
                </a-entity>
              )
            })}
          </a-entity>
        </a-scene>
      </div>
    </div>
  )
}

export default ModelScaleDebug 