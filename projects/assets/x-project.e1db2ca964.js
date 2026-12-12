
/* Project pages need no data requests. Without JS all three views remain readable. */
(function () {
  'use strict';
  const root = document.querySelector('.pj');
  const storageKey = 'pl-follow-projects';
  const ret = window.PL && PL.ret;
  const saved = (ret && ret.saved && ret.saved.s) || {};
  const status = root.querySelector('.pj-status');
  const follow = root.querySelector('#pjFollow');
  function followed() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(Array.isArray(value) ? value.filter(k => typeof k === 'string') : []);
    } catch (_) {
      return new Set();
    }
  }
  function refreshOnReturn(update) {
    window.addEventListener('pageshow', update);
    window.addEventListener('storage', e => {
      if (e.key === storageKey || !e.key) update();
    });
  }
  function setupChart(activate) {
    const historyChart = root.querySelector('.pj-history');
    if (historyChart) {
      const points = JSON.parse(historyChart.dataset.points);
      const marks = historyChart.querySelectorAll('.pj-dots i');
      const scrub = historyChart.querySelector('.pj-scrub');
      const output = historyChart.querySelector('.pj-readout');
      const last = points.length - 1;
      let index = last;
      let selected = null;
      function restore() {
        highlight(selected === null ? last : selected, selected !== null);
      }
      function highlight(i, active=true) {
        marks[index].classList.remove('is-current');
        index = Math.max(0, Math.min(last, i));
        const [day, amount, x] = points[index];
        historyChart.style.setProperty('--pj-x', x + '%');
        marks[index].classList.add('is-current');
        output.classList.toggle('is-active', active);
        output.textContent = active ? day + ' · ' + amount : points.length + ' meetings';
        scrub.setAttribute('aria-label', day + ', cumulative approvals ' + amount + (follow ? '. Open this meeting’s bills' : '. Show this meeting’s projects'));
      }
      function nearest(e) {
        const box = scrub.getBoundingClientRect();
        return Math.round((e.clientX - box.left) * last / box.width);
      }
      scrub.hidden = false;
      highlight(last, false);
      scrub.addEventListener('pointermove', e => {
        if (e.pointerType !== 'touch') highlight(nearest(e));
      });
      scrub.addEventListener('pointerleave', () => {
        if (!scrub.matches(':focus-visible')) restore();
      });
      scrub.addEventListener('focus', () => highlight(index));
      scrub.addEventListener('blur', restore);
      scrub.addEventListener('keydown', e => {
        const next = {ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:last}[e.key];
        if (next !== undefined) { e.preventDefault(); highlight(next); }
      });
      scrub.addEventListener('click', e => {
        if (e.detail) highlight(nearest(e));
        activate(index, last);
      });
      return i => { selected = i; restore(); };
    }
    return () => {};
  }
  if (follow) {
    const copy = root.querySelector('#pjCopy');
    const buttons = [...root.querySelectorAll('[data-view]')];
    const panels = [...root.querySelectorAll('[data-panel]')];
    const key = follow.dataset.key;
    let view;
    function choose(requested) {
      view = buttons.some(b => b.dataset.view === requested) ? requested : 'latest';
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.view === view));
      for (const panel of panels) {
        panel.hidden = panel.dataset.panel !== view;
        panel.querySelector('.pj-title').hidden = true;
      }
    }
    for (const b of buttons) b.addEventListener('click', () => choose(b.dataset.view));
    function showGroup(viewName, i) {
      choose(viewName);
      const panel = root.querySelector('#pj-' + viewName);
      const entries = [...panel.querySelectorAll('details')];
      const target = entries[i];
      if (!target) return;
      entries.forEach(el => { el.open = el === target; });
      const summary = target.querySelector('summary');
      summary.focus({preventScroll:true});
      const r = summary.getBoundingClientRect();
      if (r.top < 100 || r.bottom + 90 > window.innerHeight) {
        summary.scrollIntoView({block:'center'});
      }
    }
    for (const link of root.querySelectorAll('.pj-rank a')) {
      link.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        if (link.dataset.recipient !== undefined) showGroup('payees', +link.dataset.recipient);
        else {
          choose('payees');
          root.querySelector('button[data-view="payees"]').focus();
        }
      });
    }
    setupChart((index, last) => showGroup('meetings', last - index));
    const params = new URLSearchParams(location.search);
    choose(saved.view || params.get('view'));
    if (ret) ret.keep(() => ({view}));
    root.querySelector('.pj-switch').hidden = false;
    if (view === 'meetings' && params.has('date')) {
      const entries = [...root.querySelectorAll('#pj-meetings details')];
      const i = entries.findIndex(entry => entry.dataset.day === params.get('date'));
      if (i >= 0) showGroup('meetings', i);
    }
    function refresh() {
      const on = followed().has(key);
      follow.setAttribute('aria-pressed', String(on));
      follow.querySelector('span').textContent = on ? 'Following' : 'Follow';
      follow.title = on ? 'Stop following this project' : 'Follow this project on this device';
      root.querySelector('.pj-followed').hidden = !on;
    }
    follow.addEventListener('click', () => {
      const selection = followed();
      const wasOn = selection.has(key);
      if (wasOn) selection.delete(key);
      else selection.add(key);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...selection]));
        status.textContent = '';
        refresh();
        if (window.PL && PL.toast) PL.toast(wasOn ? 'Project removed from Following' : 'Following on this device');
      } catch (_) {
        status.textContent = 'This browser can’t save your selection. Bookmark this page to return to it.';
      }
    });
    copy.addEventListener('click', () => {
      let url = copy.dataset.url + (view === 'latest' ? '' : '?view=' + view);
      const opened = root.querySelectorAll('#pj-meetings details[open]');
      if (view === 'meetings' && opened.length === 1) url += '&date=' + opened[0].dataset.day;
      PL.copyText(url, 'Project link copied');
    });
    copy.hidden = !(window.PL && PL.copyText);
    refresh();
    refreshOnReturn(refresh);
    root.querySelector('.pj-actions').hidden = false;
    return;
  }

  const query = root.querySelector('#pjSearch');
  const filters = [...root.querySelectorAll('[data-filter]')];
  const list = [...root.querySelectorAll('.pj-list li')];
  const empty = root.querySelector('.pj-empty');
  const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const meeting = root.querySelector('#pjMeeting');
  const labels = list.map(row => normalize('fund ' + row.dataset.key + ' ' + row.querySelector('.pj-label b').textContent));
  const amounts = list.map(row => JSON.parse(row.dataset.amounts));
  function displayMeeting() {
    const day = meeting.value;
    const date = meeting.selectedOptions[0].textContent;
    root.classList.toggle('pj-selected', !!day);
    markMeeting(day ? meeting.options.length - 1 - meeting.selectedIndex : null);
    root.querySelector('.pj-when').textContent = day ? 'On ' + date : 'Latest approval';
    list.forEach((row, i) => {
      const cell = row.querySelector('.pj-day');
      const link = row.querySelector('a');
      const file = link.getAttribute('href').split('?')[0];
      link.setAttribute('href', day ? file + '?view=meetings&date=' + day : file);
      cell.lastChild.textContent = day ? amounts[i][day] || '' : cell.dataset.latest;
      cell.firstElementChild.textContent = day ? 'Approved on ' + date + ' ' : 'Latest approval ';
    });
    filter();
  }
  let onlyFollowing = location.hash === '#following';
  function filter() {
    const set = followed();
    const terms = normalize(query.value).split(' ');
    let matches = 0, count = 0, available = 0;
    list.forEach((row, i) => {
      const on = set.has(row.dataset.key);
      const inMeeting = !meeting.value || !!amounts[i][meeting.value];
      if (inMeeting) available++;
      if (inMeeting && on) count++;
      row.hidden = (onlyFollowing && !on) || !inMeeting || !terms.every(word => labels[i].includes(word));
      if (!row.hidden) matches++;
    });
    filters.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.filter === 'following') === onlyFollowing)));
    filters[0].textContent = 'All projects (' + available + ')';
    filters[1].querySelector('span').textContent = 'Following (' + count + ')';
    status.textContent = matches + (matches === 1 ? ' project' : ' projects') + ' shown';
    empty.hidden = matches > 0;
    root.querySelector('.pj-columns').hidden = matches === 0;
    empty.querySelector('span').textContent = onlyFollowing && !set.size
      ? 'Open a project and select Follow to keep it here on this device.' : 'No projects match these filters.';
  }
  function select(following) {
    onlyFollowing = following;
    try { history.replaceState(history.state, '', location.pathname + location.search + (following ? '#following' : '')); }
    catch (_) { /* file: browsing can disallow updates to the address. */ }
    filter();
  }
  filters.forEach(b => b.addEventListener('click', () => select(b.dataset.filter === 'following')));
  empty.querySelector('button').addEventListener('click', () => {
    query.value = '';
    meeting.value = '';
    displayMeeting();
    select(false);
    query.focus();
  });
  query.value = saved.query || '';
  query.addEventListener('input', filter);
  window.addEventListener('hashchange', () => {
    onlyFollowing = location.hash === '#following';
    filter();
  });
  if (ret) ret.keep(() => ({query: query.value, meeting: meeting.value}));
  if (saved.meeting && [...meeting.options].some(o => o.value === saved.meeting)) meeting.value = saved.meeting;
  const markMeeting = setupChart((index, last) => {
    // Options run newest first, chart runs oldest first. Option zero clears the date.
    meeting.selectedIndex = last - index + 1;
    displayMeeting();
    meeting.focus({preventScroll:true});
  });
  meeting.addEventListener('change', displayMeeting);
  status.classList.add('pl-vh');
  root.querySelector('.pj-controls').hidden = false;
  refreshOnReturn(displayMeeting);
  displayMeeting();
})();

