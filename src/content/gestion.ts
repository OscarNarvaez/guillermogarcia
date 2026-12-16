import { site } from '@/config/site'
import type { SectionInfo } from '@/content/sections'
import type { CauseIconName } from '@/content/trayectoria'

/**
 * Página «Leyes y gestiones» (`/gestion`, 03-secciones, «Páginas Trayectoria y Gestión»). Textos de la infografía
 * del cliente (`GuillermoGarciaRealpeIMG.jpeg`, 2026-12-15), literal salvo erratas («oceáanos» → «océanos»).
 *
 * Las cifras de las pestañas y de la cabecera **no se escriben a mano**: salen de la longitud de cada lista
 * (`gestionStats`). La única cifra fija es la del cliente: «más de 60 debates y audiencias públicas», que cuenta
 * todos sus debates y no solo los 8 de la lista.
 *
 * El grupo de leyes se titula «Leyes e iniciativas legislativas» y no «Leyes» (como en la infografía) porque
 * varios elementos son proyectos de ley o «fomento», no leyes aprobadas.
 */

export interface GestionGroup {
  /** Ancla del panel (también sin JS, donde las pestañas son enlaces a cada grupo). */
  readonly id: string
  /** Título completo (encabezado del panel). */
  readonly title: string
  /** Rótulo corto de la pestaña y de la cifra. */
  readonly tabLabel: string
  readonly items: readonly string[]
}

const leyes = {
  id: 'leyes',
  title: 'Leyes e iniciativas legislativas',
  tabLabel: 'Leyes e iniciativas',
  items: [
    'Fomento de leyes en contra de las corridas de toros',
    'Sistema Nacional de Innovación Agropecuaria',
    'Ley de prohibición de plásticos de un solo uso',
    'Protección de páramos',
    'Compras públicas a pequeños productores y fomento de la economía rural',
    'Proyecto de ley anti fracking',
    'Leyes de protección animal',
    'Leyes de transición energética',
    'Fomento panelero',
    'Ley de los océanos',
    'Ley 1845 de electrificación rural',
    'Ley de los 400 años de Barbacoas (Nariño)',
    'Ley de los 100 años de Albán (Nariño)',
    'Ley 1851 contra la pesca ilegal',
    'Ley 1751 de 2015: derecho fundamental a la salud',
    'Fomento a la producción de gallinas libres de jaulas',
    'Proyecto de ley para la prohibición del fracking',
    'Proyecto de ley para la prohibición del glifosato',
    'Fomento y protección de las abejas',
    'Ley del biodiésel y biocombustibles',
    'Ley para incluir la protección de los animales en los planes de desarrollo nacional, departamental y municipal',
  ],
} as const satisfies GestionGroup

const gestiones = {
  id: 'gestiones',
  title: 'Gestiones de desarrollo regional',
  tabLabel: 'Gestiones regionales',
  items: [
    'CONPES del Macizo Colombiano',
    'Interconexión eléctrica de la Costa Pacífica (Nariño–Cauca)',
    'Teleférico del Santuario de Las Lajas',
    'Estadio de Atletismo de Pasto',
    'Proyecto de planta pulverizadora de leche',
    'Subsidio de gas GLP',
    'Subsidio de gas natural domiciliario',
    'Modernización del acueducto de Ipiales',
    'Escenarios deportivos en varios municipios',
    'Declaratoria de parques naturales',
    'Pavimentación de calles y vías en varios municipios',
    'Proyectos de acueducto y alcantarillado',
  ],
} as const satisfies GestionGroup

const debates = {
  id: 'debates',
  title: 'Debates y audiencias públicas',
  tabLabel: 'Debates',
  items: [
    'Defensa del Páramo de Santurbán frente a la minería',
    'Protección del oso andino',
    'Oposición a la privatización de Empopasto',
    'Oposición a la privatización de empresas públicas como ISAGEN, Ecopetrol y Cenit',
    'Control al incremento exagerado del impuesto predial',
    'Defensa de los derechos humanos como integrante de la Comisión de Paz del Senado',
    'Debate sobre Hidroeléctrica de Hidroituango',
    'Debate sobre la rebaja de los costos de los peajes',
  ],
} as const satisfies GestionGroup

export const gestion = {
  header: {
    eyebrow: site.name,
    title: 'Leyes y gestiones',
  },
  /** Cifra fija del cliente (no sale de ninguna lista). */
  debatesTotal: {
    value: '+60',
    label: 'debates y audiencias públicas',
    highlight:
      'En total, más de 60 debates y audiencias públicas en defensa del interés ciudadano.',
  },
  /** Nombre accesible del grupo de pestañas (y, sin JS, de los enlaces a cada grupo). */
  groupsLabel: 'Leyes, gestiones y debates',
  groups: [leyes, gestiones, debates] as const satisfies readonly GestionGroup[],
  commitment: {
    section: { id: 'compromiso', title: 'Su compromiso sigue firme' } satisfies SectionInfo,
    pillars: [
      { id: 'gente', icon: 'people', label: 'Con la gente' },
      { id: 'ambiente', icon: 'leaf', label: 'Con el ambiente' },
      { id: 'animales', icon: 'paw', label: 'Con los animales' },
    ] satisfies readonly { id: string; icon: CauseIconName; label: string }[],
    closing: '¡Por un Nariño y una Colombia que progresa con justicia y en armonía con la vida!',
  },
} as const

export interface GestionStat {
  readonly id: string
  readonly value: string
  readonly label: string
}

/**
 * Cifras de la cabecera: la fija del cliente (+60 debates y audiencias) y las que salen de contar cada lista
 * (leyes e iniciativas, gestiones regionales). Nunca se escriben a mano.
 */
export const gestionStats: readonly GestionStat[] = [
  { id: 'debates-total', value: gestion.debatesTotal.value, label: gestion.debatesTotal.label },
  { id: leyes.id, value: String(leyes.items.length), label: 'leyes e iniciativas' },
  { id: gestiones.id, value: String(gestiones.items.length), label: 'gestiones regionales' },
]
