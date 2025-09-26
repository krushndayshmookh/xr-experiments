import { useState, useEffect } from 'react'
import './utils/vr-components' // Import VR components with proper A-Frame initialization
import './App.css'
import PokemonModel from './components/PokemonModel'
import { fetchAllPokemon, fetchPokemonDetails } from './utils/api'

function App() {
  const [pokemon, setPokemon] = useState([])
  const [currentPokemon, setCurrentPokemon] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [modelScale, setModelScale] = useState(1.0)

  useEffect(() => {
    const loadPokemon = async () => {
      try {
        const pokemonList = await fetchAllPokemon()
        setPokemon(pokemonList)
        if (pokemonList.length > 0) {
          loadPokemonDetails(pokemonList[0].url)
          setCurrentIndex(0)
        }
      } catch (error) {
        console.error('Error loading Pokemon:', error)
      }
    }

    loadPokemon()
  }, [])

  // Handle VR button clicks
  useEffect(() => {
    const handleVRButtonClick = (event) => {
      const { action } = event.detail
      
      if (action === 'next') {
        navigatePokemon(1)
      } else if (action === 'prev') {
        navigatePokemon(-1)
      } else if (action === 'scale-up') {
        setModelScale(prev => Math.min(prev + 0.1, 2.0))
      } else if (action === 'scale-down') {
        setModelScale(prev => Math.max(prev - 0.1, 0.5))
      }
    }

    document.addEventListener('vr-button-click', handleVRButtonClick)
    return () => document.removeEventListener('vr-button-click', handleVRButtonClick)
  }, [pokemon, currentIndex])

  const loadPokemonDetails = async (url) => {
    setLoading(true)
    try {
      const pokemonData = await fetchPokemonDetails(url)
      setCurrentPokemon(pokemonData)
      setLoading(false)
    } catch (error) {
      console.error('Error loading Pokemon details:', error)
      setLoading(false)
    }
  }

  const handlePokemonSelect = (url, index) => {
    loadPokemonDetails(url)
    setCurrentIndex(index)
  }

  const navigatePokemon = (direction) => {
    if (!pokemon.length) return
    
    let newIndex = currentIndex + direction
    
    // Loop around if we reach the end
    if (newIndex < 0) newIndex = pokemon.length - 1
    if (newIndex >= pokemon.length) newIndex = 0
    
    loadPokemonDetails(pokemon[newIndex].url)
    setCurrentIndex(newIndex)
  }

  return (
    <div className="app">
      <div className="sidebar">
        <h1>Pokemon XR Viewer</h1>
        <div className="pokemon-list">
          {pokemon.map((p, index) => (
            <button 
              key={index} 
              onClick={() => handlePokemonSelect(p.url, index)}
              className={currentPokemon && p.name === currentPokemon.name ? 'active' : ''}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
      
      <div className="vr-container">
        <a-scene embedded vr-mode-ui="enabled: true" background="color: #AAAAAA" preload-assets>
          {/* Cursor for desktop interaction */}
          <a-entity cursor="rayOrigin: mouse; fuse: false"
                    raycaster="objects: .clickable"></a-entity>
          
          {/* Sky background */}
          <a-sky color="#87CEEB"></a-sky>
          
          {/* Add a floor */}
          <a-plane 
            position="0 0 0" 
            rotation="-90 0 0" 
            width="30" 
            height="30" 
            color="#7BC8A4" 
            shadow="receive: true">
          </a-plane>
          
          {/* Floor grid for better positioning reference */}
          <a-grid 
            position="0 0 0" 
            rotation="-90 0 0" 
            width="30" 
            height="30" 
            color="#666" 
            material="opacity: 0.3"
          ></a-grid>
          
          {/* Height marker at eye level */}
          <a-entity position="0 1.6 -2">
            <a-box width="0.05" height="0.05" depth="0.05" color="red"></a-box>
            <a-text value="Eye Level (1.6m)" align="center" color="#333" position="0.3 0 0" scale="0.5 0.5 0.5"></a-text>
          </a-entity>
          
          {/* Origin marker */}
          <a-entity position="0 0 0">
            <a-box width="0.1" height="0.1" depth="0.1" color="blue"></a-box>
            <a-text value="Origin (0,0,0)" align="center" color="#333" position="0.3 0.2 0" scale="0.5 0.5 0.5"></a-text>
          </a-entity>
          
          {/* Direction indicator */}
          <a-entity position="0 0 -2">
            <a-box width="0.1" height="0.1" depth="0.1" color="green"></a-box>
            <a-text value="Forward (-Z)" align="center" color="#333" position="0.3 0.2 0" scale="0.5 0.5 0.5"></a-text>
          </a-entity>
          
          {/* Camera with controls */}
          <a-entity position="0 0 0">
            <a-camera look-controls="reverseMouseDrag: false" wasd-controls position="0 1.6 0">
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
          
          {/* Built-in controllers for VR */}
          <a-entity oculus-touch-controls="hand: left" laser-controls="hand: left" raycaster="objects: .clickable; far: 20; lineColor: #FF5555; lineOpacity: 0.5"></a-entity>
          <a-entity oculus-touch-controls="hand: right" laser-controls="hand: right" raycaster="objects: .clickable; far: 20; lineColor: #5555FF; lineOpacity: 0.5"></a-entity>
          
          {/* Content display area */}
          {!currentPokemon ? (
            <a-entity position="0 1.6 -3">
              <a-text 
                value="Pokemon XR Viewer" 
                align="center" 
                color="#333333" 
                position="0 0.6 0" 
                scale="1.5 1.5 1.5">
              </a-text>
              <a-text 
                value="Select a Pokemon from the list to begin" 
                align="center" 
                color="#333333"
                position="0 0.3 0"
                scale="0.7 0.7 0.7">
              </a-text>
              <a-box
                color="#ffcb05"
                width="1.5"
                height="1.5"
                depth="0.1"
                material="opacity: 0.7"
                animation="property: rotation; to: 0 360 0; dur: 10000; easing: linear; loop: true">
                <a-image 
                  src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png"
                  width="1"
                  height="1"
                  position="0 0 0.06">
                </a-image>
              </a-box>
            </a-entity>
          ) : loading ? (
            <a-entity 
              position="0 1.5 -2" 
              text="value: Loading...; align: center; width: 4; color: #333333"
              scale="1.5 1.5 1.5">
            </a-entity>
          ) : (
            <PokemonModel pokemon={currentPokemon} userScale={modelScale} />
          )}
          
          {/* VR navigation controls - only show if Pokemon is selected */}
          {currentPokemon && (
            <a-entity position="0 1.0 -2">
              {/* Previous Button */}
              <a-entity
                position="-1 0 0"
                geometry="primitive: box; width: 0.5; height: 0.2; depth: 0.1"
                material="color: #3c5aa6"
                text="value: Previous; align: center; color: #ffffff; width: 1.5; zOffset: 0.06"
                class="clickable"
                vr-button="action: prev"
                animation__mouseenter="property: components.material.material.color; type: color; from: #3c5aa6; to: #ffcb05; startEvents: mouseenter; dur: 200"
                animation__mouseleave="property: components.material.material.color; type: color; from: #ffcb05; to: #3c5aa6; startEvents: mouseleave; dur: 200"
              ></a-entity>
              
              {/* Next Button */}
              <a-entity
                position="1 0 0"
                geometry="primitive: box; width: 0.5; height: 0.2; depth: 0.1"
                material="color: #3c5aa6"
                text="value: Next; align: center; color: #ffffff; width: 1.5; zOffset: 0.06"
                class="clickable"
                vr-button="action: next"
                animation__mouseenter="property: components.material.material.color; type: color; from: #3c5aa6; to: #ffcb05; startEvents: mouseenter; dur: 200"
                animation__mouseleave="property: components.material.material.color; type: color; from: #ffcb05; to: #3c5aa6; startEvents: mouseleave; dur: 200"
              ></a-entity>
            </a-entity>
          )}
          
          {/* Pokemon counter display - only show if Pokemon is selected */}
          {currentPokemon && (
            <a-entity
              position="0 1.2 -2"
              text={`value: ${currentIndex + 1} / ${pokemon.length}; align: center; color: #333333; width: 2`}
            ></a-entity>
          )}
          
          {/* Navigation and controls */}
          {currentPokemon && (
            <a-entity position="-1.8 1.0 -2">
              <a-text 
                value="Scale:"
                align="right"
                color="#333333"
                position="-0.1 0 0"
                scale="0.5 0.5 0.5">
              </a-text>
              
              {/* Scale Down Button */}
              <a-entity
                position="-0.4 0 0"
                geometry="primitive: box; width: 0.15; height: 0.15; depth: 0.05"
                material="color: #3c5aa6"
                text="value: -; align: center; color: #ffffff; width: 3; zOffset: 0.03"
                class="clickable"
                vr-button="action: scale-down"
                animation__mouseenter="property: components.material.material.color; type: color; from: #3c5aa6; to: #ffcb05; startEvents: mouseenter; dur: 200"
                animation__mouseleave="property: components.material.material.color; type: color; from: #ffcb05; to: #3c5aa6; startEvents: mouseleave; dur: 200"
              ></a-entity>
              
              {/* Scale Value */}
              <a-text 
                value={modelScale.toFixed(1)}
                align="center"
                color="#333333"
                position="-0.2 0 0"
                scale="0.5 0.5 0.5">
              </a-text>
              
              {/* Scale Up Button */}
              <a-entity
                position="0 0 0"
                geometry="primitive: box; width: 0.15; height: 0.15; depth: 0.05"
                material="color: #3c5aa6"
                text="value: +; align: center; color: #ffffff; width: 3; zOffset: 0.03"
                class="clickable"
                vr-button="action: scale-up"
                animation__mouseenter="property: components.material.material.color; type: color; from: #3c5aa6; to: #ffcb05; startEvents: mouseenter; dur: 200"
                animation__mouseleave="property: components.material.material.color; type: color; from: #ffcb05; to: #3c5aa6; startEvents: mouseleave; dur: 200"
              ></a-entity>
            </a-entity>
          )}
          
          {/* Ambient light */}
          <a-light type="ambient" color="#888"></a-light>
          <a-light type="directional" position="0 1 1" color="#FFF" intensity="0.8"></a-light>
          
          {/* Enter VR button info */}
          <a-entity 
            text="value: Enter VR on Meta Quest →; align: center; color: #333333" 
            position="0 0.7 -2" 
            scale="2 2 2"
          ></a-entity>
        </a-scene>
      </div>
    </div>
  )
}

export default App
