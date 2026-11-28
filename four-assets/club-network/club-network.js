// Club network: two small helpers on top of the shared four.js (which already handles
// menus, films, the photo viewer, the club filter with ?q= and site search).
(() => {
  const params = new URLSearchParams(location.search);

  // Footer: on phones the long link groups start folded so the footer stays about one screen.
  if (window.matchMedia('(max-width: 699px)').matches) {
    for (const group of document.querySelectorAll('details[data-fold]')) group.open = false;
  }

  // Clubs hub: each kind's heading counts the clubs the filter is showing.
  const status = document.querySelector('[data-club-filter] [role="status"]');
  if (status) {
    const recount = () => {
      for (const group of document.querySelectorAll('[data-club-section]')) {
        const label = group.querySelector('[data-group-count]');
        if (!label) continue;
        const n = group.querySelectorAll('[data-club-card]:not([hidden])').length;
        label.textContent = `${n} ${n === 1 ? 'club' : 'clubs'}`;
      }
    };
    new MutationObserver(recount).observe(status, { childList: true, characterData: true, subtree: true });
    recount();
  }

  // Contact: name the club a message is about. ?club=<slug> preselects it.
  const pick = document.getElementById('cn-club-pick');
  const topic = document.getElementById('contact-topic');
  const message = document.getElementById('contact-message');
  if (pick && topic && message) {
    const box = pick.closest('.cn-club-pick');
    const sync = () => { box.hidden = topic.value !== 'club'; };
    const write = () => {
      const name = pick.value ? pick.selectedOptions[0].textContent : '';
      const lines = message.value.split('\n');
      if (lines[0].startsWith('About: ')) lines.splice(0, lines[1] === '' ? 2 : 1);
      const rest = lines.join('\n');
      message.value = name ? `About: ${name}\n\n${rest}` : rest;
      // Tell the shared composer the text changed, so a prepared draft is rebuilt.
      message.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const club = params.get('club');
    if (club && Array.from(pick.options).some((o) => o.value === club)) {
      topic.value = 'club';
      topic.dispatchEvent(new Event('change', { bubbles: true }));
      pick.value = club;
      write();
    }
    sync();
    topic.addEventListener('change', sync);
    pick.addEventListener('change', write);
  }
})();
