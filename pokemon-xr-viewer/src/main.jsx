import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import App from './App.jsx'
import ModelScaleDebug from './components/ModelScaleDebug.jsx'
import './index.css'

// Navigation component
const Navigation = () => (
  <nav style={{ padding: '10px', background: '#f0f0f0' }}>
    <Link to="/" style={{ marginRight: '20px' }}>Pokemon XR Viewer</Link>
    <Link to="/debug">Model Scale Debug</Link>
  </nav>
)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Navigation />
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/debug" element={<ModelScaleDebug />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
