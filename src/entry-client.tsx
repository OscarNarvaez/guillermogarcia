import '@/index.css'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from '@/App'

const container = document.getElementById('root')
if (!container) {
  throw new Error('index.html no tiene el contenedor #root')
}

// Desactiva la red de seguridad del script en línea de index.html (quita la clase `js` a los 4 s si
// la aplicación no ha arrancado). docs/wiki/02-arquitectura.md#contenido-visible-sin-js
document.documentElement.setAttribute('data-hydrated', '')

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// En el build, #root trae el HTML prerenderizado (un elemento) y se hidrata. En `pnpm dev` solo contiene
// el comentario <!--app-html--> (un nodo, pero no un elemento), así que se renderiza desde cero.
if (container.firstElementChild) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
