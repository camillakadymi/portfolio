const art = document.querySelector('.art');
const logo = document.querySelector('.logo img');
const sun = document.querySelector('.sun');
const idea = document.querySelector('.idea');
const track = document.querySelector('.track');
track.append(track.firstElementChild.cloneNode(true));

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.max(0, Math.min(1, value));
let frame;
function paint() {
  frame = null;
  const distance = motion.matches ? 0 : Math.min(scrollY, art.offsetHeight);
  const reveal = clamp((innerHeight - logo.getBoundingClientRect().top) / logo.offsetHeight);
  const brightness = clamp((innerHeight - idea.getBoundingClientRect().top) / Math.min(innerHeight * .55, idea.offsetHeight));
  art.style.setProperty('--shift', -distance * .22 + 'px');
  logo.style.opacity = motion.matches ? 1 : reveal * reveal * (3 - 2 * reveal);
  sun.style.opacity = motion.matches ? 1 : brightness;
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint);
}
window.addEventListener('scroll', schedule, { passive:true });
window.addEventListener('resize', schedule);
motion.addEventListener('change', schedule);
new ResizeObserver(schedule).observe(document.body);
paint();
