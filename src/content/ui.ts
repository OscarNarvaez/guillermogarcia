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

  /**
   * Pantalla de carga (intro del volcán): botón visible «Saltar» y su nombre accesible, que empieza por el
   * texto visible (WCAG 2.5.3).
   */
  skipIntro: 'Saltar',
  skipIntroLabel: 'Saltar la introducción',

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
  /**
   * Nombre visible de cada red, en el orden en que se muestran: el del sitio de Gustavo, con Threads (que él no
   * tiene) detrás de Instagram, su red hermana.
   */
  socialNetworks: {
    facebook: 'Facebook',
    x: 'X',
    tiktok: 'TikTok',
    instagram: 'Instagram',
    threads: 'Threads',
    youtube: 'YouTube',
    linktree: 'Linktree',
  } satisfies Record<SocialNetwork, string>,
  /** Conector del nombre accesible de cada red ("Facebook de Guillermo García Realpe"). */
  socialOf: 'de',

  /**
   * Subpáginas (Trayectoria, Leyes y gestiones): enlace visible para volver al inicio y nombre accesible del
   * monograma de la navbar, que allí lleva a la página de inicio (no sube al principio de la subpágina).
   */
  backHome: 'Volver al inicio',
  goHome: 'Ir a la página de inicio',
  /** Navegación entre las páginas del candidato (enlaces cruzados al final de cada subpágina). */
  morePages: 'Más sobre el candidato',

  /** Hero: indicador de scroll ("Ir a Quién soy"). */
  goTo: 'Ir a',

  /**
   * Carrusel (03-secciones, APG "Carousel"): `aria-roledescription` del contenedor y de cada diapositiva,
   * etiqueta "N de M", flechas, puntos y botón de pausa/reproducción (WCAG 2.2.2).
   */
  carouselRole: 'carrusel',
  slideRole: 'diapositiva',
  slideOf: 'de',
  /** Inicio del anuncio para lectores de pantalla al cambiar de diapositiva («Diapositiva 2 de 3: …»). */
  slideAnnouncement: 'Diapositiva',
  carouselSlides: 'Diapositivas',
  previousSlide: 'Diapositiva anterior',
  nextSlide: 'Diapositiva siguiente',
  goToSlide: 'Ir a la diapositiva',
  carouselPagination: 'Elegir diapositiva',
  pauseCarousel: 'Pausar el carrusel',
  playCarousel: 'Reproducir el carrusel',

  /** Marcador de imagen mientras no hay foto real (PlaceholderMedia). */
  imageComingSoon: 'Imagen próximamente',

  /**
   * Videos (LazyVideo de «¿Cómo votar?» y fachada de YouTube de la Sala de prensa): botón de reproducir
   * («Reproducir el video: <título>»), marcador sin video, título del iframe y etiqueta de los subtítulos.
   */
  playVideo: 'Reproducir el video',
  videoComingSoon: 'Video próximamente',
  youtubeVideo: 'Video de YouTube',
  captionsLanguage: 'Español',

  /** Sala de prensa: flechas del carrusel (como Gustavo, `index.html:390-391`) y acciones de las tarjetas. */
  previousNews: 'Noticias anteriores',
  nextNews: 'Noticias siguientes',
  watchOnFacebook: 'Ver en Facebook',
  readArticle: 'Leer la nota',
  /** Meses para las fechas de las notas («21 ene 2026», como Gustavo). */
  months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],

  /** Página 404 (dist/404.html, la genera el build: C-11 del centinela de la Fase 6). */
  notFoundTitle: 'Página no encontrada',
  notFoundText:
    'La dirección que abriste no existe o cambió. Puedes seguir desde el inicio del sitio.',
  notFoundBack: 'Volver al inicio',
} as const

export type UiLabels = typeof ui
