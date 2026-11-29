(() => {
  const showcase = document.querySelector('#research-films');
  const films = Array.from(showcase.querySelectorAll('.film-choice'), choice => {
    const panel = document.querySelector(choice.hash);
    return {
      choice,
      panel,
      preview: panel.querySelector('video'),
      toggle: panel.querySelector('.preview-toggle'),
      fullLink: panel.querySelector('.full-film')
    };
  });
  const dialog = document.querySelector('.film-dialog');
  const player = dialog.querySelector('video');
  const errorMessage = dialog.querySelector('p');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const allowsAutoplay = () => !motion.matches && !connection?.saveData;
  let autoplayAllowed = allowsAutoplay();
  let wantsPlayback = autoplayAllowed;
  let inView = !('IntersectionObserver' in window);
  let current;

  function syncPreview() {
    const { preview, toggle } = current;
    const shouldPlay = wantsPlayback && inView && !document.hidden && !dialog.open;
    toggle.disabled = Boolean(preview.error);
    if (toggle.disabled) {
      toggle.textContent = 'Preview unavailable';
      return;
    }
    toggle.textContent = shouldPlay ? 'Pause previews' : 'Play previews';
    if (!shouldPlay) {
      preview.pause();
      return;
    }
    if (!preview.hasAttribute('src')) preview.src = preview.dataset.src;
    preview.play().catch(error => {
      if (current.preview !== preview || error.name === 'AbortError') return;
      wantsPlayback = false;
      syncPreview();
    });
  }

  function selectFilm(film) {
    if (current !== film) {
      if (current) current.preview.pause();
      current = film;
      for (const item of films) {
        item.panel.hidden = item !== film;
        item.choice.setAttribute('aria-current', String(item === film));
      }
      if (film.preview.readyState > 0) film.preview.currentTime = 0;
    }
    syncPreview();
  }

  for (const [index, film] of films.entries()) {
    film.toggle.hidden = false;
    film.choice.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectFilm(film);
    });
    film.toggle.addEventListener('click', () => {
      wantsPlayback = !wantsPlayback;
      syncPreview();
    });
    film.preview.addEventListener('ended', () => {
      if (current !== film || !wantsPlayback) return;
      // Keep the actions for this paper in place while someone is using them.
      if (film.panel.contains(document.activeElement)) {
        wantsPlayback = false;
        syncPreview();
        return;
      }
      selectFilm(films[(index + 1) % films.length]);
    });
    film.preview.addEventListener('error', () => {
      if (current === film) syncPreview();
    });
    film.fullLink.addEventListener('click', event => {
      if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.querySelector('h2').textContent = film.panel.dataset.title;
      errorMessage.hidden = true;
      errorMessage.querySelector('a').href = film.fullLink.href;
      player.poster = film.preview.poster;
      dialog.showModal();
      syncPreview();
      player.src = film.fullLink.href;
      player.play().catch(() => { /* Native controls allow manual playback. */ });
    });
  }

  player.addEventListener('error', () => { errorMessage.hidden = false; });
  dialog.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    syncPreview();
  });

  const filmFromHash = () => films.find(film => film.choice.hash === location.hash);
  selectFilm(filmFromHash() || films[0]);
  showcase.classList.add('film-ready');
  window.addEventListener('hashchange', () => {
    const target = filmFromHash();
    if (target) selectFilm(target);
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPreview();
    });
    observer.observe(showcase.querySelector('.film-stage'));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) player.pause();
    syncPreview();
  });
  function applyPreference() {
    if (autoplayAllowed === allowsAutoplay()) return;
    autoplayAllowed = allowsAutoplay();
    wantsPlayback = autoplayAllowed;
    syncPreview();
  }
  motion.addEventListener('change', applyPreference);
  connection?.addEventListener('change', applyPreference);
})();
