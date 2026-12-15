// D-7 · Capa de la pantalla de carga (intro del volcán) en el HTML inicial (03, «Pantalla de carga (intro)»).
// Función pura, separada de check-size.mjs para poder probarla (src/__tests__/intro-media.test.ts).
//
// La capa está en el HTML prerenderizado, pero `display: none` salvo con la clase `intro` en <html>, que pone el
// script en línea (sin JS nunca se ve). Por eso no puede llevar contenido: solo los pósters decorativos
// (`aria-hidden`), el `<video>` SIN fuente (ni `src`, ni `<source>`, ni `poster`, ni `autoplay`: nada se descarga si
// no hay intro) y el botón «Saltar», que es su único texto.

import { innerHtml } from './js-only-controls.mjs'

/** Etiquetas de contenido que nunca pueden ir dentro de la capa. */
const CONTENT_TAGS =
  /<(?:h[1-6]|p|article|section|img|picture|iframe|a|time|ul|ol|table|blockquote|source)\b/i

/**
 * Problemas de la capa de la intro (vacío si está bien).
 * @param {string} markup HTML sin comentarios ni contenido de `<script>`/`<style>`.
 * @returns {string[]}
 */
export function introLayerProblems(markup) {
  // `data-intro`, pero no `data-intro-poster`.
  const layers = [...markup.matchAll(/<([a-z][\w-]*)\b[^>]*\sdata-intro(?![\w-])[^>]*>/gi)]
  if (layers.length !== 1) return [`${layers.length} capas de intro (debe haber 1)`]
  const [match] = layers
  const open = match?.[0] ?? ''
  const name = match?.[1] ?? 'div'
  /** @type {string[]} */
  const problems = []
  if (!/\sclass\s*=\s*"(?:[^"]*\s)?intro-layer(?:\s[^"]*)?"/.test(open))
    problems.push('sin la clase intro-layer (oculta sin la clase `intro`)')
  const inner = innerHtml(markup, match?.index ?? 0, name)
  if (CONTENT_TAGS.test(inner)) problems.push('contiene etiquetas de contenido')
  const buttons = [...inner.matchAll(/<button\b/gi)].length
  if (buttons !== 1) problems.push(`${buttons} botones (debe haber 1: «Saltar»)`)
  const text = inner
    .replace(/<button\b[\s\S]*?<\/button>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim()
  if (text) problems.push(`texto fuera del botón: «${text.slice(0, 40)}»`)
  const videos = [...inner.matchAll(/<video\b[^>]*>/gi)]
  if (videos.length !== 1) problems.push(`${videos.length} videos (debe haber 1)`)
  for (const [tag] of videos) {
    for (const attribute of ['src', 'poster', 'autoplay'])
      if (new RegExp(`\\s${attribute}\\b`, 'i').test(tag))
        problems.push(`el video lleva \`${attribute}\``)
    if (!/\spreload\s*=\s*"none"/i.test(tag)) problems.push('el video no lleva preload="none"')
  }
  return problems
}
