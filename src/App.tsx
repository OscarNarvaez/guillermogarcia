import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { MAIN_CONTENT_ID, SkipLink } from '@/components/layout/SkipLink'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'
import { Hero } from '@/components/sections/Hero'
import { Propuestas } from '@/components/sections/Propuestas'
import { QuienSoy } from '@/components/sections/QuienSoy'
import { Section } from '@/components/ui/Section'
import { sections } from '@/content/sections'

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
        {/* Esqueletos (Fase 4): ancla real y `<h2>` desde src/content/, para que la navegación funcione ya. */}
        <Section section={sections.comoVotar} surface="dark900" />
        <Section section={sections.prensa} surface="light" />
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  )
}
