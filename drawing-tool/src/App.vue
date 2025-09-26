<template>
  <div id="app">
    <a-scene>
      <!-- Camera and hands -->
      <a-entity position="0 0 0">
        <a-entity camera look-controls position="0 1.6 0"></a-entity>
        
        <!-- Hands -->
        <a-entity id="leftHand" hand-tracking-controls="hand: left;" visible="true"></a-entity>
        <a-entity id="rightHand" hand-tracking-controls="hand: right;" visible="true">
          <a-entity id="brush" 
            position="0 0 0" 
            raycaster="objects: .interactive; far: 20; showLine: true; lineColor: #FF0000; lineOpacity: 1" 
            line="color: red; opacity: 1; width: 0.005">
          </a-entity>
        </a-entity>
      </a-entity>
      
      <!-- Floor grid -->
      <a-grid position="0 0 0" rotation="-90 0 0" width="10" height="10" color="#CCCCCC" grid="spacingX: 1; spacingY: 1; size: 10"></a-grid>
      
      <!-- Drawing canvas -->
      <a-plane 
        id="canvas" 
        position="0 1.5 -1.2" 
        width="3" 
        height="3" 
        color="white" 
        class="interactive"
        material="shader: flat; side: double; transparent: true; opacity: 0.9">
      </a-plane>
      
      <!-- Drawing container -->
      <a-entity id="drawings" position="0 1.5 -1.19"></a-entity>
      
      <!-- Color palette -->
      <a-circle id="black" position="-1 0.8 -1.1" radius="0.1" color="black" class="interactive color"></a-circle>
      <a-circle id="red" position="-0.5 0.8 -1.1" radius="0.1" color="red" class="interactive color"></a-circle>
      <a-circle id="yellow" position="0 0.8 -1.1" radius="0.1" color="yellow" class="interactive color"></a-circle>
      <a-circle id="green" position="0.5 0.8 -1.1" radius="0.1" color="green" class="interactive color"></a-circle>
      <a-circle id="blue" position="1 0.8 -1.1" radius="0.1" color="blue" class="interactive color"></a-circle>
      
      <!-- Clear button -->
      <a-entity id="clearButton" position="1.5 0.8 -1.1" class="interactive">
        <a-box width="0.3" height="0.1" depth="0.05" color="#333333"></a-box>
        <a-text value="Clear" position="0 0 0.03" color="white" align="center" width="0.8"></a-text>
      </a-entity>
      
      <!-- Status text -->
      <a-text id="status" value="Ready" position="0 2.0 -1.2" color="white" align="center" width="2"></a-text>
      <a-text id="debug" value="" position="0 1.9 -1.2" color="white" align="center" width="2" scale="0.5 0.5 0.5"></a-text>
    </a-scene>
  </div>
</template>

<script>
export default {
  name: 'App',
  data() {
    return {
      currentColor: 'red',
      isDrawing: false,
      currentLine: null,
      allPoints: [],
      currentStrokePoints: [],
      lineCount: 0,
      brushPosition: new THREE.Vector3()
    }
  },
  mounted() {
    this.setupApp();
  },
  methods: {
    setupApp() {
      // Wait for the scene to load
      const scene = document.querySelector('a-scene');
      if (scene.hasLoaded) {
        this.initDrawing();
      } else {
        scene.addEventListener('loaded', this.initDrawing);
      }
    },
    
    initDrawing() {
      console.log('Setting up drawing system');
      
      // Get elements
      this.brush = document.getElementById('brush');
      this.canvas = document.getElementById('canvas');
      this.rightHand = document.getElementById('rightHand');
      this.statusText = document.getElementById('status');
      this.debugText = document.getElementById('debug');
      this.drawingsContainer = document.getElementById('drawings');
      this.clearButton = document.getElementById('clearButton');
      
      // Setup color selection
      document.querySelectorAll('.color').forEach(colorEl => {
        colorEl.addEventListener('raycaster-intersected', () => {
          this.statusText.setAttribute('value', `Color: ${colorEl.id}`);
        });
        
        colorEl.addEventListener('click', () => {
          this.changeColor(colorEl.id);
        });
      });
      
      // Setup clear button
      this.clearButton.addEventListener('click', () => {
        this.clearDrawings();
      });
      
      // Setup canvas interactions
      this.canvas.addEventListener('raycaster-intersected', () => {
        this.statusText.setAttribute('value', 'Canvas: Ready to draw');
      });
      
      this.canvas.addEventListener('raycaster-intersected-cleared', () => {
        this.statusText.setAttribute('value', 'Ready');
      });
      
      // Handle pinch events for drawing
      this.rightHand.addEventListener('pinchstarted', this.onPinchStart);
      this.rightHand.addEventListener('pinchended', this.onPinchEnd);
      
      // Enable continuous updating
      scene.addEventListener('tick', this.onTick);
      
      // Set initial color
      this.changeColor('red');
      this.statusText.setAttribute('value', 'Drawing system ready!');
    },
    
    onPinchStart(event) {
      console.log('Pinch started');
      
      // Get the raycaster component
      const raycaster = this.brush.components.raycaster;
      
      // Check if we're pointing at the canvas
      if (raycaster.intersectedEls.includes(this.canvas)) {
        console.log('Starting drawing on canvas');
        this.isDrawing = true;
        this.currentStrokePoints = [];
        
        // Get intersection point
        const intersection = raycaster.getIntersection(this.canvas);
        if (intersection) {
          this.startNewLine(intersection.point);
        }
      } 
      // Check if we're pointing at a color
      else if (raycaster.intersectedEls.some(el => el.classList.contains('color'))) {
        const colorEl = raycaster.intersectedEls.find(el => el.classList.contains('color'));
        this.changeColor(colorEl.id);
      }
      // Check if we're pointing at the clear button
      else if (raycaster.intersectedEls.includes(this.clearButton)) {
        this.clearDrawings();
      }
    },
    
    onPinchEnd() {
      console.log('Pinch ended');
      if (this.isDrawing) {
        this.finishLine();
      }
      this.isDrawing = false;
    },
    
    onTick() {
      if (!this.isDrawing) return;
      
      // Get the raycaster component
      const raycaster = this.brush.components.raycaster;
      
      // Update only if we're still pointing at the canvas
      if (raycaster.intersectedEls.includes(this.canvas)) {
        const intersection = raycaster.getIntersection(this.canvas);
        if (intersection) {
          this.updateLine(intersection.point);
        }
      }
    },
    
    startNewLine(point) {
      this.lineCount++;
      console.log(`Starting line #${this.lineCount}`);
      
      // Create a new line entity with a single point
      this.currentLine = document.createElement('a-entity');
      this.currentLine.id = `line-${this.lineCount}`;
      this.currentStrokePoints = [point];
      
      // Create a visual marker at the first point
      const dot = document.createElement('a-sphere');
      dot.setAttribute('position', point);
      dot.setAttribute('radius', '0.01');
      dot.setAttribute('color', this.currentColor);
      dot.setAttribute('shader', 'flat');
      
      this.drawingsContainer.appendChild(this.currentLine);
      this.drawingsContainer.appendChild(dot);
      
      this.debugText.setAttribute('value', `Started line #${this.lineCount}`);
    },
    
    updateLine(point) {
      if (!this.currentLine || this.currentStrokePoints.length === 0) return;
      
      // Check if the point has moved enough
      const lastPoint = this.currentStrokePoints[this.currentStrokePoints.length - 1];
      const dx = point.x - lastPoint.x;
      const dy = point.y - lastPoint.y;
      const dz = point.z - lastPoint.z;
      const distance = Math.sqrt(dx*dx + dy*dy + dz*dz);
      
      // Only add points if we've moved enough
      if (distance > 0.01) {
        // Add the new point
        this.currentStrokePoints.push(point);
        const pointCount = this.currentStrokePoints.length;
        
        // Create a new segment entity
        const segment = document.createElement('a-entity');
        segment.id = `segment-${this.lineCount}-${pointCount}`;
        
        // Set the line properties
        segment.setAttribute('line', {
          start: lastPoint,
          end: point,
          color: this.currentColor,
          opacity: 1,
          width: 0.01
        });
        
        // Add the segment to the current line
        this.currentLine.appendChild(segment);
        
        // Add a dot at the new point
        const dot = document.createElement('a-sphere');
        dot.setAttribute('position', point);
        dot.setAttribute('radius', '0.005');
        dot.setAttribute('color', this.currentColor);
        dot.setAttribute('shader', 'flat');
        this.drawingsContainer.appendChild(dot);
        
        this.debugText.setAttribute('value', `Drawing line, points: ${pointCount}`);
      }
    },
    
    finishLine() {
      console.log(`Finished line #${this.lineCount} with ${this.currentStrokePoints.length} points`);
      this.allPoints = this.allPoints.concat(this.currentStrokePoints);
      this.currentLine = null;
      this.debugText.setAttribute('value', `Finished drawing. Total points: ${this.allPoints.length}`);
    },
    
    changeColor(color) {
      console.log('Changing color to:', color);
      this.currentColor = color;
      
      // Update the laser color
      if (this.brush) {
        this.brush.setAttribute('raycaster', 'lineColor', color);
        this.brush.setAttribute('line', 'color', color);
      }
      
      this.statusText.setAttribute('value', `Color changed to: ${color}`);
    },
    
    clearDrawings() {
      console.log('Clearing all drawings');
      
      // Remove all children from drawings container
      while (this.drawingsContainer.firstChild) {
        this.drawingsContainer.removeChild(this.drawingsContainer.firstChild);
      }
      
      // Reset all tracking variables
      this.allPoints = [];
      this.currentStrokePoints = [];
      this.currentLine = null;
      this.lineCount = 0;
      
      this.statusText.setAttribute('value', 'All drawings cleared');
    }
  },
  beforeUnmount() {
    // Clean up event listeners
    if (this.rightHand) {
      this.rightHand.removeEventListener('pinchstarted', this.onPinchStart);
      this.rightHand.removeEventListener('pinchended', this.onPinchEnd);
    }
    
    const scene = document.querySelector('a-scene');
    if (scene) {
      scene.removeEventListener('tick', this.onTick);
    }
  }
}
</script>

<style>
body {
  margin: 0;
  overflow: hidden;
}
</style>
