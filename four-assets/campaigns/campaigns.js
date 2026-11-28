// Conservation campaigns: small header behaviour on top of the shared four.js.
// The Campaigns menu and the phone Menu are native <details> elements. This closes
// an open one when the visitor clicks elsewhere or tabs out of it, and keeps only
// one open at a time. Escape is already handled by four.js.
(() => {
  const menus = [...document.querySelectorAll('.cx-top details')];
  if (!menus.length) return;
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      for (const other of menus) if (other !== menu) other.open = false;
    });
    menu.addEventListener('focusout', (event) => {
      if (menu.open && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }
  document.addEventListener('click', (event) => {
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
})();
