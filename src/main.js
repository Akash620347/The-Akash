import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const motion = document.documentElement.classList.contains('motion');
const clamp = gsap.utils.clamp(0, 1);
const between = (a, b, v) => clamp((v - a) / (b - a));
const eased = (a, b, v) => { const t = between(a, b, v); return t * t * (3 - 2 * t); };

/* ---------- Navigation ---------- */
{
  const nav = $('#nav');
  const menu = $('#menu');
  const pill = $('#pill');
  const links = $$('#links a');
  const marks = links.map((a) => $(a.getAttribute('href')));
  let current = -1;
  const place = () => {
    const a = links[current];
    pill.style.setProperty('--x', `${a.offsetLeft}px`);
    pill.style.setProperty('--w', `${a.offsetWidth}px`);
  };
  const onScroll = () => {
    const end = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.transform = `scaleX(${end > 0 ? scrollY / end : 0})`;
    let next = 0;
    marks.forEach((m, i) => { if (m.getBoundingClientRect().top <= innerHeight * 0.45) next = i; });
    if (next === current) return;
    links[current]?.classList.remove('on');
    links[current]?.removeAttribute('aria-current');
    links[next].classList.add('on');
    links[next].setAttribute('aria-current', 'true');
    current = next;
    place();
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { onScroll(); place(); });
  document.fonts?.ready.then(place);
  onScroll();
  const set = (open) => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
  };
  menu.addEventListener('click', () => set(!nav.classList.contains('open')));
  $('#links').addEventListener('click', () => set(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); menu.focus(); }
  });
}

/* ---------- Copy email ---------- */
{
  const label = $('#copy span');
  const address = $('.mail').textContent;
  let timer;
  $('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
      label.textContent = 'Copied';
      clearTimeout(timer);
      timer = setTimeout(() => { label.textContent = 'Copy email'; }, 2200);
    } catch {
      location.href = `mailto:${address}`;
    }
  });
}

if (motion) {
  gsap.set('.hero .stick > *', { autoAlpha: 0 });
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(animate);
}

function animate() {
  const lenis = new Lenis({ anchors: true, lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ---------- Scroll positions the 3D stage reads ---------- */
  const progress = { hero: 0, about: 0, arrive: 0, chapters: 0, cover: 0, contact: 0 };
  const track = (key, trigger, start, end, also) => ScrollTrigger.create({
    trigger, start, end,
    onUpdate: (s) => { progress[key] = s.progress; also?.(s.progress); },
    onRefresh: (s) => { progress[key] = s.progress; also?.(s.progress); },
  });

  /* ---------- Giant words beside the portrait ---------- */
  const words = {};
  for (const id of ['top', 'contact']) {
    const el = $$(`#${id} .word`);
    words[id] = { el, chars: el.map((w) => SplitText.create(w, { type: 'chars', aria: 'none' }).chars) };
  }
  const heroWords = (p) => {
    const t = eased(0.05, 0.62, p);
    const [l, r] = words.top.el;
    gsap.set(l, { xPercent: -130 * t, autoAlpha: p < 0.7 ? 1 : 0 });
    gsap.set(r, { xPercent: 130 * t, autoAlpha: p < 0.7 ? 1 : 0 });
  };
  const talkWords = (p) => {
    const t = 1 - eased(0.35, 1, p);
    const [l, r] = words.contact.el;
    gsap.set(l, { xPercent: -130 * t, autoAlpha: p > 0.3 ? 1 : 0 });
    gsap.set(r, { xPercent: 130 * t, autoAlpha: p > 0.3 ? 1 : 0 });
  };
  track('hero', '#top', 'top top', 'bottom bottom', (p) => {
    heroWords(p);
    gsap.set('.hero .stick', { autoAlpha: 1 - between(0.06, 0.26, p), y: -60 * between(0.06, 0.26, p) });
  });
  track('about', '#about', 'top bottom', 'bottom bottom');
  track('arrive', '#do', 'top bottom', 'top top');
  track('chapters', '#do', 'top top', 'bottom bottom');
  track('cover', '#work', 'top bottom', 'top top');
  track('contact', '#contact', 'top bottom', 'top top', talkWords);

  // Letters grow lighter near the pointer.
  if (matchMedia('(hover: hover)').matches) {
    const letters = Object.values(words).flatMap((w) => w.chars.flat()).map((c) => ({ c, to: gsap.quickTo(c, '--wght', { duration: 0.5 }) }));
    letters.forEach(({ c }) => { c.style.setProperty('--wght', 800); c.style.fontWeight = 'var(--wght)'; });
    addEventListener('pointermove', (e) => {
      if (progress.hero > 0.6 && progress.contact < 0.8) return;
      for (const { c, to } of letters) {
        const b = c.getBoundingClientRect();
        const d = Math.hypot(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2);
        to(800 - 520 * clamp(1 - d / (innerWidth * 0.17)));
      }
    }, { passive: true });
  }

  /* ---------- Opening ---------- */
  gsap.timeline({ delay: 0.2 })
    .from(words.top.chars[0], { yPercent: 130, autoAlpha: 0, duration: 1.3, ease: 'expo.out', stagger: { each: 0.06, from: 'end' } }, 0.5)
    .from(words.top.chars[1], { yPercent: 130, autoAlpha: 0, duration: 1.3, ease: 'expo.out', stagger: 0.06 }, 0.5)
    .fromTo('.hero .stick > *', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.12 }, 1.3);

  /* ---------- Statement: words land one after another ---------- */
  {
    const { words: w } = SplitText.create('.about h2', { type: 'words' });
    gsap.timeline({ scrollTrigger: { trigger: '#about', start: 'top 75%', end: 'bottom bottom', scrub: true } })
      .from(w, { autoAlpha: 0, scale: 2.4, filter: 'blur(18px)', duration: 0.35, ease: 'power2.out', stagger: 0.045 })
      .from('.about p', { autoAlpha: 0, y: 50, duration: 0.3 }, 0.65)
      .to({}, { duration: 0.25 });
  }

  /* ---------- Three chapters: letters turn over as the backdrop changes ---------- */
  {
    const chapters = $$('.chap').map((c) => ({ el: c, chars: SplitText.create($('h2', c), { type: 'words,chars' }).chars, p: $('p', c) }));
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#do', start: 'top 55%', end: 'bottom bottom', scrub: true } });
    const from = { rotationX: -95, yPercent: 70, autoAlpha: 0, transformOrigin: '50% 100% -30px' };
    const at = [[0, 0.33], [0.42, 0.65], [0.74, null]];
    chapters.forEach(({ chars, p }, i) => {
      const [a, b] = at[i];
      tl.fromTo(chars, from, { rotationX: 0, yPercent: 0, autoAlpha: 1, duration: 0.05, ease: 'power2.out', stagger: { amount: 0.05 }, immediateRender: true }, a)
        .fromTo(p, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.05, immediateRender: true }, a + 0.05);
      if (b) {
        tl.to(chars, { rotationX: 95, yPercent: -70, autoAlpha: 0, duration: 0.05, ease: 'power2.in', stagger: { amount: 0.04 } }, b)
          .to(p, { autoAlpha: 0, y: -50, duration: 0.05 }, b);
      }
    });
    tl.to({}, { duration: 0.01 }, 0.99);
  }

  /* ---------- Work ---------- */
  {
    const { lines } = SplitText.create('.work-open h2', { type: 'lines' });
    lines.forEach((l, i) => gsap.fromTo(l, { xPercent: i % 2 ? 80 : -80 }, { xPercent: 0, ease: 'power1.out', scrollTrigger: { trigger: '.work-open', start: 'top bottom', end: 'top 5%', scrub: true } }));

    const cards = $$('.card');
    const fitTops = () => cards.forEach((c) => c.style.setProperty('--top', `${Math.min(0, innerHeight - c.offsetHeight)}px`));
    fitTops();
    ScrollTrigger.addEventListener('refreshInit', fitTops);
    cards.forEach((card, i) => {
      const inner = $('.card-in', card);
      const chars = SplitText.create($('h3', card), { type: 'words' }).words;
      gsap.from([chars, $$('p', card)].flat(), { y: 90, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: card, start: 'top 55%', toggleActions: 'play none none reverse' } });
      gsap.fromTo(inner, { borderRadius: '60px 60px 0 0', scale: 0.86 }, { borderRadius: '0px 0px 0 0', scale: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: card, start: 'top bottom', end: 'top top', scrub: true } });
      const next = cards[i + 1];
      if (next) gsap.fromTo(inner, { rotationX: 0, yPercent: 0, filter: 'brightness(1)' }, { rotationX: 14, yPercent: 7, filter: 'brightness(.35)', ease: 'none', immediateRender: false, scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
    });
    illustrate(cards);
  }

  /* ---------- Projects: a flight through five frames ---------- */
  {
    const items = $$('.proj').map((el) => ({ el, plane: $('.plane', el), info: [...$('.proj-info', el).children], tone: el.dataset.tone }));
    const bars = $$('.bars i');
    const ground = gsap.utils.interpolate(items.map((p) => p.tone));
    let active = -1;
    items.forEach((p, i) => { p.el.style.zIndex = 10 - i; });
    items.forEach((p) => gsap.set(p.info, { opacity: 0, y: 50 }));
    const show = (n) => {
      if (n === active) return;
      const dir = n > active ? 1 : -1;
      if (items[active]) { items[active].el.classList.remove('on'); gsap.to(items[active].info, { opacity: 0, y: -50 * dir, duration: 0.3, ease: 'power2.in', overwrite: true }); }
      items[n].el.classList.add('on');
      gsap.fromTo(items[n].info, { opacity: 0, y: 70 * dir }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.16, overwrite: true });
      active = n;
    };
    const fly = (p) => {
      const last = items.length - 1;
      const raw = p * last * 1.0001;
      const step = Math.min(last, Math.floor(raw));
      const q = step + eased(0.32, 0.9, raw - step);       // rest on each project, then move
      const tall = innerWidth / innerHeight < 0.95;
      items.forEach(({ plane }, i) => {
        const d = i - q;
        const seen = d > -1 && d < 2.6;
        plane.style.visibility = seen ? 'visible' : 'hidden';
        if (!seen) return;
        const side = i % 2 ? 1 : -1;
        const ahead = Math.max(0, d), past = Math.max(0, -d);
        const x = tall ? side * ahead * 60 : -ahead * 34 + side * ahead * 12 + past * 30;
        plane.style.transform = `translate3d(${x}%, calc(-50% + ${(-ahead * 58 + past * 20).toFixed(2)}%), ${(-ahead * 1500 + past * 1050).toFixed(1)}px) rotateY(${(-side * ahead * 26 - past * 38 + (tall ? 0 : -7 * (1 - Math.min(1, ahead + past)))).toFixed(2)}deg) rotateZ(${(side * ahead * 5).toFixed(2)}deg)`;
        plane.style.opacity = d < 0 ? clamp(1 - past * 1.35) : clamp(1.25 - ahead * 0.5);
      });
      $('.projects').style.backgroundColor = ground(q / last);
      bars.forEach((b, i) => b.style.setProperty('--v', `${clamp(raw - i + (i === last && p > 0.99 ? 1 : 0)) * 100}%`));
      show(Math.round(q));
    };
    const st = ScrollTrigger.create({ trigger: '#projects', start: 'top top', end: 'bottom bottom', onUpdate: (s) => fly(s.progress), onRefresh: (s) => fly(s.progress) });
    // Keyboard: tabbing to a project's link brings that project forward.
    $('#projects').addEventListener('focusin', (e) => {
      const i = items.findIndex((p) => p.el.contains(e.target));
      if (i >= 0 && i !== active) lenis.scrollTo(st.start + ((st.end - st.start) * i) / (items.length - 1), { immediate: true });
    });
  }

  /* ---------- Experience: the years roll over ---------- */
  {
    const jobs = $$('.jobs article');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#experience', start: 'top top', end: 'bottom bottom', scrub: 0.4 } });
    gsap.set(jobs.slice(1), { autoAlpha: 0 });
    tl.to('.line i', { scaleX: 1, duration: 1, ease: 'none' }, 0);
    [0.22, 0.62].forEach((t, i) => {
      tl.to('.roll div', { yPercent: (-100 / 3) * (i + 1), duration: 0.16, ease: 'power3.inOut' }, t)
        .to(jobs[i].children, { autoAlpha: 0, y: -70, duration: 0.05, stagger: 0.01, ease: 'power2.in' }, t - 0.03)
        .set(jobs[i + 1], { autoAlpha: 1 }, t + 0.07)
        .from(jobs[i + 1].children, { autoAlpha: 0, y: 70, duration: 0.09, stagger: 0.012, ease: 'power2.out' }, t + 0.08);
    });
    gsap.from('.roll', { xPercent: -60, ease: 'none', scrollTrigger: { trigger: '#experience', start: 'top bottom', end: 'top top', scrub: true } });
  }

  /* ---------- Skills: five lines slide past each other ---------- */
  $$('.row').forEach((row, i) => {
    const line = $('dd', row);
    const away = () => innerWidth * (i % 2 ? 0.16 : 0.5);
    const home = () => -(line.scrollWidth - innerWidth * 0.9);
    const ends = i % 2 ? [() => Math.min(home(), 0), away] : [away, () => Math.min(home(), 0)];
    gsap.fromTo(line, { x: ends[0] }, { x: ends[1], ease: 'none', scrollTrigger: { trigger: '.skills', start: 'top 60%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
  });
  // Lines lean into fast scrolling.
  {
    const lean = gsap.quickTo('.row dd', 'skewX', { duration: 0.5, ease: 'power3' });
    ScrollTrigger.create({ trigger: '.skills', start: 'top bottom', end: 'bottom top', onUpdate: (s) => lean(gsap.utils.clamp(-14, 14, s.getVelocity() / -160)), onToggle: () => lean(0) });
    ScrollTrigger.addEventListener('scrollEnd', () => lean(0));
  }

  /* ---------- Contact ---------- */
  gsap.from('.contact .stick > *', { y: 80, autoAlpha: 0, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '#contact', start: 'top 45%', end: 'top top', scrub: true } });

  /* ---------- Buttons lean toward the pointer ---------- */
  if (matchMedia('(hover: hover)').matches) {
    for (const b of $$('.btn')) {
      const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
      const y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.x - r.width / 2) * 0.28); y((e.clientY - r.y - r.height / 2) * 0.4); });
      b.addEventListener('pointerleave', () => { x(0); y(0); });
    }
  }

  /* ---------- 3D stage ---------- */
  const photo = $('.flat');
  Promise.all([import('./stage.js'), photo.decode()])
    .then(([{ createStage }]) => createStage($('#stage'), photo, progress))
    .catch(() => document.documentElement.classList.add('no-stage'));

  ScrollTrigger.refresh();
}

/* ---------- One illustration per piece of work, drawn by scrolling ---------- */
function illustrate(cards) {
  const drive = (i, build) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: cards[i], start: 'top 45%', end: () => `top+=${innerHeight * 0.42} top`, scrub: 0.5 } });
    build(tl, cards[i]);
  };
  const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const scramble = (target, p) => [...target].map((c, i) => (c === '-' || i / target.length < p ? c : glyphs[Math.floor(Math.random() * glyphs.length)])).join('');

  // A subscription moving through its life
  drive(0, (tl, card) => {
    const word = $('#life-word'), key = $('#life-key');
    const names = ['Active', 'Expiring', 'Grace', 'Renewed'];
    const s = { p: 0 };
    tl.fromTo($('.life-arc', card), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0)
      .fromTo($('.life-hand', card), { rotation: 0, svgOrigin: '280 280' }, { rotation: 360, duration: 1, ease: 'none' }, 0)
      .to(s, { p: 1, duration: 1, ease: 'none', onUpdate: () => {
        word.textContent = names[Math.min(3, Math.floor(s.p * 4))];
        key.textContent = scramble('AES-ENCRYPTED', s.p * 1.15);
      } }, 0);
  });

  // Signing in
  drive(1, (tl, card) => {
    tl.from($('.panel', card), { rotationY: -38, rotationX: 14, y: 80, duration: 0.3, ease: 'power2.out' }, 0)
      .from($('.typed', card), { width: 0, duration: 0.2, ease: 'steps(11)' }, 0.18)
      .from($$('.dots i', card), { scale: 0, duration: 0.05, stagger: 0.022 }, 0.38)
      .from($$('.code i', card), { yPercent: 60, autoAlpha: 0, duration: 0.07, stagger: 0.035, ease: 'back.out(2)' }, 0.58)
      .to($$('.go em', card), { yPercent: -100, duration: 0.1, ease: 'power3.inOut' }, 0.88);
  });

  // One login with a key, one without
  drive(2, (tl, card) => {
    const label = $('#hash-ok');
    const s = { p: 0 };
    tl.to(s, { p: 1, duration: 0.35, ease: 'none', onUpdate: () => { label.textContent = s.p < 0.02 ? 'no key' : scramble('hash-key', s.p); } }, 0)
      .fromTo($$('.lane', card), { strokeDashoffset: 1 }, { strokeDashoffset: (i) => (i ? 0.45 : 0), duration: 0.7, ease: 'none' }, 0.2)
      .to($('.tok.ok', card), { x: 230, duration: 0.3, ease: 'none' }, 0.2)
      .to($('.tok.no', card), { x: 222, duration: 0.3, ease: 'none' }, 0.2)
      .to($$('.gate rect', card)[0], { attr: { height: 60 }, duration: 0.12, ease: 'power3.inOut' }, 0.5)
      .to($('.tok.ok', card), { x: 470, duration: 0.28, ease: 'power2.inOut' }, 0.62)
      .to($('.tok.no', card), { x: 130, rotation: -7, transformOrigin: '50% 50%', duration: 0.2, ease: 'back.out(3)' }, 0.52)
      .from($$('.verdict', card), { autoAlpha: 0, x: -30, duration: 0.12, stagger: -0.12 }, 0.72);
  });

  // Building a plugin on the canvas
  drive(3, (tl, card) => {
    const nodes = $$('.node', card), wires = $$('.wire', card), cursor = $('.cursor', card);
    tl.set(cursor, { x: 560, y: 480 }, 0);
    nodes.slice(0, 3).forEach((n, i) => {
      tl.from(n, { x: 330, y: 120 - i * 60, scale: 0.6, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.13, ease: 'power2.out' }, i * 0.14)
        .to(cursor, { x: 190, y: 130 + i * 144, duration: 0.13, ease: 'power2.out' }, i * 0.14);
    });
    tl.from(nodes[3], { scale: 0, transformOrigin: '50% 50%', duration: 0.16, ease: 'back.out(1.8)' }, 0.44)
      .fromTo(wires.slice(0, 3), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.18, stagger: 0.05, ease: 'none' }, 0.55)
      .to(cursor, { x: 560, y: 290, duration: 0.25, ease: 'power2.inOut' }, 0.55)
      .fromTo(wires[3], { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.1, ease: 'none' }, 0.83)
      .from(nodes[4], { autoAlpha: 0, y: -30, duration: 0.1 }, 0.9);
  });
}
