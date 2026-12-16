import type { ReactNode } from 'react'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { MAIN_CONTENT_ID, SkipLink } from '@/components/layout/SkipLink'
import { VolcanoIntro } from '@/components/layout/VolcanoIntro'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'
import { ComoVotar } from '@/components/sections/ComoVotar'
import { Hero } from '@/components/sections/Hero'
import { Propuestas } from '@/components/sections/Propuestas'
import { QuienSoy } from '@/components/sections/QuienSoy'
import { SalaPrensa } from '@/components/sections/SalaPrensa'
import type { PageId } from '@/lib/pages'

interface AppProps {
  /** Página que se renderiza (02-arquitectura, «Páginas»). Por defecto, la de inicio. */
  page?: PageId
  /**
   * Contenido de una subpágina (`<Trayectoria/>`, `<Gestion/>`). No se importa aquí: entry-client.tsx lo pide con
   * `import()` solo en su página, para que no sume al JS inicial del inicio (D-5).
   */
  children?: ReactNode
}

/**
 * Estructura de cada página (03-secciones): pantalla de carga (intro del volcán, solo en el inicio, una vez por
 * sesión y solo con la clase `intro` en `<html>`), SkipLink, Navbar, `<main>` con las secciones del inicio o el
 * contenido de la subpágina, Footer y WhatsApp. La intro va primero: mientras está, el resto es inerte y su botón
 * «Saltar» es lo primero enfocable. En las subpáginas, la navbar y el footer enlazan a las secciones del inicio
 * (`./#quien-soy`…).
 */
export default function App({ page = 'inicio', children }: AppProps) {
  const home = page === 'inicio'
  return (
    <>
      {home && <VolcanoIntro />}
      <SkipLink />
      <Navbar page={page} />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
        {home ? (
          <>
            <Hero />
            <QuienSoy />
            <Propuestas />
            <ComoVotar />
            <SalaPrensa />
          </>
        ) : (
          children
        )}
      </main>
      <Footer page={page} />
      <WhatsAppButton />
    </>
  )
}
