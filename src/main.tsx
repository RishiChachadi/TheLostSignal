import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import './style.css'

const root = createRoot(document.getElementById('root')!)
if (import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'singularity') {
  void import('./game/worlds/singularity/Preview').then(({ Preview }) => root.render(<Preview />))
} else if (import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'anomaly') {
  void import('./game/worlds/anomaly/Preview').then(({ Preview }) => root.render(<Preview />))
} else root.render(<App />)
