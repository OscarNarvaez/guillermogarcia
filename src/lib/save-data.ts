type NavigatorWithConnection = Navigator & { readonly connection?: { readonly saveData?: boolean } }

/**
 * ¿Pidió el usuario ahorrar datos (`navigator.connection.saveData`)? Única lectura del sitio (C-9 del
 * centinela de la Fase 6), para que las tres decisiones que dependen de ella no diverjan: no se monta Aurora
 * (04, «Aurora: condiciones de montaje»), no se descarga GSAP (04, «Carga diferida de GSAP») y los videos no
 * se cargan solos (05, regla 4). Lee el navegador: solo dentro de efectos o manejadores (I-12).
 */
export function prefersSaveData(): boolean {
  return (navigator as NavigatorWithConnection).connection?.saveData === true
}
