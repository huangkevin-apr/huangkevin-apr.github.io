// First screen: the DualView film plays muted on arrival, with sound on request.
(() => {
  const cover = document.querySelector('#dualview');
  if (!cover) return;
  const video = cover.querySelector('video');
  const soundButton = cover.querySelector('.cover-sound');
  const soundLabel = soundButton.querySelector('span');
  const pauseButton = cover.querySelector('.cover-pause');
  const nav = document.querySelector('nav');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const allowsAutoplay = () => !motion.matches && !connection?.saveData;

  let wantsPlayback = allowsAutoplay();
  let userChose = false;   // once someone presses a button, stop following system preferences
  let heardSound = false;  // the first "Watch with sound" restarts the film from the beginning
  let inView = !('IntersectionObserver' in window);

  function loadSource() {
    if (video.hasAttribute('src')) return;
    const pixels = window.innerWidth * (window.devicePixelRatio || 1);
    video.src = pixels >= 1400 && !connection?.saveData ? video.dataset.srcHd : video.dataset.srcSd;
  }

  function render() {
    pauseButton.hidden = false;
    pauseButton.textContent = wantsPlayback ? 'Pause' : 'Play';
    soundLabel.textContent = !heardSound ? 'Watch with sound' : video.muted ? 'Unmute' : 'Mute';
  }

  function sync() {
    const dialogOpen = document.querySelector('.film-dialog')?.open;
    if (wantsPlayback && inView && !document.hidden && !dialogOpen) {
      loadSource();
      video.play().catch(error => {
        if (error.name === 'AbortError') return;
        // Autoplay was refused (for example in a power-saving mode): wait for a click.
        wantsPlayback = false;
        render();
      });
    } else {
      video.pause();
    }
    render();
  }

  soundButton.addEventListener('click', () => {
    userChose = true;
    loadSource();
    if (!heardSound) {
      heardSound = true;
      video.currentTime = 0;
      video.muted = false;
      wantsPlayback = true;
    } else {
      video.muted = !video.muted;
    }
    sync();
  });

  pauseButton.addEventListener('click', () => {
    userChose = true;
    wantsPlayback = !wantsPlayback;
    sync();
  });

  video.addEventListener('ended', () => {
    // Loop quietly after a full viewing so the cover never sits on a frozen frame.
    video.muted = true;
    video.currentTime = 0;
    sync();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.35;
      sync();
    }, { threshold: [0, 0.35] }).observe(cover);
  }

  // The navigation bar turns dark while it sits on top of the film.
  let ticking = false;
  function updateNav() {
    ticking = false;
    nav.classList.toggle('nav-dark', cover.getBoundingClientRect().bottom > nav.offsetHeight);
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateNav); }
  }, { passive: true });
  updateNav();

  document.addEventListener('visibilitychange', sync);
  // Pause the cover while a full film from the research section is open.
  const dialog = document.querySelector('.film-dialog');
  if (dialog) {
    new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }

  function applyPreference() {
    if (userChose) return;
    wantsPlayback = allowsAutoplay();
    sync();
  }
  motion.addEventListener('change', applyPreference);
  connection?.addEventListener('change', applyPreference);

  sync();
})();
