const chapters = document.querySelector('.chapters');
const links = [...chapters.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
const artwork = document.querySelector('.art');
const results = document.querySelector('#results');
const reel = document.querySelector('.reel');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const track = reel.querySelector('.track');
track.append(track.firstElementChild.cloneNode(true));

function resize() {
  document.documentElement.style.setProperty('--nav-height', chapters.offsetHeight + 'px');
  reel.style.setProperty('--zoom', Math.max(.65, Math.min(innerWidth / 1440, 1.3)));
  schedule();
}

let frame;
function paint() {
  frame = null;
  const line = chapters.offsetHeight + innerHeight * .15;
  const current = sections.findIndex(section => {
    const rect = section.getBoundingClientRect();
    return rect.top <= line && rect.bottom > line;
  });
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const hero = artwork.getBoundingClientRect();
  const bounds = results.getBoundingClientRect();
  const progress = (innerHeight - bounds.top) / (innerHeight + bounds.height);
  artwork.style.setProperty('--shift', motion.matches ? '0px' : -Math.min(scrollY, hero.height) * .22 + 'px');
  results.style.setProperty('--spread', motion.matches ? '0px' : (Math.max(0, Math.min(1, progress)) - .5) * 7 + 'vw');
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint);
}
window.addEventListener('scroll', schedule, { passive:true });
window.addEventListener('resize', resize);
motion.addEventListener('change', schedule);
new ResizeObserver(resize).observe(chapters);
resize();

for (const video of document.querySelectorAll('video')) {
  let visible = false;
  let pausedByUser = false;
  function sync() {
    if (!visible || document.hidden) video.pause();
    else if (!motion.matches && !pausedByUser) video.play().catch(() => video.controls = true);
  }
  video.addEventListener('pause', () => {
    if (visible && !document.hidden) pausedByUser = true;
  });
  video.addEventListener('play', () => pausedByUser = false);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => {
    if (motion.matches) video.pause();
    pausedByUser = false;
    sync();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .12;
    sync();
  }, { threshold: .12, rootMargin: '-80px 0px 0px' }).observe(video);
}
