// Club network direction: small helpers on top of the shared four.js.
(() => {
  const params = new URLSearchParams(location.search);

  // Footer: on phones the long link groups start folded so the footer stays about one screen.
  if (window.matchMedia('(max-width: 699px)').matches) {
    for (const group of document.querySelectorAll('details[data-fold]')) group.open = false;
  }

  // Clubs hub: /laudato-si-clubs/?q=Jinja fills the club filter and runs it.
  const clubQuery = document.getElementById('club-q');
  const wanted = (params.get('q') || '').trim().slice(0, 80);
  if (clubQuery && wanted) {
    clubQuery.value = wanted;
    clubQuery.dispatchEvent(new Event('input', { bubbles: true }));
    const filter = clubQuery.closest('[data-club-filter]');
    if (filter) filter.scrollIntoView({ block: 'start' });
  }

  // Clubs hub: when the filter matches nothing, say so beside the search box and offer next steps.
  const filterBox = document.querySelector('[data-club-filter]');
  if (filterBox) {
    const status = filterBox.querySelector('[role="status"]');
    const base = document.documentElement.dataset.base || '';
    const empty = document.createElement('p');
    empty.className = 'cn-filter-empty';
    empty.hidden = true;
    empty.innerHTML = `No club in the directory matches that name or place. <a href="${base}/get-involved/#start">Start a club</a> or <a href="${base}/search/">search the whole site</a>.`;
    filterBox.querySelector('input[type="search"]')?.after(empty);
    const update = () => {
      const visible = document.querySelectorAll('[data-club-card]:not([hidden])').length;
      empty.hidden = visible !== 0;
      const query = filterBox.querySelector('input[type="search"]')?.value.trim();
      const search = empty.querySelector('a:last-child');
      if (search) search.href = `${base}/search/${query ? `?q=${encodeURIComponent(query)}` : ''}`;
    };
    if (status) new MutationObserver(update).observe(status, { childList: true, characterData: true, subtree: true });
    update();
  }

  // Contact: name the club a message is about. ?club=<slug> preselects it.
  const pick = document.getElementById('cn-club-pick');
  const topic = document.getElementById('contact-topic');
  const message = document.getElementById('contact-message');
  if (pick && topic && message) {
    const box = pick.closest('.cn-club-pick');
    const sync = () => { box.hidden = topic.value !== 'club'; };
    const label = (text) => (text ? `About: ${text}` : '');
    const write = () => {
      const name = pick.value ? pick.selectedOptions[0].textContent : '';
      const lines = message.value.split('\n');
      if (lines[0].startsWith('About: ')) lines.splice(0, lines[1] === '' ? 2 : 1);
      const rest = lines.join('\n');
      message.value = name ? `${label(name)}\n\n${rest}` : rest;
    };
    const club = params.get('club');
    if (club && Array.from(pick.options).some((o) => o.value === club)) {
      topic.value = 'club';
      pick.value = club;
      write();
    }
    sync();
    topic.addEventListener('change', sync);
    pick.addEventListener('change', write);
  }
})();
