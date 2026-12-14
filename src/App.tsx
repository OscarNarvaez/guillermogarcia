import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { MAIN_CONTENT_ID, SkipLink } from '@/components/layout/SkipLink'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'
import { ComoVotar } from '@/components/sections/ComoVotar'
import { Hero } from '@/components/sections/Hero'
import { Propuestas } from '@/components/sections/Propuestas'
import { QuienSoy } from '@/components/sections/QuienSoy'
import { SalaPrensa } from '@/components/sections/SalaPrensa'

/** Estructura de la página (03-secciones): SkipLink, Navbar, `<main>` con las secciones, Footer y WhatsApp. */
export default function App() {
  return (
    <>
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
