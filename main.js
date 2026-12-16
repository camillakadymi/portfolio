const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hoverDevice = window.matchMedia('(hover: hover) and (pointer: fine)');

function enableHeroGradient() {
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', event => {
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--pointer-x', (event.clientX - bounds.left) + 'px');
    hero.style.setProperty('--pointer-y', (event.clientY - bounds.top) + 'px');
  });
  function updateWash() {
    const bounds = hero.getBoundingClientRect();
    const viewportTop = hero.parentElement.getBoundingClientRect().top;
    const top = hero.parentElement === document.body ? bounds.top : bounds.top - viewportTop;
    hero.style.setProperty('--wash', Math.max(0, Math.min(1, 1 + top / bounds.height)));
  }
  document.addEventListener('scroll', updateWash, {capture: true, passive: true});
  window.addEventListener('resize', updateWash);
  updateWash();
}

function enableHeroLinks() {
  document.querySelectorAll('.hero nav a').forEach(link => {
    let releaseTimer;
    link.addEventListener('click', () => {
      clearTimeout(releaseTimer);
      link.classList.add('is-pressed');
      releaseTimer = setTimeout(() => link.classList.remove('is-pressed'), 160);
    });
  });
}

function animateName() {
  const variants = ['Regular', 'Semibold', 'Black', 'BlackItalic', 'Bold', 'BoldItalic',
    'BookItalic', 'Italic', 'Light', 'LightItalic', 'SemiboldItalic', 'Inline', 'Open'];
  const timers = new WeakMap();
  function changeLetter(letter) {
    if (reducedMotion.matches) return;
    clearTimeout(timers.get(letter));
    const previous = letter.style.getPropertyValue('--variant');
    const choices = variants.map(name => '"Serif ' + name + '"').filter(name => name !== previous);
    letter.style.setProperty('--variant', choices[Math.floor(Math.random() * choices.length)]);
    letter.dataset.active = '';
  }
  function restoreLater(letter) {
    clearTimeout(timers.get(letter));
    timers.set(letter, setTimeout(() => delete letter.dataset.active, 1000));
  }
  document.querySelectorAll('.name-line').forEach(line => {
    const letters = Array.from(line.textContent, char => {
      const letter = document.createElement('span');
      letter.className = 'letter';
      letter.dataset.glyph = char;
      letter.textContent = char;
      letter.addEventListener('pointerenter', () => changeLetter(letter));
      letter.addEventListener('pointerleave', () => restoreLater(letter));
      letter.addEventListener('pointerup', event => {
        if (event.pointerType === 'touch') restoreLater(letter);
      });
      return letter;
    });
    const word = document.createElement('span');
    word.className = 'spread-word';
    word.append(...letters);
    line.replaceChildren(word);
    line.setAttribute('aria-hidden', 'true');
  });
}
function startMarquee(track, item) {
  const copy = item.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  track.append(copy);
  track.classList.add('loop');
}
function enableTabs() {
  const tabs = [...document.querySelectorAll('[role=tab]')];
  let revision = 0;
  let animation;
  async function select(current) {
    if (current.getAttribute('aria-selected') === 'true') return;
    const change = ++revision;
    const visible = document.querySelector('.resume-panel:not([hidden])');
    const next = document.getElementById(current.getAttribute('aria-controls'));
    const opacity = getComputedStyle(visible).opacity;
    animation?.cancel();
    tabs.forEach(tab => {
      tab.setAttribute('aria-selected', String(tab === current));
      tab.tabIndex = tab === current ? 0 : -1;
    });
    const options = {duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260,
      easing: 'ease-in-out', fill: 'both'};
    animation = visible.animate([{opacity}, {opacity:0}], options);
    await animation.finished.catch(() => {});
    if (change !== revision) return;
    visible.hidden = true;
    animation.cancel();
    next.hidden = false;
    measureSpacing();
    animation = next.animate([{opacity:0}, {opacity:1}], options);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      const destinations = { ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in destinations)) return;
      event.preventDefault();
      const next = tabs[destinations[event.key]];
      next.focus();
    });
  });
}
const meter = document.createElement('canvas').getContext('2d');
function measureSpacing() {
  if (!meter || !hoverDevice.matches) return;
  for (const title of document.querySelectorAll('.history dt')) {
    if (!title.clientWidth) continue;
    const style = getComputedStyle(title);
    meter.font = style.fontSize + ' ' + style.fontFamily;
    const name = title.textContent.toUpperCase();
    const available = title.clientWidth - meter.measureText(name).width;
    title.style.setProperty('--spread', Math.max(0, available / name.length - 1) + 'px');
  }
}
function enableValueReveal() {
  const rows = [...document.querySelectorAll('.value')];
  const heading = document.querySelector('#values h2');
  let pending = false;
  function paint() {
    pending = false;
    const headingBounds = heading.getBoundingClientRect();
    const viewport = heading.closest('#portfolio-review');
    const height = viewport ? viewport.clientHeight : innerHeight;
    const top = viewport ? viewport.getBoundingClientRect().top + viewport.clientTop : 0;
    const open = reducedMotion.matches || headingBounds.top + headingBounds.height / 2 <= top + height * .45;
    heading.parentElement.classList.toggle('values-open', open);
    heading.parentElement.classList.add('values-ready');
    for (const row of rows) {
      row.style.setProperty('--travel', (row.querySelector('.value-copy').offsetWidth / 2 + 8) + 'px');
    }
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(paint);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reducedMotion.addEventListener('change', schedule);
  new ResizeObserver(schedule).observe(document.body);
  schedule();
}

enableHeroGradient();
enableHeroLinks();
animateName();
startMarquee(document.querySelector('.ticker-track'), document.querySelector('.logo-run'));

enableTabs();
enableValueReveal();
document.fonts.ready.then(measureSpacing);
window.addEventListener('resize', measureSpacing);

// Keep each natural line intact while its letters spread on hover.
function enableTextSpread() {
  const title = document.querySelector('.hero h1');
  const paragraphs = [...document.querySelectorAll('.hero p,.bio p')];
  const originals = paragraphs.map(p => p.textContent.trim());
  const context = document.createElement('canvas').getContext('2d');
  function layout() {
    context.font = getComputedStyle(title).font;
    const titleWidth = Math.max(...[...title.children].map(line => context.measureText(line.textContent.toUpperCase()).width +
      line.textContent.length * parseFloat(getComputedStyle(title).letterSpacing)));
    paragraphs.forEach((p,index) => {
      if (!p.clientWidth) return;
      const style = getComputedStyle(p);
      context.font = style.font;
      context.letterSpacing = style.letterSpacing;
      const width = p.clientWidth;
      const lines = [];
      let current = '';
      for (const word of originals[index].split(/ +/)) {
        const candidate = current ? current + ' ' + word : word;
        if (current && context.measureText(candidate).width > width) {
          lines.push(current);
          current = word;
        } else current = candidate;
      }
      lines.push(current);
      p.replaceChildren(...lines.map(line => {
        const row = document.createElement('span');
        row.className = 'spread-line';
        row.textContent = line;
        const target = index === 0 ? Math.min(titleWidth, title.clientWidth) : title.clientWidth;
        const spacing = parseFloat(style.letterSpacing) || 0;
        row.style.setProperty('--tracking', (spacing + Math.max(0,target-context.measureText(line).width)/line.length)+'px');
        return row;
      }));
    });
    context.letterSpacing = '0px';
  }
  const observer = new ResizeObserver(layout);
  paragraphs.forEach(p => observer.observe(p));
  document.fonts.ready.then(layout);
}
enableTextSpread();

function steerTicker() {
  const track = document.querySelector('.ticker-track');
  const group = track.firstElementChild;
  let rate = 1;
  let offset = 0;
  let previous = 0;
  let frame;
  function move(time) {
    const width = group.offsetWidth;
    if (previous && width) {
      offset = ((offset + Math.min(time - previous, 100) * rate * width / 40000) % width + width) % width;
      track.style.transform = 'translateX(' + -offset + 'px)';
    }
    previous = time;
    frame = requestAnimationFrame(move);
  }
  function start() {
    cancelAnimationFrame(frame);
    previous = 0;
    track.classList.remove('loop');
    if (!reducedMotion.matches) frame = requestAnimationFrame(move);
  }
  document.addEventListener('pointermove', event => {
    const fraction = event.clientX / document.documentElement.clientWidth;
    rate = fraction < .15 ? 1.2 : fraction > .85 ? -1.2 : 1;
  });
  document.addEventListener('pointerleave', () => { rate = 1; });
  reducedMotion.addEventListener('change', start);
  start();
}
steerTicker();

if (!reducedMotion.matches) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],
        {duration:650,easing:'cubic-bezier(.22,1,.36,1)'});
      entrance.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.ticker,.band,.project,.resume-controls button,.download,.portrait-wrap,.bio p,.history > div,.school-marks img,.values-intro,.value').forEach(el => entrance.observe(el));
}
