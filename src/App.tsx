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

/**
 * Estructura de la página (03-secciones): pantalla de carga (intro del volcán, solo una vez por sesión y solo
 * con la clase `intro` en `<html>`), SkipLink, Navbar, `<main>` con las secciones, Footer y WhatsApp. La intro va
 * primero: mientras está, el resto es inerte y su botón «Saltar» es lo primero enfocable.
 */
export default function App() {
  return (
    <>
      <VolcanoIntro />
      <SkipLink />
      <Navbar />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
        <Hero />
        <QuienSoy />
        <Propuestas />
        <ComoVotar />
        <SalaPrensa />
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  )
}
