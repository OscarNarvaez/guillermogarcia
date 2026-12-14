import type { ReactNode } from 'react'
import { PlayIcon } from '@/components/ui/icons'
import { LazyVideo } from '@/components/ui/LazyVideo'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { comoVotar } from '@/content/comoVotar'
import { sections } from '@/content/sections'
import { ui } from '@/content/ui'
import { resolvePending } from '@/lib/pending'

/** Pantalla del teléfono mientras no hay video (proporción vertical típica de un video para móvil). */
const PHONE_SCREEN_RATIO = 'aspect-[9/16]'

/**
 * Marco de teléfono (Gustavo `styles.css:722-780`, `.phone-video-card` y `.phone-frame`) con la paleta:
 * carcasa `ggr-950` con borde `white/15`, pantalla redondeada y el altavoz como una barra `white/35`.
 * La sombra es `black` con transparencia (01-marca).
 */
function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[2rem] border border-white/15 bg-ggr-950 p-2 shadow-[0_24px_48px_-16px_color-mix(in_oklab,var(--color-black)_55%,transparent)]">
      <div className="relative overflow-hidden rounded-[1.5rem] bg-ggr-950">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-1/2 z-10 h-1.5 w-14 -translate-x-1/2 rounded-full bg-white/35"
        />
        {children}
      </div>
    </div>
  )
}

/** Marcador del video en desarrollo (política de pendientes de 02): «Video próximamente» + «Pendiente». */
function PendingVideo({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={`${comoVotar.videoTitle} (${label})`}
      className={`placeholder-tone-1 grid ${PHONE_SCREEN_RATIO} w-full place-items-center px-4 text-center text-white`}
    >
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-14 place-items-center rounded-full bg-gold/90 text-ggr-950">
          <PlayIcon className="ml-1 size-6" />
        </span>
        <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-white/80 uppercase">
          {ui.videoComingSoon}
        </p>
        <p className="rounded-full bg-black/40 px-3 py-1 text-xs font-bold tracking-wider uppercase">
          {label}
        </p>
      </div>
    </div>
  )
}

/**
 * ¿Cómo votar? (`#como-votar`, `ggr-900`, `surface-dark`), como Gustavo (`index.html:286-301`,
 * `styles.css:691-780`): imagen del tarjetón y, superpuesto, el video guía en un marco de teléfono.
 * - Móvil: tarjetón arriba y teléfono centrado debajo, montado sobre su borde inferior.
 * - Desde `md`: teléfono a la izquierda, superpuesto al tarjetón (Gustavo lo desplaza con `translate`).
 * - El video se carga en diferido (`LazyVideo`, 05 regla 4). Mientras `comoVotar.video` sea `null`, el
 *   teléfono no se publica en producción y en desarrollo muestra «Pendiente» (I-14).
 * - Entrada única con AnimatedContent (`Reveal`, 04).
 */
export function ComoVotar() {
  const video = resolvePending(comoVotar.video)
  return (
    <Section section={sections.comoVotar} surface="dark900" align="center" intro={comoVotar.intro}>
      <Reveal className="mt-12">
        <div className="mx-auto flex max-w-4xl flex-col items-center md:flex-row-reverse md:items-center">
          <div className="w-full overflow-hidden rounded-2xl border-4 border-gold shadow-[0_24px_60px_-20px_color-mix(in_oklab,var(--color-black)_60%,transparent)]">
            <PlaceholderMedia
              image={comoVotar.ballot.image}
              title={comoVotar.ballot.title}
              tone={2}
            />
          </div>
          {video.status !== 'hidden' && (
            <div
              data-phone=""
              className="relative z-10 -mt-8 w-[min(58vw,14rem)] shrink-0 md:mt-0 md:-mr-24 md:w-[clamp(11rem,22vw,15rem)]"
            >
              <PhoneFrame>
                {video.status === 'ready' ? (
                  <LazyVideo video={video.value} />
                ) : (
                  <PendingVideo label={video.label} />
                )}
              </PhoneFrame>
            </div>
          )}
        </div>
      </Reveal>
    </Section>
  )
}
