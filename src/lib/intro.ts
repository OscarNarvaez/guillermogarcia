/**
 * Pantalla de carga del volcán (03-secciones, «Pantalla de carga (intro)»; 04, excepción de la intro).
 *
 * Protocolo con el script en línea de index.html, que decide ANTES del primer pintado (sin parpadeo):
 * - `intro` en `<html>`: la intro está activa. Lo pone solo el script en línea, una vez por sesión
 *   (`sessionStorage`), sin reduced-motion, sin `saveData`, sin ancla en la URL y con la pestaña visible.
 * - `intro-playing`: el video ya se reproduce. Lo pone la app (VolcanoIntro) en el evento `playing`.
 * - `intro-out`: desvanecimiento final (INTRO_FADE_MS). Al terminarlo se quitan las tres clases.
 * - `data-intro-paint` en `<html>`: instante (ms desde la navegación) del primer pintado con la intro, que
 *   el script en línea anota cuando ocurre (Paint Timing: la primera entrada `paint`; sin Paint Timing, su primer
 *   `requestAnimationFrame`). Los plazos cuentan desde ahí, no desde el script: en red lenta, el primer pintado
 *   llega tarde y la capa no debe pintarse ya desvaneciéndose (C-5 del centinela de la Fase 7). Si el primer
 *   fotograma llega pasado INTRO_START_TIMEOUT_MS de la navegación, la intro se quita antes de pintarse.
 * El script en línea es además la red de seguridad (funciona aunque la app no hidrate): termina la intro si a
 * INTRO_START_TIMEOUT_MS del primer pintado el video no se reproduce, siempre a INTRO_MAX_VISIBLE_MS del primer
 * pintado, y con cualquier tecla (las que desplazan, sin desplazar), clic, rueda, gesto o desplazamiento. Las dos
 * partes terminan la intro con la misma secuencia (`endIntro` aquí y `end` allí; intro.test.tsx e
 * intro-inline.test.ts ejecutan las dos), que es idempotente.
 *
 * Todo lee o cambia el DOM: solo dentro de efectos o manejadores (I-12).
 */

export const INTRO_CLASS = 'intro'
export const INTRO_PLAYING_CLASS = 'intro-playing'
export const INTRO_OUT_CLASS = 'intro-out'
/** Clave de `sessionStorage`: la intro se ve una vez por sesión (no al recargar; sí en una pestaña nueva). */
export const INTRO_STORAGE_KEY = 'ggr-intro'
/** `id` de la capa de la intro (la busca el script en línea para volverla inerte al terminar). */
export const INTRO_LAYER_ID = 'intro-volcan'

/**
 * Atributo de `<html>` con el instante del primer pintado de la intro (lo pone el script en línea): la entrada
 * `paint` de Paint Timing; sin Paint Timing, el primer fotograma (`requestAnimationFrame`), y si la entrada no llega
 * en INTRO_PAINT_FALLBACK_MS desde ese fotograma, la entrada de la línea de tiempo (con CPU lenta el aviso del
 * observador se retrasa) o, si no la hay, ese momento (A-1 de la verificación de la Fase 7). No el fotograma: con CPU 4×
 * va ≈ 1 s por delante del pintado y contar desde ahí recortaba el plazo del video.
 */
export const INTRO_PAINT_ATTRIBUTE = 'data-intro-paint'
/** Respaldo del script en línea si Paint Timing no entrega la entrada `paint`: la intro nunca queda sin plazos. */
export const INTRO_PAINT_FALLBACK_MS = 1000

/**
 * Si a este plazo **desde el primer pintado** el video no se reproduce (red lenta, móvil lento, autoplay
 * bloqueado), se termina. 2,5 s: con CPU 4× (móvil de gama media) el video arranca a ≈ 1,8–2,0 s de la navegación
 * y el primer pintado llega a ≈ 1 s; con 1,5 s desde el script no se veía nunca (C-1 del centinela de la Fase 7).
 */
export const INTRO_START_TIMEOUT_MS = 2500
/**
 * Margen mínimo para pedir el video: si cuando la app puede pedirlo (logo pintado) quedan menos de estos ms para
 * INTRO_START_TIMEOUT_MS, ya no arrancaría a tiempo. No se pide (ahorra 193–455 KB) y la intro termina enseguida.
 * Medido: de la petición a `playing` hay ≈ 40–180 ms con red rápida.
 */
export const INTRO_REQUEST_MARGIN_MS = 400
/** Duración de los derivados del video (scripts/optimize-video.mjs, `INTRO_SECONDS`). */
export const INTRO_VIDEO_SECONDS = 3.3
/** Holgura tras el video (búfer, `ended` tardío) antes de terminar la intro igualmente. */
export const INTRO_END_SLACK_MS = 400
/**
 * Tope con la intro visible, desde el primer pintado: plazo de arranque + video + holgura. Solo lo alcanza un
 * video que arranca al límite y se atasca; lo normal es terminar con `ended`. El botón «Saltar» (y cualquier
 * tecla, clic o gesto) cubre WCAG 2.2.2 (pausar, detener u ocultar) aunque, con el desvanecimiento, pase de 5 s.
 */
export const INTRO_MAX_VISIBLE_MS =
  INTRO_START_TIMEOUT_MS + Math.round(INTRO_VIDEO_SECONDS * 1000) + INTRO_END_SLACK_MS
/** Desvanecimiento de la capa al terminar (animación `intro-out` de src/index.css). */
export const INTRO_FADE_MS = 900
/** Fundido de entrada del video sobre el póster desenfocado (transición de src/index.css). */
export const INTRO_VIDEO_FADE_IN_MS = 250

const root = () => document.documentElement

/** ¿Está activa la intro (y todavía no se desvanece)? */
export function isIntroActive(): boolean {
  const { classList } = root()
  return classList.contains(INTRO_CLASS) && !classList.contains(INTRO_OUT_CLASS)
}

/**
 * Instante del primer pintado con la intro (ms desde la navegación), o `null` si aún no se ha pintado (o el
 * script en línea no lo anotó).
 */
export function introPaintTime(): number | null {
  const value = root().getAttribute(INTRO_PAINT_ATTRIBUTE)
  const time = value === null ? NaN : Number(value)
  return Number.isFinite(time) ? time : null
}

/**
 * Avisa cuando el script en línea anota el primer pintado (`data-intro-paint`); al momento si ya lo hizo.
 * Devuelve la función que deja de esperar.
 */
export function onIntroPaint(callback: () => void): () => void {
  if (introPaintTime() !== null) {
    callback()
    return () => {}
  }
  const observer = new MutationObserver(() => {
    if (introPaintTime() === null) return
    observer.disconnect()
    callback()
  })
  observer.observe(root(), { attributes: true, attributeFilter: [INTRO_PAINT_ATTRIBUTE] })
  return () => observer.disconnect()
}

/** ¿Queda algo de la intro en pantalla (activa o desvaneciéndose)? */
export function isIntroShown(): boolean {
  return root().classList.contains(INTRO_CLASS)
}

/**
 * Termina la intro: desvanecimiento de INTRO_FADE_MS (la capa deja de recibir el puntero y el foco al
 * empezar) y luego se quitan las clases. No hace nada si la intro no está activa.
 */
export function endIntro(): void {
  if (!isIntroActive()) return
  const { classList } = root()
  classList.add(INTRO_OUT_CLASS)
  const layer = document.getElementById(INTRO_LAYER_ID)
  layer?.setAttribute('inert', '')
  window.setTimeout(() => {
    classList.remove(INTRO_CLASS, INTRO_OUT_CLASS, INTRO_PLAYING_CLASS)
    layer?.removeAttribute('inert')
  }, INTRO_FADE_MS)
}

/**
 * Avisa cuando la intro deja de estar activa (`intro-out` o sin `intro`), la termine quien la termine (la app,
 * el script en línea o su red de seguridad). Devuelve la función que deja de observar.
 */
export function onIntroLeave(callback: () => void): () => void {
  if (!isIntroActive()) {
    callback()
    return () => {}
  }
  const observer = new MutationObserver(() => {
    if (isIntroActive()) return
    observer.disconnect()
    callback()
  })
  observer.observe(root(), { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

/** Avisa cuando ya no queda nada de la intro en pantalla (tras el desvanecimiento). */
export function onIntroGone(callback: () => void): () => void {
  if (!isIntroShown()) {
    callback()
    return () => {}
  }
  const observer = new MutationObserver(() => {
    if (isIntroShown()) return
    observer.disconnect()
    callback()
  })
  observer.observe(root(), { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

/**
 * Vuelve inerte todo lo que hay junto a la capa de la intro (el resto de la página, que queda debajo): ni
 * foco ni lector de pantalla. Solo toca los elementos que no lo eran y devuelve la función que los restaura.
 */
export function makeBackgroundInert(layer: HTMLElement): () => void {
  const parent = layer.parentElement
  if (!parent) return () => {}
  const changed = [...parent.children].filter(
    (element) => element !== layer && !element.hasAttribute('inert'),
  )
  for (const element of changed) element.setAttribute('inert', '')
  return () => {
    for (const element of changed) element.removeAttribute('inert')
  }
}

/**
 * Deja el foco al inicio de la página: el siguiente Tab lleva al SkipLink. Solo si el foco estaba en la capa
 * de la intro o en ningún sitio (no se lo quita a quien ya lo movió).
 */
export function moveFocusToStart(layer: HTMLElement): void {
  const active = document.activeElement
  if (active && active !== document.body && !layer.contains(active)) return
  const { body } = document
  body.tabIndex = -1
  body.focus({ preventScroll: true })
  body.removeAttribute('tabindex')
}

/** Fuente de video candidata, en orden de preferencia (src/content/intro.ts). */
export interface IntroSource {
  src: string
  /** Tipo MIME con códec (`video/mp4; codecs="av01…"`), para `canPlayType`. */
  type: string
  /** Consulta de medios de la orientación (`(orientation: portrait)`); sin ella vale siempre. */
  media?: string
}

/**
 * Primera fuente que el navegador puede reproducir y cuya consulta de medios se cumple (como haría `<source>`,
 * pero sin dejar las fuentes en el HTML: nada se descarga si no hay intro). `null` si ninguna sirve.
 */
export function pickIntroSource(
  sources: readonly IntroSource[],
  canPlayType: (type: string) => string,
  matches: (query: string) => boolean,
): IntroSource | null {
  return (
    sources.find(
      (source) => (!source.media || matches(source.media)) && canPlayType(source.type) !== '',
    ) ?? null
  )
}
