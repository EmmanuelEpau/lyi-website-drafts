document.querySelectorAll('.lyi-header-discovery').forEach(disclosure => {
  const summary = disclosure.querySelector('summary');
  const input = disclosure.querySelector('input[type="search"]');
  if (!summary || !input) return;

  disclosure.addEventListener('toggle', () => {
    if (disclosure.open && document.activeElement === summary) input.focus();
  });

  disclosure.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !disclosure.open) return;
    event.stopPropagation();
    disclosure.open = false;
    summary.focus();
  });
});
