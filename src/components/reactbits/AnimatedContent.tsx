'use client';

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { gsap } from 'gsap';

// ADAPTACIÓN GGR: ScrollTrigger ya no se registra al importar el módulo. Al registrarse arranca un bucle
// requestAnimationFrame perpetuo (`_rafBugFix`) aunque no haya ningún disparador; ahora solo se registra si se
// usa `scrub` o `once={false}`. Las entradas `once` (las del sitio) usan un IntersectionObserver.

// ADAPTACIÓN GGR: ScrollTrigger tampoco se importa de forma estática: solo `scrub` u `once={false}` lo piden,
// con `import()`. Así no viaja en el fragmento diferido de GSAP, que el sitio descarga y evalúa aunque nunca lo
// use (≈ 18 KB gzip con Observer; C-5 del centinela de la Fase 6). Si no llega, la entrada se muestra terminada.
const loadScrollTrigger = () => import('gsap/ScrollTrigger').then(module => module.ScrollTrigger);

export type AnimatedContentWipe = 'none' | 'up' | 'down' | 'left' | 'right' | 'center';
export type AnimatedContentStaggerFrom = 'start' | 'end' | 'center' | 'edges' | 'random';

export interface AnimatedContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onAnimationStart'> {
  children?: ReactNode;
  container?: Element | string | null;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  reverse?: boolean;
  duration?: number;
  ease?: string;
  initialOpacity?: number;
  animateOpacity?: boolean;
  scale?: number;
  blur?: number;
  rotate?: number;
  tilt?: number;
  wipe?: AnimatedContentWipe;
  threshold?: number;
  delay?: number;
  stagger?: number;
  staggerFrom?: AnimatedContentStaggerFrom;
  trigger?: 'scroll' | 'mount';
  once?: boolean;
  scrub?: boolean | number;
  disappearAfter?: number;
  disappearDuration?: number;
  disappearEase?: string;
  onStart?: () => void;
  onComplete?: () => void;
  onDisappearanceComplete?: () => void;
  className?: string;
  style?: CSSProperties;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const WIPES: Record<string, string> = {
  up: 'linear-gradient(to top, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  down: 'linear-gradient(to bottom, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  left: 'linear-gradient(to left, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  right: 'linear-gradient(to right, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  center:
    'radial-gradient(farthest-corner at 50% 50%, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))'
};

const AnimatedContent = ({
  children,
  container,
  distance = 100,
  direction = 'vertical',
  reverse = false,
  duration = 0.8,
  ease = 'power3.out',
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  blur = 0,
  rotate = 0,
  tilt = 0,
  wipe = 'none',
  threshold = 0.1,
  delay = 0,
  stagger = 0,
  staggerFrom = 'start',
  trigger = 'scroll',
  once = true,
  scrub = false,
  disappearAfter = 0,
  disappearDuration = 0.5,
  disappearEase = 'power3.in',
  onStart,
  onComplete,
  onDisappearanceComplete,
  className = '',
  style,
  ...props
}: AnimatedContentProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onStart, onComplete, onDisappearanceComplete });
  callbacksRef.current = { onStart, onComplete, onDisappearanceComplete };

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let scroller: Element | string | null = container || document.getElementById('snap-main-container') || null;
    if (typeof scroller === 'string') scroller = document.querySelector(scroller);

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let observer: IntersectionObserver | null = null;
    let cancelled = false;
    const ctx = gsap.context(() => {
      const targets: Element[] = stagger > 0 && el.children.length ? Array.from(el.children) : [el];
      const horizontal = direction === 'horizontal';
      const axis = horizontal ? 'x' : 'y';
      const sign = reverse ? -1 : 1;
      const mask = WIPES[wipe];

      // ADAPTACIÓN GGR: en vez de hacer visible el contenedor con un estilo en línea, se retira el atributo
      // data-anim-pending (oculto solo bajo `.js`). Ocurre al preparar la animación (el `fromTo` siguiente
      // aplica el estado inicial antes de pintar) y, con reduced-motion, de inmediato y sin animación.
      el.removeAttribute('data-anim-pending');

      if (reduce) {
        callbacksRef.current.onComplete?.();
        return;
      }

      const from: gsap.TweenVars = {
        [axis]: distance * sign,
        scale,
        opacity: animateOpacity ? initialOpacity : 1
      };
      const to: gsap.TweenVars = {
        [axis]: 0,
        scale: 1,
        opacity: 1,
        duration,
        ease
      };

      if (blur > 0) {
        from.filter = `blur(${blur}px)`;
        to.filter = 'blur(0px)';
      }
      if (rotate) {
        from.rotation = rotate * sign;
        to.rotation = 0;
      }
      if (tilt) {
        const tiltAxis = horizontal ? 'rotationY' : 'rotationX';
        from[tiltAxis] = horizontal ? -tilt * sign : tilt * sign;
        to[tiltAxis] = 0;
        from.transformPerspective = 900;
        to.transformPerspective = 900;
      }
      if (mask) {
        gsap.set(targets, { maskImage: mask, webkitMaskImage: mask });
        from['--ac-wipe'] = 0;
        to['--ac-wipe'] = 1;
      }
      if (stagger > 0) to.stagger = { each: stagger, from: staggerFrom };

      const settle = () => {
        if (scrub) return;
        gsap.set(targets, { clearProps: mask ? 'filter,transform,maskImage,webkitMaskImage' : 'filter,transform' });
      };

      const disappear = () => {
        if (disappearAfter <= 0) return;
        const out: gsap.TweenVars = {
          [axis]: -distance * sign,
          scale: 0.8,
          opacity: animateOpacity ? initialOpacity : 0,
          delay: disappearAfter,
          duration: disappearDuration,
          ease: disappearEase,
          onComplete: () => callbacksRef.current.onDisappearanceComplete?.()
        };
        if (blur > 0) out.filter = `blur(${blur}px)`;
        if (stagger > 0) out.stagger = { each: stagger, from: staggerFrom };
        gsap.to(targets, out);
      };

      const tl = gsap.timeline({
        paused: true,
        onStart: () => callbacksRef.current.onStart?.(),
        onComplete: () => {
          callbacksRef.current.onComplete?.();
          settle();
          if (once && !scrub) disappear();
        }
      });
      tl.fromTo(targets, from, to, scrub ? 0 : Math.max(delay, 0));

      if (trigger === 'mount') {
        tl.play();
        return;
      }

      // ADAPTACIÓN GGR: `once` sin scrub con IntersectionObserver, equivalente a `start: 'top <(1 - threshold)·100>%'`:
      // el margen inferior negativo recorta la zona de disparo al mismo punto. También se reproduce si el bloque
      // ya quedó por encima de la vista (como ScrollTrigger al pasar de largo). Se desconecta tras dispararse.
      if (once && !scrub) {
        observer = new IntersectionObserver(
          entries => {
            if (!entries.some(entry => entry.isIntersecting || entry.boundingClientRect.bottom < 0)) return;
            observer?.disconnect();
            observer = null;
            tl.play();
          },
          { root: scroller instanceof Element ? scroller : null, rootMargin: `0px 0px -${threshold * 100}% 0px` }
        );
        observer.observe(el);
        return;
      }

      // ADAPTACIÓN GGR: ScrollTrigger llega con `import()` (ver arriba); se crea dentro del mismo contexto
      // (`ctx.add`), así que `ctx.revert()` lo sigue deshaciendo. Si el fragmento no carga, estado final.
      loadScrollTrigger().then(
        ScrollTrigger => {
          if (cancelled) return;
          ctx.add(() => {
            gsap.registerPlugin(ScrollTrigger);
            const start = `top ${(1 - threshold) * 100}%`;

            if (scrub) {
              ScrollTrigger.create({
                trigger: el,
                scroller,
                start,
                end: `top ${Math.max((1 - threshold) * 100 - 45, 5)}%`,
                scrub: scrub === true ? true : Math.max(Number(scrub) || 0, 0.01),
                animation: tl
              });
              return;
            }

            ScrollTrigger.create({
              trigger: el,
              scroller,
              start,
              once,
              onEnter: () => tl.play(),
              onLeaveBack: once
                ? undefined
                : () => {
                    if (mask) gsap.set(targets, { maskImage: mask, webkitMaskImage: mask });
                    tl.reverse();
                  }
            });
          });
        },
        () => {
          if (!cancelled) tl.progress(1);
        }
      );
    }, el);

    return () => {
      cancelled = true;
      observer?.disconnect();
      ctx.revert();
    };
  }, [
    container,
    distance,
    direction,
    reverse,
    duration,
    ease,
    initialOpacity,
    animateOpacity,
    scale,
    blur,
    rotate,
    tilt,
    wipe,
    threshold,
    delay,
    stagger,
    staggerFrom,
    trigger,
    once,
    scrub,
    disappearAfter,
    disappearDuration,
    disappearEase
  ]);

  return (
    // ADAPTACIÓN GGR: el estado previo a la entrada es el atributo data-anim-pending y no la utilidad de
    // Tailwind que oculta con `visibility` (saldría oculto en el HTML prerenderizado sin JS: regla 7 de 04 y
    // D-7). El valor no cambia entre renders, así que React no vuelve a ponerlo tras retirarlo el efecto.
    <div ref={ref} data-anim-pending="" className={className || undefined} style={style} {...props}>
      {children}
    </div>
  );
};

export default AnimatedContent;
