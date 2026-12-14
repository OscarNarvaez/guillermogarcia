import { site } from '@/config/site'

/**
 * Textos del footer (Lorem ipsum hasta tener los reales). La marca y el copyright se componen desde site.ts;
 * el año del copyright es una constante (`site.copyrightYear`), nunca `new Date()` en el render (I-12).
 */
export const footer = {
  brand: `${site.name} · ${site.office} ${site.electionYear}`,
  text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.',
  copyright: `© ${site.copyrightYear} ${site.name}. Todos los derechos reservados.`,
} as const
