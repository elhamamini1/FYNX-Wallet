// Old GitHub Pages bookmarks go to the same screen on the FYNX origin.
// Carry only public section names, never a query, a login token or a destination URL.
if (location.origin === 'https://elhamamini1.github.io') {
  const page = location.pathname.split('/').pop();
  const target = ['owner.html', 'wallet-privacy.html'].includes(page) ? page : '';
  const section = !target && /^#[a-z-]+(?:\/[a-z0-9-]+)?$/i.test(location.hash) ? location.hash : '';
  location.replace('https://www.fynxfinanceworld.com/wallet/' + target + section);
}
