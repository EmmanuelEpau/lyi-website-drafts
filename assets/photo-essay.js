(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function enhanceEssay(essay) {
    const track = essay.querySelector('.lyi-photo-track');
    const heading = essay.querySelector('h2');
    const slides = track ? [...track.children].filter(slide => slide.classList.contains('lyi-photo-slide')) : [];
    if (!heading || slides.length < 2) return;

    const controls = document.createElement('div');
    controls.className = 'lyi-photo-controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Photo essay controls');

    function button(text, className) {
      const element = document.createElement('button');
      element.type = 'button';
      element.textContent = text;
      element.className = className;
      return element;
    }

    const previous = button('Previous', 'lyi-photo-previous');
    const next = button('Next', 'lyi-photo-next');
    const status = document.createElement('p');
    status.className = 'lyi-photo-position';
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    controls.append(previous, status, next);
    track.before(controls);

    let active = -1;
    let scrollFrame = 0;
    const compact = window.matchMedia('(max-width: 560px)');

    function fitActiveChapter() {
      track.style.blockSize = compact.matches && active >= 0
        ? `${Math.ceil(slides[active].getBoundingClientRect().height + track.offsetHeight - track.clientHeight)}px`
        : '';
    }

    function select(index) {
      if (active === index) return;
      active = index;
      previous.setAttribute('aria-disabled', String(index === 0));
      next.setAttribute('aria-disabled', String(index === slides.length - 1));
      const title = slides[index].querySelector('h3')?.textContent.trim();
      status.textContent = `${index + 1} of ${slides.length}${title ? ` · ${title}` : ''}`;
      slides.forEach((slide, position) => {
        slide.inert = position !== index && !slide.contains(document.activeElement);
      });
      fitActiveChapter();
    }

    function navigate(direction) {
      const destination = active + direction;
      if (destination < 0 || destination >= slides.length) return;
      track.scrollTo({left: slides[destination].offsetLeft, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }

    function updatePosition() {
      scrollFrame = 0;
      const position = track.scrollLeft;
      const nearest = slides.reduce((best, slide, index) =>
        Math.abs(slide.offsetLeft - position) < Math.abs(slides[best].offsetLeft - position) ? index : best, 0);
      select(nearest);
    }

    previous.addEventListener('click', () => navigate(-1));
    next.addEventListener('click', () => navigate(1));
    track.addEventListener('scroll', () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updatePosition);
    }, {passive: true});
    track.addEventListener('keydown', event => {
      if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      navigate(event.key === 'ArrowLeft' ? -1 : 1);
    });
    track.addEventListener('focusout', event => {
      const leaving = slides.find(slide => slide.contains(event.target));
      if (leaving && leaving !== slides[active] && !leaving.contains(event.relatedTarget)) leaving.inert = true;
    });
    track.tabIndex = 0;
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', 'Photo essay scenes');
    if (heading.id) {
      essay.setAttribute('aria-labelledby', heading.id);
      essay.setAttribute('aria-roledescription', 'carousel');
    }
    essay.classList.add('is-photo-essay-enhanced');
    updatePosition();
    compact.addEventListener('change', fitActiveChapter);
    let trackWidth = track.clientWidth;
    const observer = new ResizeObserver(() => {
      if (trackWidth !== track.clientWidth) {
        trackWidth = track.clientWidth;
        track.scrollTo({left: slides[active].offsetLeft, behavior: 'instant'});
      }
      fitActiveChapter();
    });
    observer.observe(track);
    slides.forEach(slide => observer.observe(slide));
  }

  document.querySelectorAll('.lyi-photo-essay').forEach(enhanceEssay);
})();
