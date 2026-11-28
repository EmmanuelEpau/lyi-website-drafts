const directory = document.querySelector('.lyi-club-directory');
const filter = directory?.querySelector('#lyi-club-filter');

if (filter) {
  const field = filter.querySelector('input');
  const status = filter.querySelector('[role="status"]');
  const cards = [...directory.querySelectorAll('article.lyi-card')];
  const searchableCards = cards.map((card) => ({
    card,
    text: card.textContent.toLocaleLowerCase().replace(/\s+/g, ' '),
    group: card.closest('.lyi-directory-section'),
  }));
  const groups = [...new Set(searchableCards.map(({ group }) => group).filter(Boolean))];
  const jumps = new Map([...directory.querySelectorAll('.lyi-directory-jumps a')].map((link) => [link.hash, link.closest('li')]));

  if (cards.length) {
    filter.hidden = false;
  }

  field.addEventListener('input', () => {
    const words = field.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const visibleGroups = new Set();
    let count = 0;

    for (const { card, text, group } of searchableCards) {
      card.hidden = !words.every((word) => text.includes(word));
      if (!card.hidden) {
        count += 1;
        visibleGroups.add(group);
      }
    }

    for (const group of groups) {
      group.hidden = !visibleGroups.has(group);
      const heading = group.querySelector('h2[id]');
      const jump = heading && jumps.get(`#${heading.id}`);
      if (jump) {
        jump.hidden = group.hidden;
      }
    }

    status.textContent = words.length ? `${count} ${count === 1 ? 'club matches' : 'clubs match'}.` : '';
  });
}
