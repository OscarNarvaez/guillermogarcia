/**
 * URL de un archivo de public/, relativa al documento (`./img/brand/logo-960.webp`).
 *
 * El sitio es una sola página en la raíz de su base, así que una ruta relativa funciona igual en
 * `pnpm dev` (`/`), en `pnpm preview`, en GitHub Pages (`/guillermogarcia/`) y en el dominio propio.
 * No se usa `import.meta.env.BASE_URL` porque Vite lo resuelve a `/` en el build SSR aunque `base` sea
 * `./`: el HTML prerenderizado apuntaría a la raíz del dominio y no coincidiría con el del cliente.
 */
export function publicAsset(path: string): string {
  return `./${path.replace(/^(?:\.\/|\/)+/, '')}`
}
