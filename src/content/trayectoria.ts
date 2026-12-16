import { site } from '@/config/site'
import type { MediaImage } from '@/content/media'
import type { SectionInfo } from '@/content/sections'

/**
 * Página «Trayectoria» (`/trayectoria`, 03-secciones, «Páginas Trayectoria y Gestión»). Textos del cliente
 * (2026-12-15): el Word con la biografía y la infografía `GuillermoGarciaRealpeIMG.jpeg`, tomados literal salvo
 * erratas («Pontifica» → «Pontificia») y lo que exige la decisión sobre el Senado (abajo; resumen del perfil y causas).
 *
 * Decisión del cliente: lo del **Senado va sin fechas ni tiempo verbal** (ni años, ni «actualmente», ni «fue», ni
 * «ha tenido la oportunidad de ser»). El resto de cargos conserva sus fechas. Las fotos son marcadores
 * (`PlaceholderMedia`) hasta tener las originales.
 */

/** Cargo o hito de la línea de tiempo. `period` solo cuando el texto del cliente da la fecha. */
export interface TimelineItem {
  readonly id: string
  readonly title: string
  readonly period?: string
  readonly detail?: string
}

export type CauseIconName = 'people' | 'leaf' | 'paw'

export interface Cause {
  readonly id: string
  readonly icon: CauseIconName
  readonly title: string
  readonly text: string
}

export interface ProfileFact {
  readonly label: string
  readonly value: string
}

export const trayectoria = {
  header: {
    eyebrow: 'Trayectoria',
    title: site.name,
    slogan: 'Un nariñense que trabaja por la gente y por la vida',
    tagline:
      'Trabajador, deportista y amante de las causas sociales, ambientalistas y animalistas.',
  },
  profile: {
    section: { id: 'perfil', title: 'Perfil' } satisfies SectionInfo,
    /** Resumen de la infografía, con el Senado sin tiempo verbal (sin añadir hechos). */
    summary:
      'Promotor del deporte y de iniciativas ciudadanas que han impactado positivamente la vida de millones de colombianos. Senador de la República, con importantes gestiones por el bienestar de la gente, los animales, el ambiente y el desarrollo de Nariño y Colombia.',
    facts: [
      {
        label: 'Formación',
        value: 'Abogado y economista de la Pontificia Universidad Javeriana',
      },
      {
        label: 'Maestría',
        value: 'Desarrollo Económico, Universidad de Andalucía (España)',
      },
      { label: 'Origen', value: 'La Cruz, Nariño' },
      { label: 'Partido', value: 'Partido Liberal' },
    ] satisfies readonly ProfileFact[],
    photo: {
      title: site.name,
      image: null as MediaImage | null,
    },
  },
  timeline: {
    section: { id: 'recorrido', title: 'Recorrido' } satisfies SectionInfo,
    intro: 'Importantes cargos tanto a nivel regional como nacional.',
    items: [
      { id: 'concejal', title: 'Concejal de Pasto' },
      { id: 'diputado', title: 'Diputado de la Asamblea de Nariño' },
      {
        id: 'ministerio-interior',
        title: 'Asesor y Secretario General del Ministerio del Interior',
        period: '1994–1997',
        detail: 'Siendo ministro Horacio Serpa.',
      },
      {
        id: 'candidato-gobernacion',
        title: 'Candidato a la Gobernación de Nariño',
        period: '2000 y 2003',
      },
      {
        id: 'secretario-narino',
        title: 'Secretario de Hacienda y Secretario de Gobierno de Nariño',
      },
      { id: 'senador', title: 'Senador de la República' },
      { id: 'vicepresidente-senado', title: 'Vicepresidente del Senado de la República' },
      { id: 'comision-quinta', title: 'Integrante de la Comisión Quinta del Senado' },
    ] satisfies readonly TimelineItem[],
  },
  // Textos del último párrafo del Word, literales (solo la mayúscula inicial de cada fragmento). Única excepción,
  // por la decisión del cliente sobre el Senado y el Congreso (sin tiempo verbal): «pertenece a la bancada
  // animalista del Congreso» → «integrante de la bancada animalista del Congreso» (03; C-4 del centinela).
  causes: {
    section: { id: 'causas', title: 'Sus causas' } satisfies SectionInfo,
    items: [
      {
        id: 'gente',
        icon: 'people',
        title: 'Con la gente',
        text: 'Trabajador incansable por el agro y los campesinos colombianos. Además es un aliado incondicional en la búsqueda de la paz nacional y en lograr precios justos en los combustibles.',
      },
      {
        id: 'ambiente',
        icon: 'leaf',
        title: 'Con el ambiente',
        text: 'Es un aliado de la defensa del medio ambiente.',
      },
      {
        id: 'animales',
        icon: 'paw',
        title: 'Con los animales',
        text: 'Se destaca por ser un defensor de los derechos de los animales, integrante de la bancada animalista del Congreso.',
      },
    ] satisfies readonly Cause[],
  },
  closing: {
    quote: 'Experiencia, trabajo y resultados que se ven y se sienten.',
    thanks: '¡Gracias Nariño, seguimos trabajando por ti!',
  },
} as const
