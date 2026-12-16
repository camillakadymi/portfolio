const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.min(1, Math.max(0, value));

function enableScrollMotion() {
  const hero = document.querySelector('.mws-hero');
  const cover = document.querySelector('.mws-cover');
  const results = document.querySelector('.mws-results');
  let frame;

  function paint() {
    frame = null;
    const viewport = window.innerHeight;
    const enabled = !motionPreference.matches;
    const heroProgress = enabled ? clamp(window.scrollY / hero.offsetHeight) : 0;
    const coverProgress = enabled ? clamp((viewport * .97 - cover.getBoundingClientRect().top) / (viewport * .72)) : 1;
    const resultBounds = results.getBoundingClientRect();
    const resultProgress = enabled ? clamp((viewport - resultBounds.top) / (viewport + resultBounds.height)) - .5 : 0;

    hero.style.setProperty('--mws-drift', -hero.clientWidth * .16 * heroProgress + 'px');
    cover.style.setProperty('--mws-cover-scale', .52 + .48 * coverProgress);
    cover.style.setProperty('--mws-cover-rise', (1 - coverProgress) * 47 + '%');
    cover.style.setProperty('--mws-cover-opacity', clamp(coverProgress * 3));
    results.style.setProperty('--mws-scroll-offset', resultProgress * 72 + 'px');
  }

  function schedule() {
    if (frame == null) frame = requestAnimationFrame(paint);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  motionPreference.addEventListener('change', schedule);
  paint();
}

function enableGallery() {
  const gallery = document.querySelector('.mws-gallery');
  const stage = gallery.querySelector('.mws-slides');
  const slides = [...stage.querySelectorAll('img')];
  const bars = [...gallery.querySelectorAll('.mws-gallery-bars button')];
  const toggle = gallery.querySelector('.mws-gallery-toggle');
  const status = gallery.querySelector('[role="status"]');
  const fade = { duration: 500, easing: 'ease-in-out' };
  let active = 0;
  let target = 0;
  let revision = 0;
  let animation;
  let timer;
  let inView = false;
  let autoEnabled = !motionPreference.matches;
  let gesture;

  function render(index, announce) {
    slides[active].hidden = true;
    bars[active].removeAttribute('aria-current');
    active = index;
    slides[active].hidden = false;
    bars[active].setAttribute('aria-current', 'true');
    if (announce) status.textContent = 'Слайд ' + (active + 1) + ' из ' + slides.length + '. ' + slides[active].alt;
  }

  async function show(index, announce = true) {
    const next = (index + slides.length) % slides.length;
    if (next === target) return;

    target = next;
    const request = ++revision;
    animation?.cancel();
    slides[next].loading = 'eager';
    await slides[next].decode().catch(() => {});
    if (request !== revision || next === active) return;

    if (!motionPreference.matches) {
      animation = slides[active].animate([{ opacity: 1 }, { opacity: 0 }], {
        ...fade, fill: 'forwards'
      });
      await animation.finished.catch(() => {});
      if (request !== revision) return;
    }

    animation?.cancel();
    render(next, announce);
    if (!motionPreference.matches) {
      animation = slides[active].animate([{ opacity: 0 }, { opacity: 1 }], fade);
    }
  }

  function scheduleAuto() {
    clearInterval(timer);
    const focus = document.activeElement;
    if (autoEnabled && inView && !document.hidden && (!gallery.contains(focus) || focus === toggle)) {
      timer = setInterval(() => show(target + 1, false), 3000);
    }
  }

  function updateAuto() {
    toggle.toggleAttribute('data-playing', autoEnabled);
    toggle.setAttribute('aria-label', autoEnabled ? 'Приостановить автопрокрутку' : 'Запустить автопрокрутку');
    scheduleAuto();
  }

  bars.forEach((bar, index) => bar.addEventListener('click', () => show(index)));
  toggle.addEventListener('click', () => {
    autoEnabled = !autoEnabled;
    updateAuto();
  });

  gallery.addEventListener('focusin', scheduleAuto);
  gallery.addEventListener('focusout', () => queueMicrotask(scheduleAuto));
  document.addEventListener('visibilitychange', scheduleAuto);
  motionPreference.addEventListener('change', () => {
    autoEnabled = !motionPreference.matches;
    updateAuto();
  });

  gallery.addEventListener('keydown', event => {
    const steps = { ArrowLeft: -1, ArrowRight: 1 };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    show(target + steps[event.key]);
  });

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.pointerType !== 'touch') return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  stage.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const horizontal = event.clientX - gesture.x;
    const vertical = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(horizontal) >= 38 && Math.abs(horizontal) > Math.abs(vertical) * 1.3) {
      show(target + (horizontal < 0 ? 1 : -1));
      scheduleAuto();
    }
  });

  stage.addEventListener('pointercancel', event => {
    if (gesture?.id === event.pointerId) gesture = null;
  });

  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    slides.forEach(slide => { slide.loading = 'eager'; });
    preload.disconnect();
  }, { rootMargin: '350px' });
  preload.observe(stage);

  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .35;
    scheduleAuto();
  }, { threshold: .35 });
  visibility.observe(stage);

  gallery.querySelector('.mws-gallery-controls').hidden = false;
  updateAuto();
}

function enableReceptionVideo() {
  const video = document.querySelector('.mws-reception video');
  const toggle = document.querySelector('.mws-video-toggle');
  let visible = false;
  let playingAllowed = !motionPreference.matches;

  function updatePlayback() {
    if (visible && playingAllowed && !document.hidden) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function updateButton() {
    toggle.toggleAttribute('data-playing', !video.paused);
    toggle.setAttribute('aria-label', video.paused ? 'Воспроизвести видео' : 'Приостановить видео');
  }

  toggle.addEventListener('click', () => {
    playingAllowed = video.paused;
    updatePlayback();
  });
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  document.addEventListener('visibilitychange', updatePlayback);
  motionPreference.addEventListener('change', () => {
    playingAllowed = !motionPreference.matches;
    updatePlayback();
  });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .35;
    updatePlayback();
  }, { threshold: .35 });
  observer.observe(video);

  video.controls = false;
  toggle.hidden = false;
}

enableScrollMotion();
enableGallery();
enableReceptionVideo();
