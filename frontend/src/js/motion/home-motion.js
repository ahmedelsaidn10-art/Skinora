import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const ease = 'expo.out';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initSmoothScroll() {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    lenis.scrollTo(target, { offset: -80 });
  });
}

function initHeaderVisibility() {
  const header = document.querySelector('#customer-navbar > header');
  const drawer = document.getElementById('mobile-menu-drawer');
  if (!header) return;
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const menuOpen = drawer && !drawer.classList.contains('hidden');
    header.classList.toggle('is-hidden', !menuOpen && y > lastY && y > 240);
    lastY = y;
  }, { passive: true });
}

function introTimeline() {
  const tl = gsap.timeline({ defaults: { ease } });
  tl.from('#customer-navbar > header', { yPercent: -100, duration: 1.2 }, 0)
    .fromTo('[data-hero-media]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.1)
    .from('[data-hero-image]', { scale: 1.35, duration: 2.2 }, 0.1)
    .to('[data-hero-title] .line-mask > span', { y: 0, duration: 1.4, stagger: 0.12 }, 0.35)
    .from('[data-hero-chip]', { y: 24, autoAlpha: 0, duration: 1 }, 1.2);

  const heroReveals = document.querySelectorAll('section:first-of-type [data-reveal]');
  tl.to(heroReveals, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1, startAt: { y: 24 } }, 0.7);
  heroReveals.forEach((el) => el.setAttribute('data-revealed', ''));

  gsap.to('[data-hero-image]', {
    yPercent: 12,
    ease: 'none',
    scrollTrigger: { trigger: '[data-hero-media]', start: 'top top', end: 'bottom top', scrub: true },
  });
}

function initScrollReveals() {
  gsap.utils.toArray('[data-split]:not([data-hero-title])').forEach((heading) => {
    gsap.to(heading.querySelectorAll('.line-mask > span'), {
      y: 0,
      duration: 1.3,
      ease,
      stagger: 0.1,
      scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
    });
  });

  ScrollTrigger.batch('[data-reveal]:not([data-revealed])', {
    start: 'top 90%',
    once: true,
    onEnter: (batch) => gsap.fromTo(batch, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.2, ease, stagger: 0.1 }),
  });

  gsap.utils.toArray('[data-clip]').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(12% 8% 12% 8% round 28px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 28px)',
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: 0.6 },
    });
  });

  gsap.utils.toArray('[data-parallax]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -8 }, {
      yPercent: 8,
      ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

function initWordFill() {
  document.querySelectorAll('[data-word-fill]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.replaceChildren(...words.map((word, index) => {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      span.textContent = index < words.length - 1 ? `${word} ` : word;
      return span;
    }));
    gsap.fromTo(el.children, { opacity: 0.14 }, {
      opacity: 1,
      ease: 'none',
      stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  });
}

function initRitual() {
  const section = document.querySelector('[data-ritual]');
  const track = section?.querySelector('[data-ritual-track]');
  if (!section || !track) return;

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    const distance = () => track.scrollWidth - window.innerWidth;
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
  });
  mm.add('(max-width: 1023px)', () => {
    gsap.utils.toArray('.ritual-card', section).forEach((card) => {
      gsap.from(card, { y: 60, autoAlpha: 0, duration: 1.1, ease, scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
    });
  });
}

function initFooterWordmark() {
  const mark = document.querySelector('[data-footer-wordmark]');
  if (!mark) return;
  mark.replaceChildren(...[...mark.textContent].map((letter) => {
    const span = document.createElement('span');
    span.className = 'inline-block';
    span.textContent = letter;
    return span;
  }));
  gsap.from(mark.children, {
    yPercent: 100,
    ease,
    duration: 1.4,
    stagger: 0.05,
    scrollTrigger: { trigger: mark, start: 'top 95%', once: true },
  });
}

function initMagnetic() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (event) => {
      const rect = el.getBoundingClientRect();
      xTo((event.clientX - rect.left - rect.width / 2) * 0.25);
      yTo((event.clientY - rect.top - rect.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

export function animateProductCards(cards) {
  if (reducedMotion() || !cards.length) return;
  gsap.set(cards, { autoAlpha: 0, y: 60 });
  ScrollTrigger.batch(cards, {
    start: 'top 92%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.2, ease, stagger: 0.12 }),
  });
  ScrollTrigger.refresh();
}

export function initHomeMotion() {
  initHeaderVisibility();
  if (reducedMotion()) return;
  initSmoothScroll();
  introTimeline();
  initScrollReveals();
  initWordFill();
  initRitual();
  initFooterWordmark();
  initMagnetic();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
