// Field journal: on phones the long footer groups start folded so the footer stays about one screen tall.
(() => {
  if (!window.matchMedia('(max-width: 699px)').matches) return;
  for (const group of document.querySelectorAll('details.foot-fold')) group.open = false;
})();
