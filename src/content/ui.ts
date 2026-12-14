import type { SocialNetwork } from '@/config/site'

/**
 * Etiquetas visibles de la interfaz (no son textos de campaña). Ningún componente escribe texto visible
 * a mano (I-7, regla de lint `react/jsx-no-literals`): lo lee de aquí, de src/content/ o de src/config/site.ts.
 * También se centralizan aquí los nombres accesibles (`aria-label`) para que no haya textos repartidos.
 */
export const ui = {
  /** Texto o título de un elemento cuyo dato aún es `null` en site.ts (solo en desarrollo). */
  pending: 'Pendiente',
  /** Enlace "Saltar al contenido" (SkipLink), visible solo con foco. */
  skipToContent: 'Saltar al contenido principal',
  /** Texto oculto que avisa de que un enlace externo abre otra pestaña. */
  opensInNewTab: '(se abre en una pestaña nueva)',

  /** Navbar. */
  backToTop: 'Ir al inicio',
  mainNav: 'Navegación principal',
  openMenu: 'Abrir menú',
  closeMenu: 'Cerrar menú',
  menu: 'Menú',
  /** CTA de la navbar → WhatsApp. */
  writeUs: 'Escríbenos',
  writeUsChannel: 'por WhatsApp',

  /** Botón flotante de WhatsApp: etiqueta visible (con tilde) y complemento para lectores de pantalla. */
  contactUs: 'CONTÁCTANOS',
  contactUsChannel: 'por WhatsApp',

  /** Footer. */
  footerBrand: 'Información de la campaña',
  footerNav: 'Enlaces del pie de página',
  followUs: 'Síguenos en redes',
  socialNav: 'Redes sociales',
  designedBy: 'Diseñado por:',
  /** Nombre visible de cada red, en el orden en que se muestran (como en el sitio de Gustavo). */
  socialNetworks: {
    facebook: 'Facebook',
    x: 'X',
    tiktok: 'TikTok',
    instagram: 'Instagram',
    youtube: 'YouTube',
    linktree: 'Linktree',
  } satisfies Record<SocialNetwork, string>,
  /** Conector del nombre accesible de cada red ("Facebook de Guillermo García Realpe"). */
  socialOf: 'de',
} as const

export type UiLabels = typeof ui
