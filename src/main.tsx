import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/app.css'
import { initDB } from './data/db'
import './services'
import { DivisionProvider } from './shell/division'
import { Shell } from './shell/Shell'
import { useRoute } from './lib/router'

initDB()
const PublicSite = lazy(() => import('./public/PublicSite'))
function Root() {
  const route = useRoute()
  if (route.parts[0] === 'site') return <Suspense fallback={null}><PublicSite parts={route.parts.slice(1)} query={route.query} /></Suspense>
  return <DivisionProvider><Shell /></DivisionProvider>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)
