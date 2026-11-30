// Shared behaviour for all four review directions. Every direction lives under its own
// folder (/field-journal/, /club-network/ ...), so links and the search index are read
// relative to document.documentElement.dataset.base.
(() => {
  const base = document.documentElement.dataset.base || '';

  // A question link should reveal its answer, including when opened from a bookmark.
  const faqIndex = document.querySelector('.utility-index');
  if (faqIndex) {
    const questions = [...faqIndex.querySelectorAll('a[href^="#"]')];
    const showAnswer = (hash) => {
      if (!questions.some((link) => link.hash === hash)) return;
      const answer = document.getElementById(hash.slice(1));
      if (answer?.tagName === 'DETAILS') answer.open = true;
    };
    questions.forEach((link) => link.addEventListener('click', () => showAnswer(link.hash)));
    window.addEventListener('hashchange', () => showAnswer(location.hash));
    showAnswer(location.hash);
  }

  // On phones, fetch a photograph near the visible page instead of several screens ahead.
  const phonePhotos = document.querySelectorAll('source[data-phone-srcset]');
  if (phonePhotos.length) {
    const load = (source) => {
      source.srcset = source.dataset.phoneSrcset;
    };
    if ('IntersectionObserver' in window) {
      const deferred = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          load(entry.target.parentElement.querySelector('source[data-phone-srcset]'));
          deferred.unobserve(entry.target);
        }
      }, { rootMargin: '96px 0px' });
      for (const source of phonePhotos) {
        // Observe the sized image. The source element itself has no box on the page.
        const image = source.parentElement.querySelector('img');
        deferred.observe(image);
      }
    } else {
      for (const source of phonePhotos) load(source);
    }
  }

  // The library list stays visible without scripting. Filtering only changes which records are shown.
  const library = document.querySelector('[data-resource-library]');
  const resourceType = library?.querySelector('#resource-type');
  resourceType?.addEventListener('change', () => {
    let visible = 0;
    for (const entry of library.querySelectorAll('[data-doc-type]')) {
      entry.hidden = resourceType.value !== '' && entry.dataset.docType !== resourceType.value;
      if (!entry.hidden) visible += 1;
    }
    library.querySelector('[data-resource-status]').textContent = `${visible} documents shown`;
  });

  // Review switcher: carry a search query across to the same page in another direction.
  if (location.search) {
    for (const link of document.querySelectorAll('.review-switch nav a[href$="/search/"]')) link.href += location.search;
  }

  // Menu: any <details data-menu> closes on Escape and returns focus to its summary.
  // It also closes when the visitor clicks elsewhere or tabs out of it, and only one is open at a time.
  const menus = [...document.querySelectorAll('details[data-menu]')];
  for (const menu of menus) {
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus();
      }
    });
    menu.addEventListener('toggle', () => {
      if (menu.open) for (const other of menus) if (other !== menu && other.open) other.open = false;
    });
    menu.addEventListener('focusout', (event) => {
      if (menu.open && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }
  document.addEventListener('click', (event) => {
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  // Films: buttons with data-video load YouTube only when the visitor asks.
  let closeOpenPlayer = null;
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && closeOpenPlayer) closeOpenPlayer();
  });
  for (const button of document.querySelectorAll('button[data-video]')) {
    const id = button.dataset.video;
    if (!/^[\w-]{11}$/.test(id)) continue;
    button.addEventListener('click', () => {
      closeOpenPlayer?.();
      const stage = document.createElement('div');
      const loading = document.createElement('p');
      loading.className = 'video-loading';
      loading.textContent = 'Loading the film from YouTube…';
      const close = document.createElement('button');
      const frame = document.createElement('iframe');
      stage.className = 'video-stage';
      close.type = 'button';
      close.className = 'video-close';
      close.textContent = 'Close video';
      frame.title = (button.getAttribute('aria-label') || 'YouTube video').replace(/^Play\s+/, '');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&controls=1&playsinline=1&fs=1`;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.addEventListener('load', () => loading.remove(), { once: true });
      stage.append(loading, close, frame);
      button.hidden = true;
      button.after(stage);
      close.focus();
      const closePlayer = () => {
        stage.remove();
        button.hidden = false;
        button.focus();
        closeOpenPlayer = null;
      };
      closeOpenPlayer = closePlayer;
      close.addEventListener('click', closePlayer);
    });
  }

  // Photos still hosted on LYI's own site can fail to load. Hide the empty frame and its
  // "View larger" button instead of leaving a blank box on the page.
  const hideBroken = (image) => {
    const holder = image.closest('figure') || (image.parentElement?.tagName === 'A' ? image.parentElement : image);
    holder.hidden = true;
    holder.nextElementSibling?.classList?.contains('photo-enlarge') && (holder.nextElementSibling.hidden = true);
  };
  // The i0.wp.com copy can refuse busy traffic; try the file on LYI's own host once first.
  const retryOrHide = (image) => {
    const src = image.getAttribute('src') || '';
    const direct = src.match(/^https:\/\/i\d\.wp\.com\/(laudato-youthinitiative\.org\/[^?]+)/);
    if (direct && !image.dataset.retried) {
      image.dataset.retried = '1';
      image.removeAttribute('srcset');
      image.src = `https://${direct[1]}`;
      return;
    }
    hideBroken(image);
  };
  for (const image of document.querySelectorAll('main img[referrerpolicy="no-referrer"]')) {
    image.addEventListener('error', () => retryOrHide(image));
    if (image.complete && image.naturalWidth === 0 && image.getAttribute('src')) retryOrHide(image);
  }

  // A missing magazine thumbnail should leave room for its title.
  for (const image of document.querySelectorAll('.feat-toc img')) {
    image.addEventListener('error', () => { image.hidden = true; });
    if (image.complete && image.naturalWidth === 0) image.hidden = true;
  }

  // Photo viewer: images inside [data-viewer] open larger in a dialog.
  const viewerScope = document.querySelectorAll('[data-viewer] figure img, [data-viewer] img.inline-source-photo');
  if (viewerScope.length) {
    const dialog = document.createElement('dialog');
    const close = document.createElement('button');
    const prev = document.createElement('button');
    const next = document.createElement('button');
    const large = document.createElement('img');
    const caption = document.createElement('p');
    dialog.className = 'photo-viewer';
    caption.id = 'photo-viewer-caption';
    dialog.setAttribute('aria-labelledby', caption.id);
    close.type = prev.type = next.type = 'button';
    close.textContent = 'Close photo';
    prev.textContent = 'Previous photo';
    next.textContent = 'Next photo';
    prev.className = 'photo-prev';
    next.className = 'photo-next';
    dialog.append(close, large, caption, prev, next);
    document.body.append(dialog);
    let opener = null;
    let current = -1;
    const entries = [];
    const show = (index) => {
      const entry = entries[(index + entries.length) % entries.length];
      current = entries.indexOf(entry);
      large.src = entry.image.dataset.large || entry.image.currentSrc || entry.image.src;
      large.alt = entry.image.alt;
      caption.textContent = entry.text || entry.image.alt || 'Photograph';
      prev.hidden = next.hidden = entries.length < 2;
    };
    close.addEventListener('click', () => dialog.close());
    prev.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(current - 1);
      if (event.key === 'ArrowRight') show(current + 1);
    });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => opener?.focus());
    for (const image of viewerScope) {
      // Film posters are play controls, not photographs to enlarge.
      if (image.closest('button, .review-video, .story-video')) continue;
      const figure = image.closest('figure');
      const text = figure?.querySelector('figcaption')?.textContent.trim() || image.alt || '';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'photo-enlarge';
      button.textContent = 'View larger';
      button.setAttribute('aria-label', `View larger photo${text ? `: ${text}` : ''}`);
      (figure || image.parentElement).append(button);
      const index = entries.push({ image, text }) - 1;
      button.addEventListener('click', (event) => {
        event.preventDefault();
        opener = button;
        show(index);
        dialog.showModal();
        close.focus();
      });
    }
  }

  // Club filter: a search box and group buttons over [data-club-card] items.
  for (const filter of document.querySelectorAll('[data-club-filter]')) {
    const input = filter.querySelector('input[type="search"]');
    const region = filter.querySelector('#club-region');
    const groups = filter.querySelectorAll('button[data-group]');
    const scope = document.querySelector(filter.dataset.clubFilter || 'main');
    const cards = scope.querySelectorAll('[data-club-card]');
    const sections = scope.querySelectorAll('[data-club-section]');
    const status = filter.querySelector('[role="status"]');
    let group = 'all';
    const normalize = (text) => (text || '').normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase();
    const groupLabel = (g) => [...groups].find((b) => b.dataset.group === g)?.textContent.trim().toLowerCase() || 'this kind';
    const empty = document.createElement('div');
    empty.className = 'club-empty';
    empty.hidden = true;
    (status || filter).after(empty);
    const preset = new URLSearchParams(location.search).get('q');
    if (preset && input) input.value = preset.slice(0, 80);
    const apply = () => {
      const raw = input?.value.trim() || '';
      const query = normalize(raw);
      let shown = 0;
      let elsewhere = 0;
      for (const card of cards) {
        const textOk = (!query || normalize(card.textContent).includes(query))
          && (!region?.value || card.dataset.clubRegion === region.value);
        const ok = (group === 'all' || card.dataset.group === group) && textOk;
        card.hidden = !ok;
        if (ok) shown += 1;
        else if (textOk) elsewhere += 1;
      }
      for (const section of sections) {
        section.hidden = !section.querySelector('[data-club-card]:not([hidden])');
      }
      if (status) status.textContent = `${shown} ${shown === 1 ? 'club' : 'clubs'} shown`;
      empty.replaceChildren();
      empty.hidden = shown > 0;
      if (!shown) {
        const line = document.createElement('p');
        if (region?.value) {
          line.textContent = `No club matches these filters in ${region.value}. `;
          const clear = document.createElement('button');
          clear.type = 'button';
          clear.textContent = 'Clear region and type';
          clear.addEventListener('click', () => {
            region.value = '';
            [...groups].find((button) => button.dataset.group === 'all')?.click();
          });
          line.append(clear);
        } else if (elsewhere) {
          line.textContent = `No match among ${groupLabel(group)}. ${elsewhere} ${elsewhere === 1 ? 'club matches' : 'clubs match'} in other kinds. `;
          const all = document.createElement('button');
          all.type = 'button';
          all.textContent = 'Show all kinds';
          all.addEventListener('click', () => [...groups].find((b) => b.dataset.group === 'all')?.click());
          line.append(all);
        } else {
          line.append(`No club in the directory matches "${raw}". `);
          const start = document.createElement('a');
          start.href = `${base}/start-a-club/`;
          start.textContent = 'Start a club';
          const search = document.createElement('a');
          search.href = `${base}/search/?q=${encodeURIComponent(raw)}`;
          search.textContent = 'search the whole site';
          line.append(start, ' or ', search, '.');
        }
        empty.append(line);
      }
      // Keep the search in the address so the result can be shared or reloaded.
      const url = new URL(location.href);
      if (raw) url.searchParams.set('q', raw); else url.searchParams.delete('q');
      if (region) {
        if (region.value) url.searchParams.set('region', region.value); else url.searchParams.delete('region');
      }
      history.replaceState(null, '', url);
    };
    input?.addEventListener('input', apply);
    if (region) {
      const selected = new URLSearchParams(location.search).get('region');
      if ([...region.options].some((option) => option.value === selected)) region.value = selected;
      region.addEventListener('change', apply);
    }
    for (const button of groups) {
      button.addEventListener('click', () => {
        group = button.dataset.group;
        for (const other of groups) other.setAttribute('aria-pressed', String(other === button));
        apply();
      });
    }
    filter.hidden = false;
    apply();
  }

  // Story finder on the stories page: every story searchable by word, topic, kind and year.
  // The list of stories (stories-index.json) loads only when a reader starts a search.
  for (const finder of document.querySelectorAll('[data-story-finder]')) {
    const form = finder.querySelector('form');
    const status = finder.querySelector('.st-find-status');
    const results = finder.querySelector('.st-find-results');
    const more = finder.querySelector('.st-find-more');
    const root = base.replace(/\/[^/]*$/, '');
    const field = (name) => form.elements[name];
    let index = null;
    let matches = [];
    let shown = 0;
    const load = () => (index ? Promise.resolve(index)
      : fetch(`${base}/stories-index.json`).then((r) => r.json()).then((d) => (index = d)));
    const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fold = (s) => String(s || '').toLowerCase().replace(/[‘’]/g, "'").normalize('NFD').replace(/[̀-ͯ]/g, '');
    const when = (iso) => {
      const month = iso.length === 7;
      return new Date(`${iso}${month ? '-01' : ''}T12:00:00`).toLocaleDateString('en-GB',
        { ...(month ? {} : { day: 'numeric' }), month: 'short', year: 'numeric' });
    };
    const row = (s) => `<li class="st-row">${s.i ? `<div class="st-row-media"><img src="${root}${s.i}" alt="" loading="lazy" decoding="async" width="400" height="300"></div>` : '<div class="st-row-media st-card-blank"></div>'}`
      + `<div class="st-row-text"><p class="st-type">${esc(s.k)} · <time datetime="${s.d}">${when(s.d)}</time>${s.p ? ` · ${esc(s.p)}` : ''}</p>`
      + `<h3><a href="${base}${s.u}">${esc(s.t)}<span class="st-arrow" aria-hidden="true">→</span></a></h3><p class="st-sum">${esc(s.s)}</p></div></li>`;
    const showMore = () => {
      const next = matches.slice(shown, shown + 24);
      results.querySelector('ol').insertAdjacentHTML('beforeend', next.map(row).join(''));
      shown += next.length;
      more.innerHTML = shown < matches.length
        ? `<button type="button" class="st-btn">Show more stories (${matches.length - shown} left)</button>` : '';
      more.querySelector('button')?.addEventListener('click', showMore);
    };
    const run = () => load().then((all) => {
      const words = fold(field('q').value).split(/\s+/).filter(Boolean);
      const topic = field('topic').value;
      const kind = field('kind').value;
      const year = field('year').value;
      matches = all.filter((s) => (!topic || s.c === topic) && (!kind || s.k === kind) && (!year || s.d.startsWith(year))
        && words.every((w) => fold(`${s.t} ${s.x} ${s.c} ${s.p}`).includes(w)));
      results.innerHTML = '<ol class="st-rows" role="list"></ol>';
      shown = 0;
      showMore();
      status.textContent = matches.length
        ? `Found ${matches.length} ${matches.length === 1 ? 'story' : 'stories'}.`
        : 'No stories match. Try fewer words, or All topics.';
      const params = new URLSearchParams();
      for (const name of ['q', 'topic', 'kind', 'year']) if (field(name).value) params.set(name, field(name).value);
      history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}#st-find-h`);
    }).catch(() => { status.textContent = 'The story list could not load. Use the site search instead.'; });
    form.addEventListener('submit', (event) => { event.preventDefault(); run(); });
    for (const name of ['topic', 'kind', 'year']) field(name).addEventListener('change', run);
    const given = new URLSearchParams(location.search);
    if (['q', 'topic', 'kind', 'year'].some((n) => given.get(n))) {
      for (const name of ['q', 'topic', 'kind', 'year']) if (given.get(name)) field(name).value = given.get(name);
      run();
    }
  }


  // Homepage first screen: a short silent film over the photograph on wide screens. Phones, readers
  // who ask for less motion and readers saving data keep the still. A button pauses and restarts it.
  for (const holder of document.querySelectorAll('[data-loop]')) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saving = navigator.connection && navigator.connection.saveData;
    if (calm || saving || !window.matchMedia('(min-width: 701px)').matches) continue;
    const video = document.createElement('video');
    video.muted = true; video.loop = true; video.playsInline = true; video.autoplay = true;
    video.setAttribute('aria-hidden', 'true');
    video.preload = 'auto';
    video.poster = holder.dataset.poster;
    video.src = holder.dataset.loop;
    video.className = 'fs-film';
    video.addEventListener('playing', () => holder.classList.add('is-playing'), { once: true });
    holder.append(video);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'fs-pause';
    toggle.textContent = 'Pause film';
    toggle.addEventListener('click', () => {
      if (video.paused) { video.play(); toggle.textContent = 'Pause film'; } else { video.pause(); toggle.textContent = 'Play film'; }
    });
    holder.closest('.fs').append(toggle);
    video.play().catch(() => {});
  }

  // Site search over this direction's own search-index.json.
  const results = document.getElementById('search-results');
  if (!results) return;
  const params = new URLSearchParams(location.search);
  const normalize = (text) => (typeof text === 'string' ? text : '')
    .normalize('NFKD').replace(/\p{Mark}/gu, '').toLocaleLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
  const query = (params.get('q') || '').trim().slice(0, 200);
  for (const input of document.querySelectorAll('form[role="search"] input[name="q"]')) input.value = query;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'search-status';
  results.replaceChildren(status);
  const wanted = normalize(query);
  if (!wanted) {
    status.textContent = 'Type a club, place, topic or story title to search the site.';
    return;
  }
  status.textContent = 'Searching…';
  document.title = `Search: ${query} | Laudato Youth Initiative`;
  const terms = wanted.split(' ');
  const perPage = 18;
  fetch(`${base}/search-index.json`)
    .then((response) => { if (!response.ok) throw new Error('index'); return response.json(); })
    .then((entries) => {
      const matches = entries.flatMap((entry) => {
        if (typeof entry.url !== 'string' || !entry.url.startsWith('/') || !entry.title) return [];
        const title = normalize(entry.title);
        const text = normalize(`${entry.title} ${entry.url} ${entry.summary || ''}`);
        if (!terms.every((term) => text.includes(term))) return [];
        const score = (title === wanted ? 40 : 0) + (title.includes(wanted) ? 20 : 0) + terms.filter((t) => title.includes(t)).length;
        return [{ entry, score }];
      }).sort((a, b) => b.score - a.score);
      if (!matches.length) {
        status.textContent = `No results for "${query}". Try a shorter word or another spelling.`;
        return;
      }
      const pages = Math.ceil(matches.length / perPage);
      const page = Math.max(1, Math.min(pages, Number.parseInt(params.get('page'), 10) || 1));
      const start = (page - 1) * perPage;
      status.textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for "${query}"`;
      const list = document.createElement('ol');
      list.className = 'search-results-list';
      list.start = start + 1;
      for (const { entry } of matches.slice(start, start + perPage)) {
        const item = document.createElement('li');
        const heading = document.createElement('h2');
        const link = document.createElement('a');
        link.href = base + entry.url;
        link.textContent = entry.title;
        heading.append(link);
        item.append(heading);
        if (entry.summary) {
          const summary = document.createElement('p');
          summary.textContent = entry.summary;
          item.append(summary);
        }
        list.append(item);
      }
      results.append(list);
      if (pages > 1) {
        const nav = document.createElement('nav');
        nav.className = 'search-pages';
        nav.setAttribute('aria-label', 'Search result pages');
        const make = (number, label) => {
          const link = document.createElement('a');
          const next = new URLSearchParams({ q: query, page: String(number) });
          link.href = `${base}/search/?${next}`;
          link.textContent = label;
          return link;
        };
        if (page > 1) nav.append(make(page - 1, 'Previous results'));
        const where = document.createElement('span');
        where.textContent = `Page ${page} of ${pages}`;
        nav.append(where);
        if (page < pages) nav.append(make(page + 1, 'More results'));
        results.append(nav);
      }
    })
    .catch(() => {
      status.textContent = 'Search is unavailable just now. ';
      const browse = document.createElement('a');
      browse.href = `${base}/news/`;
      browse.textContent = 'Browse all stories';
      status.append(browse);
    });
})();
