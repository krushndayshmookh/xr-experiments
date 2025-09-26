// Import A-Frame
import 'aframe';

const THREE = window.THREE

// Register custom components for VR
if (typeof window !== 'undefined') {
  // Custom A-Frame component for VR button interaction
  window.AFRAME.registerComponent('vr-button', {
    schema: {
      action: {type: 'string', default: ''},
      index: {type: 'number', default: -1}
    },
    init: function() {
      const el = this.el;
      const data = this.data;
      
      // Add event listener for click and pinch events
      el.addEventListener('click', function(e) {
        // Prevent event bubbling to avoid multiple clicks
        e.stopPropagation();
        e.preventDefault();
        
        // Dispatch a custom event that React can listen to
        const event = new CustomEvent('vr-button-click', {
          detail: { action: data.action, index: data.index }
        });
        document.dispatchEvent(event);
      });
    }
  });
  
  // Component to preload assets
  window.AFRAME.registerComponent('preload-assets', {
    init: function() {
      // Preload welcome image
      const img = new Image();
      img.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png";
    }
  });
  
  // Component to handle model loading errors
  window.AFRAME.registerComponent('model-error', {
    init: function() {
      const el = this.el;
      
      // Listen for model-error event
      el.addEventListener('model-error', function() {
        console.warn('Model failed to load, triggering fallback');
        // Dispatch a custom event that React can listen to
        const event = new CustomEvent('gltf-model-error', {
          detail: { el: el }
        });
        document.dispatchEvent(event);
      });
    }
  });
  
  // Component to track successful model loads
  window.AFRAME.registerComponent('model-loaded', {
    init: function() {
      const el = this.el;
      
      // Listen for model-loaded event
      el.addEventListener('model-loaded', function(evt) {
        const modelUrl = el.getAttribute('gltf-model');
        console.log(`Model successfully loaded: ${modelUrl}`);
      });
    }
  });

  // Hand tracking pinch detector
  window.AFRAME.registerComponent('pinch-detector', {
    schema: {
      hand: { type: 'string', default: 'right' }
    },
    
    init: function() {
      this.isPinching = false
      this.pinchStartPosition = new THREE.Vector3()
      this.currentPosition = new THREE.Vector3()
      
      // Event for other components to listen to
      this.pinchStartEvent = new CustomEvent('pinch-start', { detail: { hand: this.data.hand } })
      this.pinchMoveEvent = new CustomEvent('pinch-move', { detail: { hand: this.data.hand, delta: new THREE.Vector3() } })
      this.pinchEndEvent = new CustomEvent('pinch-end', { detail: { hand: this.data.hand } })
    },
    
    tick: function() {
      const hand = this.el.components['hand-tracking-controls']
      if (!hand || !hand.gesture) return
      
      const isPinchingNow = hand.gesture === 'pinch' || hand.gesture === 'point' || hand.gesture === 'thumb'
      
      // Get hand position
      this.el.object3D.getWorldPosition(this.currentPosition)
      
      // Detect pinch start
      if (isPinchingNow && !this.isPinching) {
        this.isPinching = true
        this.pinchStartPosition.copy(this.currentPosition)
        
        // Dispatch pinch start event
        this.pinchStartEvent.detail.position = this.pinchStartPosition
        this.el.emit('pinch-start', this.pinchStartEvent.detail)
        document.dispatchEvent(new CustomEvent('pinch-start', { detail: this.pinchStartEvent.detail }))
      }
      
      // Detect pinch move
      if (isPinchingNow && this.isPinching) {
        const delta = new THREE.Vector3().subVectors(this.currentPosition, this.pinchStartPosition)
        
        // Dispatch pinch move event
        this.pinchMoveEvent.detail.position = this.currentPosition
        this.pinchMoveEvent.detail.delta = delta
        this.el.emit('pinch-move', this.pinchMoveEvent.detail)
        document.dispatchEvent(new CustomEvent('pinch-move', { detail: this.pinchMoveEvent.detail }))
      }
      
      // Detect pinch end
      if (!isPinchingNow && this.isPinching) {
        this.isPinching = false
        
        // Dispatch pinch end event
        this.pinchEndEvent.detail.position = this.currentPosition
        this.el.emit('pinch-end', this.pinchEndEvent.detail)
        document.dispatchEvent(new CustomEvent('pinch-end', { detail: this.pinchEndEvent.detail }))
      }
    }
  });
  
  // Hand tracking slider component
  window.AFRAME.registerComponent('hand-slider', {
    schema: {
      min: { type: 'number', default: 0.1 },
      max: { type: 'number', default: 5.0 },
      value: { type: 'number', default: 1.0 },
      pokemonId: { type: 'number', default: 0 },
      axis: { type: 'string', default: 'x' },
      slideSpeed: { type: 'number', default: 0.01 }
    },
    
    init: function() {
      this.isSliding = false
      this.initialValue = this.data.value
      this.currentValue = this.data.value
      this.startPosition = new THREE.Vector3()
      
      // Listen for pinch events
      this.onPinchStart = this.onPinchStart.bind(this)
      this.onPinchMove = this.onPinchMove.bind(this)
      this.onPinchEnd = this.onPinchEnd.bind(this)
      
      document.addEventListener('pinch-start', this.onPinchStart)
      document.addEventListener('pinch-move', this.onPinchMove)
      document.addEventListener('pinch-end', this.onPinchEnd)
      
      // Update the slider position initially
      this.updateSliderPosition()
    },
    
    remove: function() {
      document.removeEventListener('pinch-start', this.onPinchStart)
      document.removeEventListener('pinch-move', this.onPinchMove)
      document.removeEventListener('pinch-end', this.onPinchEnd)
    },
    
    onPinchStart: function(event) {
      // Check if the pinch is close to this slider
      const worldPosition = new THREE.Vector3()
      this.el.object3D.getWorldPosition(worldPosition)
      
      const distance = worldPosition.distanceTo(event.detail.position)
      
      if (distance < 0.3) { // Activate if pinch is within 30cm
        this.isSliding = true
        this.startPosition.copy(event.detail.position)
        this.initialValue = this.data.value
        
        // Highlight the slider
        this.el.setAttribute('material', 'color', '#ff0000')
      }
    },
    
    onPinchMove: function(event) {
      if (!this.isSliding) return
      
      // Calculate the delta along the specified axis
      const delta = event.detail.delta[this.data.axis] * this.data.slideSpeed
      
      // Update the value based on the delta
      this.currentValue = Math.max(
        this.data.min, 
        Math.min(this.data.max, this.initialValue + delta)
      )
      
      // Update the component data
      this.data.value = this.currentValue
      
      // Update the slider visual position
      this.updateSliderPosition()
      
      // Dispatch value change event
      const changeEvent = new CustomEvent('scale-change', {
        detail: {
          pokemonId: this.data.pokemonId,
          value: this.currentValue
        }
      })
      document.dispatchEvent(changeEvent)
    },
    
    onPinchEnd: function() {
      if (this.isSliding) {
        this.isSliding = false
        
        // Remove highlight
        this.el.setAttribute('material', 'color', '#ffcb05')
      }
    },
    
    updateSliderPosition: function() {
      // Calculate position based on min/max range and current value
      const range = this.data.max - this.data.min
      const ratio = (this.data.value - this.data.min) / range
      
      // Position the slider thumb along the track
      const parent = this.el.parentNode
      if (parent) {
        const width = parent.getAttribute('geometry').width
        const newPos = (ratio - 0.5) * width
        
        // Set the position
        const currentPosition = this.el.getAttribute('position')
        currentPosition[this.data.axis] = newPos
        this.el.setAttribute('position', currentPosition)
      }
    },
    
    tick: function() {
      if (this.data.value !== this.currentValue) {
        this.currentValue = this.data.value
        this.updateSliderPosition()
      }
    }
  });
} 

// Export components to be used in the app
export default {} 