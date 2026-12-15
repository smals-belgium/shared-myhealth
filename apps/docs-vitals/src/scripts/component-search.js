const input = document.getElementById('component-search');
const status = document.getElementById('component-search-status');
const cards = [...document.querySelectorAll('.component-card[data-search]')];

function normalize(text) {
  return text.toLowerCase().replace(/^mh-/, '').trim();
}

const animate =
  'startViewTransition' in document &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Unique names let the browser animate each card to its new grid position.
if (animate) {
  cards.forEach((card, i) => {
    card.style.viewTransitionName = `component-card-${i}`;
  });
}

function applyFilter() {
  const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  let visible = 0;
  const update = [];
  for (const card of cards) {
    const haystack = card.dataset.search;
    const match = terms.every(term => haystack.includes(normalize(term)));
    update.push(() => {
      card.hidden = !match;
    });
    if (match) visible++;
  }
  if (animate) {
    document.startViewTransition(() => update.forEach(fn => fn()));
  } else {
    update.forEach(fn => fn());
  }
  status.textContent = terms.length
    ? `${visible} of ${cards.length} components match`
    : '';
}

input.addEventListener('input', applyFilter);
