import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { applyTheme, loadLocalTheme } from './theme.js'

applyTheme(loadLocalTheme()) // no flash of default colours on load

ReactDOM.createRoot(document.getElementById('root')).render(<App />)
