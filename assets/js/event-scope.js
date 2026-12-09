/* Unified event search with auto-help suggestions, year and sort filters for timeline and gallery. */
(() => {
  'use strict';
  const container = document.querySelector('.alternating-timeline');
  if (!container) return;

  const timeline = [...container.querySelectorAll('.timeline-entry[data-event-scope]')];
  const gallery = [...document.querySelectorAll('.gallery-event-card[data-event-scope]')];
  const scopeButtons = [...document.querySelectorAll('.acm-scope-tabs [data-scope-filter]')];
  const categoryButtons = [...document.querySelectorAll('.acm-category-tabs [data-category]')];
  const search = document.querySelector('#event-search');
  const suggestMenu = document.querySelector('#event-search-suggest');
  const year = document.querySelector('#event-year');
  const order = document.querySelector('#event-order');
  const reset = document.querySelector('#event-reset');

  let galleryScope = 'all';
  let galleryCategory = 'all';

  const years = [...new Set(timeline.map((x) => x.dataset.year))].sort().reverse();
  for (const y of years) {
    const option = document.createElement('option');
    option.value = y;
    option.textContent = y;
    year.append(option);
  }

  const url = new URL(location.href);
  search.value = url.searchParams.get('search') || '';

  const months = [
    'Date not confirmed', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Auto-help role presets (shown initially) + topic keywords + event titles
  const rolePresets = [
    { label: 'All events', value: '', badge: 'Role', aliases: ['all', 'all events', 'everything', 'reset'] },
    { label: 'Internal events', value: 'internal', badge: 'Role', aliases: ['internal', 'internal events', 'chapter'] },
    { label: 'External / supported', value: 'external', badge: 'Role', aliases: ['external', 'external events', 'supported', 'collaborative'] },
    { label: 'Celebrations', value: 'celebration', badge: 'Role', aliases: ['celebration', 'celebrations', 'felicitation'] }
  ];

  const topicPresets = [
    { label: 'Workshops', value: 'workshop', badge: 'Topic', aliases: ['workshop', 'workshops', 'hands-on'] },
    { label: 'Hackathons & Contests', value: 'hackathon', badge: 'Topic', aliases: ['hackathon', 'hackathons', 'contest', 'contests', 'codepulse', 'ctf'] },
    { label: 'Keynotes & Visits', value: 'talk', badge: 'Topic', aliases: ['talk', 'talks', 'keynote', 'keynotes', 'lecture', 'visit', 'expo'] }
  ];

  const eventEntries = timeline.map((el) => {
    const href = el.querySelector('a')?.getAttribute('href') || '';
    const title = el.querySelector('.entry-title')?.textContent.trim() || '';
    const galleryCard = gallery.find((c) => c.getAttribute('href') === href);
    const category = galleryCard ? (galleryCard.dataset.category || '') : '';
    const text = [
      el.dataset.eventScope || '',
      category,
      ... [...el.querySelectorAll('.entry-title, .entry-date, .entry-desc, .acm-role')].map((n) => n.textContent)
    ].join(' ').toLowerCase();
    return { el, href, title, category, text };
  });

  const entryByEl = new Map(eventEntries.map((item) => [item.el, item]));

  const terms = () => {
    const raw = search.value.toLowerCase().trim();
    if (!raw || raw === 'all' || raw === 'all events') return [];
    const tokens = raw.split(/\s+/).filter(Boolean);
    // Ignore filler words like "events" when paired with "internal"/"external"
    const filtered = tokens.filter((t) => t !== 'events' && t !== 'event');
    return filtered.length ? filtered : tokens;
  };

  const match = (el) => {
    const yearOk = year.value === 'all' || el.dataset.year === year.value;
    if (!yearOk) return false;
    const tList = terms();
    if (!tList.length) return true;
    const item = entryByEl.get(el);
    const words = item.text.split(/[^\p{L}\p{N}]+/u);
    return tList.every((t) => words.some((w) => (t.length <= 3 ? w === t || w.startsWith(t) : w.startsWith(t) || w.includes(t))));
  };

  let activeIndex = -1;
  let currentSuggestions = [];

  function buildSuggestions(query) {
    const q = query.toLowerCase().trim();
    if (!q) {
      return rolePresets.slice(0, 4);
    }

    const matchedKeywords = [...rolePresets, ...topicPresets].filter((k) =>
      k.label.toLowerCase().includes(q) || k.aliases.some((a) => a.includes(q) || q.includes(a))
    );

    const seenTitles = new Set();
    const matchedEvents = [];
    for (const item of eventEntries) {
      if (!seenTitles.has(item.title) && item.title.toLowerCase().includes(q)) {
        seenTitles.add(item.title);
        matchedEvents.push({ label: item.title, value: item.title, badge: 'Event', isEvent: true });
      }
      if (matchedEvents.length >= 4) break;
    }

    return [...matchedKeywords, ...matchedEvents].slice(0, 4);
  }

  function renderSuggestions(show) {
    if (!suggestMenu) return;
    if (!show) {
      suggestMenu.hidden = true;
      search.setAttribute('aria-expanded', 'false');
      activeIndex = -1;
      return;
    }

    currentSuggestions = buildSuggestions(search.value);
    suggestMenu.innerHTML = '';

    if (!currentSuggestions.length) {
      const empty = document.createElement('div');
      empty.className = 'search-suggest-empty';
      empty.textContent = 'No matching keywords or events';
      suggestMenu.append(empty);
    } else {
      currentSuggestions.forEach((s, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'option';
        btn.className = 'search-suggest-item' + (idx === activeIndex ? ' is-active' : '');
        btn.dataset.index = String(idx);

        const labelSpan = document.createElement('span');
        labelSpan.textContent = s.label;

        const badgeSpan = document.createElement('span');
        badgeSpan.className = 'search-suggest-tag' + (s.isEvent ? ' search-suggest-tag--event' : '');
        badgeSpan.textContent = s.badge;

        btn.append(labelSpan, badgeSpan);
        btn.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          applySuggestion(s);
        });
        suggestMenu.append(btn);
      });
    }

    suggestMenu.hidden = false;
    search.setAttribute('aria-expanded', 'true');
  }

  function applySuggestion(s) {
    search.value = s.value;
    renderSuggestions(false);
    update();
  }

  function update() {
    container.querySelectorAll('.archive-month').forEach((x) => x.remove());
    const sorted = [...timeline].sort((a, b) => (order.value === 'oldest' ? 1 : -1) * a.dataset.sort.localeCompare(b.dataset.sort));
    let group = '';
    let n = 0;
    let g = 0;

    for (const e of sorted) {
      const show = match(e);
      e.hidden = !show;
      if (show) {
        const k = e.dataset.year + '-' + e.dataset.month;
        if (k !== group) {
          group = k;
          const h = document.createElement('h3');
          h.className = 'archive-month';
          h.textContent = months[Number(e.dataset.month)] + ' ' + e.dataset.year;
          container.append(h);
        }
        e.classList.toggle('left', n % 2 === 0);
        e.classList.toggle('right', n % 2 !== 0);
        n++;
      }
      container.append(e);
    }

    for (const card of gallery) {
      const scopeOk = galleryScope === 'all' || card.dataset.eventScope === galleryScope;
      const catOk = galleryCategory === 'all' || (card.dataset.category || '').split(/\s+/).includes(galleryCategory);
      const show = scopeOk && catOk;
      card.hidden = !show;
      if (show) g++;
    }

    for (const b of scopeButtons) {
      const active = b.dataset.scopeFilter === galleryScope;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }

    for (const b of categoryButtons) {
      const active = b.dataset.category === galleryCategory;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }

    document.querySelectorAll('[data-scope-status]').forEach((x) => {
      x.textContent = n ? `${n} of ${timeline.length} events` : 'No matching events. Try another search or reset filters.';
    });
    document.querySelectorAll('[data-gallery-status]').forEach((x) => {
      x.textContent = g ? `${g} event${g === 1 ? '' : 's'}` : 'No events match these filters.';
    });
  }

  search.addEventListener('focus', () => renderSuggestions(true));
  search.addEventListener('input', () => {
    activeIndex = -1;
    renderSuggestions(true);
    update();
  });

  search.addEventListener('keydown', (ev) => {
    if (!suggestMenu || suggestMenu.hidden || !currentSuggestions.length) return;
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      activeIndex = (activeIndex + 1) % currentSuggestions.length;
      renderSuggestions(true);
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      activeIndex = (activeIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
      renderSuggestions(true);
    } else if (ev.key === 'Enter' && activeIndex >= 0) {
      ev.preventDefault();
      applySuggestion(currentSuggestions[activeIndex]);
    } else if (ev.key === 'Escape') {
      renderSuggestions(false);
    }
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.search-suggest-wrap')) {
      renderSuggestions(false);
    }
  });

  scopeButtons.forEach((b) => {
    b.addEventListener('click', () => {
      galleryScope = b.dataset.scopeFilter;
      if (galleryScope === 'all') {
        galleryCategory = 'all';
      }
      update();
    });
  });

  categoryButtons.forEach((b) => {
    b.addEventListener('click', () => {
      galleryCategory = galleryCategory === b.dataset.category ? 'all' : b.dataset.category;
      update();
    });
  });

  year.addEventListener('change', update);
  order.addEventListener('change', update);
  reset.addEventListener('click', () => {
    search.value = '';
    year.value = 'all';
    order.value = 'newest';
    renderSuggestions(false);
    update();
    search.focus();
  });

  update();
})();
