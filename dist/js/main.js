/* Asad Zaman portfolio — scroll engine */

// ---------- Lenis smooth scroll ----------
const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// ---------- Hero: canvas frame-sequence scrub ----------
const FRAME_COUNT = 120;
const framePath = (i) => `assets/frames/frame_${String(i).padStart(4, '0')}.webp`;

const canvas = document.getElementById('orbit-canvas');
const ctx = canvas.getContext('2d');
const frames = new Array(FRAME_COUNT);
let framesLoaded = 0;
let currentFrame = 0;

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  drawFrame(currentFrame);
}

function drawFrame(index) {
  const img = frames[index];
  if (!img || !img.complete || !img.naturalWidth) return;
  currentFrame = index;
  const cw = canvas.width, ch = canvas.height;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = cw / ch;
  let dw, dh, dx, dy;
  if (cr > ir) { dw = cw; dh = cw / ir; dx = 0; dy = (ch - dh) / 2; }
  else { dh = ch; dw = ch * ir; dx = (cw - dw) / 2; dy = 0; }
  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

// Progressive preload: first frame immediately, then the rest
function preloadFrames() {
  for (let i = 0; i < FRAME_COUNT; i++) {
    const img = new Image();
    img.src = framePath(i);
    img.onload = () => {
      framesLoaded++;
      if (i === 0) drawFrame(0);
    };
    frames[i] = img;
  }
}

const hero = document.getElementById('hero');

function heroProgress() {
  const rect = hero.getBoundingClientRect();
  const total = hero.offsetHeight - window.innerHeight;
  return Math.min(1, Math.max(0, -rect.top / total));
}

// Hero title removed by request — the orbit clip plays unobstructed.

// ---------- Stats: count up on first view ----------
const stats = document.querySelectorAll('.stat');
let statsDone = false;
function animateStats() {
  if (statsDone) return;
  statsDone = true;
  stats.forEach((stat) => {
    const numEl = stat.querySelector('.stat__num');
    const target = parseInt(stat.dataset.count, 10);
    const prefix = stat.dataset.prefix || '';
    const suffix = stat.dataset.suffix || '';
    const dur = 1600;
    const t0 = performance.now();
    function tick(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      numEl.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
const statsObserver = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && animateStats()),
  { threshold: 0.4 }
);
statsObserver.observe(document.getElementById('stats'));

// ---------- Pillars: step through on scroll ----------
const pillarsSection = document.getElementById('pillars');
const pillarEls = document.querySelectorAll('.pillar');
const builderVideo = document.getElementById('builder-video');

function updatePillars() {
  const rect = pillarsSection.getBoundingClientRect();
  const total = pillarsSection.offsetHeight - window.innerHeight;
  const p = Math.min(1, Math.max(0, -rect.top / total));
  const step = Math.min(pillarEls.length - 1, Math.floor(p * pillarEls.length));
  pillarEls.forEach((el, i) => el.classList.toggle('active', i === step));
}

// ---------- Work cards: reveal ----------
const cards = document.querySelectorAll('.card');
const cardObserver = new IntersectionObserver(
  (entries) =>
    entries.forEach((e, idx) => {
      if (e.isIntersecting) {
        const i = [...cards].indexOf(e.target);
        setTimeout(() => e.target.classList.add('in'), i * 130);
        cardObserver.unobserve(e.target);
      }
    }),
  { threshold: 0.25 }
);
cards.forEach((c) => cardObserver.observe(c));

// ---------- Background videos: play when visible ----------
[builderVideo, document.getElementById('closer-video')].forEach((video) => {
  if (!video) return;
  const obs = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) video.play().catch(() => {});
        else video.pause();
      }),
    { threshold: 0.1 }
  );
  obs.observe(video);
});

// ---------- Builder sound toggle ----------
const soundBtn = document.getElementById('builder-sound');
if (soundBtn && builderVideo) {
  const iconOn = soundBtn.querySelector('.sound-toggle__on');
  const iconOff = soundBtn.querySelector('.sound-toggle__off');
  soundBtn.addEventListener('click', () => {
    builderVideo.muted = !builderVideo.muted;
    iconOn.style.display = builderVideo.muted ? 'none' : 'block';
    iconOff.style.display = builderVideo.muted ? 'block' : 'none';
    if (!builderVideo.muted) builderVideo.play().catch(() => {});
  });
}

// ---------- Main scroll loop ----------
lenis.on('scroll', () => {
  const p = heroProgress();
  const frame = Math.min(FRAME_COUNT - 1, Math.floor(p * FRAME_COUNT));
  drawFrame(frame);
  updatePillars();
});

window.addEventListener('resize', sizeCanvas);
sizeCanvas();
preloadFrames();
