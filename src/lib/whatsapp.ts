import { site } from '@/config/site'

/**
 * Enlace de WhatsApp (`https://wa.me/<dígitos>?text=<mensaje>`), construido y saneado a partir de site.ts.
 * Función pura y segura en el servidor. Devuelve `null` si no hay número (marcador: src/lib/pending.ts
 * decide si se oculta o se muestra como "Pendiente").
 *
 * Saneado del número:
 * - se quitan espacios, `+`, guiones, puntos y paréntesis (todo lo que no sea un dígito);
 * - el prefijo internacional `00` se elimina (`0057…` → `57…`);
 * - el resultado debe tener entre 8 y 15 dígitos (E.164) y no empezar por 0, porque wa.me exige el número
 *   internacional con su indicativo de país;
 * - 10 dígitos que empiezan por 3 son un celular colombiano SIN el indicativo 57 (el error más probable al
 *   rellenar site.ts): wa.me lo interpretaría como otro país (+30, Grecia). Se rechaza con un mensaje claro,
 *   salvo que el número se escriba como internacional explícito, con `+` o `00` delante: así se admiten los
 *   números extranjeros de 10 dígitos que empiezan por 3 (p. ej. un fijo belga, `+32 2 …`; P-5 de la
 *   verificación de la Fase 2);
 * - con indicativo 57 (Colombia) deben seguir exactamente 10 dígitos: celular (3…) o fijo (60…).
 * Si no cumple, se lanza un error: mejor que el build falle a publicar un enlace roto (igual que
 * `customDomain()` en site-url.ts).
 *
 * El mensaje se recorta y se codifica con `encodeURIComponent` (tildes, ñ, ¿, &, espacios…). Si queda vacío,
 * el enlace no lleva `?text=`.
 */
/** E.164: indicativo de país + número, entre 8 y 15 dígitos, sin 0 inicial. */
const E164 = /^[1-9]\d{7,14}$/
/** Celular colombiano de 10 dígitos sin el 57 delante. */
const COLOMBIAN_MOBILE_WITHOUT_CODE = /^3\d{9}$/
/** Número escrito como internacional explícito: `+` o `00` delante (se ignoran espacios iniciales). */
const EXPLICIT_INTERNATIONAL = /^\s*(?:\+|00)/
const COLOMBIA_CODE = '57'
/** 57 + 10 dígitos: celular (3 + 9) o fijo (60 + 8). */
const COLOMBIAN_NUMBER = /^57(?:3\d{9}|60\d{8})$/

export function whatsappUrl(number: string | null, message = ''): string | null {
  if (number === null) return null
  const digits = number.replace(/\D/g, '').replace(/^00/, '')
  if (!EXPLICIT_INTERNATIONAL.test(number) && COLOMBIAN_MOBILE_WITHOUT_CODE.test(digits)) {
    throw new Error(
      `site.whatsapp.number parece un celular colombiano sin el indicativo de país: "${number}". ` +
        `Escríbelo en formato internacional, 57 + 10 dígitos (p. ej. "57 300 123 4567").`,
    )
  }
  if (!E164.test(digits)) {
    throw new Error(
      `site.whatsapp.number no es un número internacional válido: "${number}". ` +
        `Debe llevar el indicativo de país (Colombia: 57 + 10 dígitos).`,
    )
  }
  if (digits.startsWith(COLOMBIA_CODE) && !COLOMBIAN_NUMBER.test(digits)) {
    throw new Error(
      `site.whatsapp.number no es un número colombiano válido: "${number}". ` +
        `Tras el indicativo 57 van 10 dígitos: celular (3…) o fijo (60…).`,
    )
  }
  const text = message.trim()
  const url = `https://wa.me/${digits}`
  return text ? `${url}?text=${encodeURIComponent(text)}` : url
}

/** Enlace de WhatsApp de la campaña (site.ts), o `null` mientras no haya número. */
export function siteWhatsappUrl(): string | null {
  return whatsappUrl(site.whatsapp.number, site.whatsapp.message)
}
