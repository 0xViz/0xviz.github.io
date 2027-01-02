import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startLiveFavicon } from './liveFavicon'
import { loadTheme, applyTheme } from './themeStorage'
import { keepDamagedData, reloadAfterRestoreElsewhere } from './lib/appBackup'
import { TooltipProvider } from '@/components/ui/tooltip'

reloadAfterRestoreElsewhere()
const damagedAtStart = keepDamagedData(localStorage)
applyTheme(loadTheme())

createRoot(document.getElementById('root')!).render(
  <TooltipProvider>
    <App damagedAtStart={damagedAtStart} />
  </TooltipProvider>,
)

startLiveFavicon()
