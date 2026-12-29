(function () {
'use strict';
const root = document.getElementById('untappd-stats');
if (!root) return;
const $ = id => root.querySelector('#' + id);
const DAY = 86400000;
const TYPES = ['Can', 'Bottle', 'Draft', 'Cask', 'Nitro', 'Unknown'];
const SETTINGS = [...TYPES.map(t => 'v-' + t), 'limit', 'rollover'];
let checkins = [];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmt = (n, dp = 0) => Number.isFinite(n) ? n.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp }) : '–';
const num = v => v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const mean = a => a.length ? sum(a, x => x) / a.length : NaN;
const isoDay = d => new Date(d * DAY).toISOString().slice(0, 10);
const weekOf = d => Math.floor((d + 3) / 7); // weeks start on Monday; day 0 was a Thursday

function group(list, key) {
  const m = new Map();
  for (const x of list) {
    const k = key(x);
    if (k === null || k === undefined || k === '') continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}

// Adds the serving volume, units and "drinking day" to each check-in.
// The wall-clock time in created_at is used, so trips abroad count in local time.
function enrich(rows, cfg) {
  return rows.map(r => {
    const s = r.created_at;
    const hour = Number(s.slice(11, 13));
    const clock = Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10), hour);
    const day = Math.floor((clock - cfg.rollover * 3600000) / DAY);
    const abv = num(r.beer_abv);
    const ml = cfg.volumes[r.serving_type || 'Unknown'] ?? cfg.volumes.Unknown;
    return { ...r, hour, day, date: isoDay(day), abv, ml, units: abv === null ? 0 : ml * abv / 1000, rating: num(r.rating_score) };
  }).sort((a, b) => a.day - b.day);
}

// Days of a year that fall between the first and last check-in.
function daysCovered(year, first, last) {
  return Math.min(last, Date.UTC(year, 11, 31) / DAY) - Math.max(first, Date.UTC(year, 0, 1) / DAY) + 1;
}

function summarise(list, days, limit) {
  const byDay = group(list, x => x.day);
  const dayNos = [...byDay.keys()];
  let streak = 0, best = 0, gap = 0;
  dayNos.forEach((d, i) => {
    streak = i && d === dayNos[i - 1] + 1 ? streak + 1 : 1;
    best = Math.max(best, streak);
    if (i) gap = Math.max(gap, d - dayNos[i - 1] - 1);
  });
  const units = sum(list, x => x.units);
  const weeks = [...group(list, x => weekOf(x.day))].map(([w, l]) => ({ week: w, units: sum(l, x => x.units) }));
  return {
    count: list.length,
    units,
    litres: sum(list, x => x.ml) / 1000,
    perWeek: units / days * 7,
    drinkingDays: dayNos.length,
    dryShare: 1 - dayNos.length / days,
    streak: best,
    gap,
    overWeeks: weeks.filter(w => w.units > limit).length,
    maxWeek: weeks.reduce((m, w) => !m || w.units > m.units ? w : m, null)
  };
}

function kpis(id, items) {
  $(id).innerHTML = items.map(([label, value, sub]) =>
    `<div class="card"><div class="muted">${esc(label)}</div><div class="kpi">${esc(value)}</div><div class="muted">${esc(sub)}</div></div>`).join('');
}

function bars(id, entries, dp = 0) {
  const max = Math.max(...entries.map(e => e[1]), 0) || 1;
  $(id).innerHTML = entries.map(([k, v]) =>
    `<div class="row"><span title="${esc(k)}">${esc(k)}</span><div><div class="bar" style="width:${v / max * 100}%"></div></div><span>${fmt(v, dp)}</span></div>`).join('') || '<span class="muted">No data</span>';
}

const topCounts = (list, key, n = 10) => [...group(list, key)].map(([k, l]) => [k, l.length]).sort((a, b) => b[1] - a[1]).slice(0, n);

function table(id, head, rows) {
  const cls = i => i ? ' class="n"' : '';
  $(id).innerHTML = `<tr>${head.map((h, i) => `<th${cls(i)}>${esc(h)}</th>`).join('')}</tr>` +
    rows.map(r => `<tr>${r.map((c, i) => `<td${cls(i)}>${c}</td>`).join('')}</tr>`).join('');
}

function beerLink(r) {
  const label = `${esc(r.beer_name)}<div class="muted">${esc(r.brewery_name)}</div>`;
  return String(r.beer_url).startsWith('https://untappd.com/') ? `<a href="${esc(r.beer_url)}" target="_blank" rel="noopener">${label}</a>` : label;
}

function settings() {
  const val = id => Math.max(0, Number($(id).value) || 0);
  return { volumes: Object.fromEntries(TYPES.map(t => [t, val('v-' + t)])), limit: val('limit'), rollover: Math.min(12, val('rollover')) };
}

function render() {
  const cfg = settings();
  const all = enrich(checkins, cfg);
  const first = all[0].day, last = all[all.length - 1].day;
  const years = [...new Set(all.map(x => +x.date.slice(0, 4)))];

  const chosenYear = $('period').value;
  $('period').innerHTML = '<option value="all">All time</option><option value="12m">Last 12 months of data</option>' +
    [...years].reverse().map(y => `<option>${y}</option>`).join('');
  $('period').value = chosenYear || 'all';
  if (!$('period').value) $('period').value = 'all';
  
  const period = $('period').value;
  
  // Update month selector based on selected year
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const chosenMonth = $('month').value;
  if (period === 'all' || period === '12m') {
    $('month').innerHTML = '<option value="">All months</option>';
    $('month').disabled = true;
  } else {
    const selectedYear = +period;
    const availableMonths = new Set();
    all.filter(x => +x.date.slice(0, 4) === selectedYear).forEach(x => {
      availableMonths.add(+x.date.slice(5, 7));
    });
    const monthOptions = monthNames.map((m, i) => {
      const monthNum = i + 1;
      if (availableMonths.has(monthNum)) {
        return `<option value="${String(monthNum).padStart(2, '0')}">${m}</option>`;
      }
      return '';
    }).filter(o => o).join('');
    $('month').innerHTML = '<option value="">All months</option>' + monthOptions;
    $('month').disabled = false;
    $('month').value = chosenMonth;
    if (!$('month').value) $('month').value = '';
  }

  let list, days, from, to = last;
  if (period === 'all') {
    list = all;
    // Years with no check-ins at all are left out so they don't dilute averages.
    days = sum(years, y => daysCovered(y, first, last));
    from = first;
  } else if (period === '12m') {
    from = Math.max(first, last - 364);
    list = all.filter(x => x.day >= from);
    days = last - from + 1;
  } else {
    const selectedYear = +period;
    const selectedMonth = $('month').value;
    
    if (selectedMonth) {
      // Filter by year and month
      const yearMonth = `${selectedYear}-${selectedMonth}`;
      list = all.filter(x => x.date.startsWith(yearMonth));
      from = Math.max(first, Date.UTC(selectedYear, +selectedMonth - 1, 1) / DAY);
      const nextMonth = +selectedMonth === 12 ? 1 : +selectedMonth + 1;
      const nextYear = +selectedMonth === 12 ? selectedYear + 1 : selectedYear;
      to = Math.min(last, Date.UTC(nextYear, nextMonth - 1, 1) / DAY - 1);
      days = to - from + 1;
    } else {
      // Filter by year only
      list = all.filter(x => x.date.startsWith(period));
      days = daysCovered(+period, first, last);
      from = Math.max(first, Date.UTC(+period, 0, 1) / DAY);
      to = from + days - 1;
    }
  }

  const s = summarise(list, days, cfg.limit);
  const noAbv = list.filter(x => x.abv === null).length;
  const noType = list.filter(x => !x.serving_type).length;
  $('note').textContent = `${isoDay(from)} to ${isoDay(to)}. These are estimates: each check-in counts as one serving of the size above. ` +
    `${fmt(noType)} check-ins have no serving type and ${fmt(noAbv)} have no ABV (counted as 0 units). ` +
    `Drinks you didn't check in aren't included. 1 UK unit = 10 ml of pure alcohol.` +
    (period === 'all' ? ' Years without any check-ins are excluded from averages.' : '');

  const alcoholMl = s.units * 10;
  kpis('alcohol', [
    ['Total units', fmt(s.units), `${fmt(s.units / s.count, 1)} per check-in`],
    ['Average per week', fmt(s.perWeek, 1) + ' units', cfg.limit ? `${fmt(s.perWeek / cfg.limit * 100)}% of your limit` : ''],
    ['Weeks over limit', fmt(s.overWeeks), `limit ${fmt(cfg.limit)} units`],
    ['Heaviest week', fmt(s.maxWeek?.units, 1), s.maxWeek ? 'from ' + isoDay(s.maxWeek.week * 7 - 3) : ''],
    ['Beer drunk', fmt(s.litres) + ' L', `${fmt(s.litres / 0.568)} pints`],
    ['Pure alcohol', fmt(alcoholMl / 1000, 1) + ' L', `${fmt(alcoholMl * 0.789 / 1000, 1)} kg`],
    ['Alcohol calories', fmt(alcoholMl * 0.789 * 7 / 1000) + 'k', 'kcal, alcohol only'],
    ['Drinking days', fmt(s.drinkingDays), `${fmt(s.units / s.drinkingDays, 1)} units per drinking day`],
    ['Days with no check-in', fmt(s.dryShare * 100) + '%', `longest gap ${fmt(s.gap)} days`],
    ['Longest streak', fmt(s.streak) + ' days', 'consecutive drinking days']
  ]);

  const months = [];
  const byMonth = group(list, x => x.date.slice(0, 7));
  for (let d = new Date(from * DAY), m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)); m <= to * DAY; m.setUTCMonth(m.getUTCMonth() + 1)) {
    const start = m / DAY;
    const end = Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0) / DAY;
    const key = isoDay(start).slice(0, 7);
    const units = sum(byMonth.get(key) || [], x => x.units);
    months.push({ key, units, perWeek: units / (Math.min(end, to) - Math.max(start, from) + 1) * 7 });
  }
  const maxMonth = Math.max(...months.map(m => m.units), 0) || 1;
  $('monthly').innerHTML = months.map(m =>
    `<div class="${m.perWeek > cfg.limit ? 'over' : ''}" style="height:${m.units / maxMonth * 100}%" title="${m.key}: ${fmt(m.units, 1)} units (${fmt(m.perWeek, 1)}/week)"></div>`).join('');
  $('monthlyAxis').innerHTML = `<span>${months[0].key}</span><span>peak ${fmt(maxMonth)} units</span><span>${months[months.length - 1].key}</span>`;

  table('years', ['Year', 'Check-ins', 'Litres', 'Units', 'Units/week', 'Avg ABV', 'Drinking days', 'Weeks over'],
    [...years].reverse().map(y => {
      const l = all.filter(x => x.date.startsWith(String(y)));
      const t = summarise(l, daysCovered(y, first, last), cfg.limit);
      return [y, fmt(t.count), fmt(t.litres), fmt(t.units), fmt(t.perWeek, 1), fmt(mean(l.flatMap(x => x.abv ?? [])), 1) + '%', fmt(t.drinkingDays), fmt(t.overWeeks)];
    }));

  bars('weekday', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, i) =>
    [n, sum(list.filter(x => (x.day + 3) % 7 === i), x => x.units)]));
  bars('hour', Array.from({ length: 24 }, (_, i) => (i + cfg.rollover) % 24).map(h =>
    [String(h).padStart(2, '0') + ':00', list.filter(x => x.hour === h).length]).filter(e => e[1]));
  bars('abv', [['under 3.5%', 0, 3.5], ['3.5–4.4%', 3.5, 4.5], ['4.5–5.4%', 4.5, 5.5], ['5.5–6.9%', 5.5, 7], ['7–8.9%', 7, 9], ['9% and over', 9, Infinity]]
    .map(([n, lo, hi]) => [n, list.filter(x => x.abv !== null && x.abv >= lo && x.abv < hi).length]));
  table('heavy', ['Day', 'Beers', 'Units'], [...group(list, x => x.date)]
    .map(([d, l]) => [d, l.length, sum(l, x => x.units)]).sort((a, b) => b[2] - a[2]).slice(0, 10)
    .map(([d, n, u]) => [d, n, fmt(u, 1)]));

  const unique = key => group(list, key).size;
  const rated = list.filter(x => x.rating !== null);
  kpis('beers', [
    ['Check-ins', fmt(list.length), ''],
    ['Unique beers', fmt(unique(x => x.bid)), ''],
    ['Breweries', fmt(unique(x => x.brewery_id)), ''],
    ['Styles', fmt(unique(x => x.beer_type)), `${fmt(unique(x => x.brewery_country))} countries`],
    ['Average ABV', fmt(mean(list.flatMap(x => x.abv ?? [])), 1) + '%', ''],
    ['Average rating', fmt(mean(rated.map(x => x.rating)), 2), `${fmt(rated.length)} rated`]
  ]);

  bars('breweries', topCounts(list, x => x.brewery_name));
  bars('styles', topCounts(list, x => x.beer_type?.split(' - ')[0]));
  bars('countries', topCounts(list, x => x.brewery_country));
  bars('venues', topCounts(list, x => x.venue_name));
  bars('servings', topCounts(list, x => x.serving_type || 'Not recorded'));
  bars('ratings', [...group(rated, x => x.rating)].sort((a, b) => b[0] - a[0]).map(([k, l]) => [k.toFixed(2), l.length]));

  const beers = [...group(list, x => x.bid).values()].map(l => ({
    r: l[0], n: l.length, rating: mean(l.flatMap(x => x.rating ?? []))
  }));
  const ten = (filter, sort) => beers.filter(filter).sort(sort).slice(0, 10);
  table('best', ['Beer', 'Rating', 'Times'], ten(b => Number.isFinite(b.rating), (a, b) => b.rating - a.rating || b.n - a.n)
    .map(b => [beerLink(b.r), fmt(b.rating, 2), b.n]));
  table('repeat', ['Beer', 'Times', 'Rating'], ten(() => true, (a, b) => b.n - a.n)
    .map(b => [beerLink(b.r), b.n, fmt(b.rating, 2)]));
  table('strong', ['Beer', 'ABV'], ten(b => b.r.abv !== null, (a, b) => b.r.abv - a.r.abv)
    .map(b => [beerLink(b.r), fmt(b.r.abv, 1) + '%']));
}

function load(text) {
  const data = JSON.parse(text);
  const rows = Array.isArray(data) ? data.filter(r => /^\d{4}-\d\d-\d\d.\d\d/.test(r?.created_at)) : [];
  if (!rows.length) throw new Error('No check-ins found. Expected an Untappd JSON export.');
  checkins = rows;
  $('period').value = 'all';
  $('drop').hidden = true;
  $('app').hidden = false;
  render();
}

async function openFile(file) {
  if (!file) return;
  try {
    load(await file.text());
    $('error').textContent = '';
  } catch (e) {
    $('app').hidden = true;
    $('drop').hidden = false;
    $('error').textContent = `Could not read ${file.name}: ${e.message}`;
  }
}

for (const id of SETTINGS) {
  try { $(id).value = localStorage.getItem('untappd.' + id) ?? $(id).value; } catch {}
  $(id).addEventListener('change', () => {
    try { localStorage.setItem('untappd.' + id, $(id).value); } catch {}
    render();
  });
}
$('period').addEventListener('change', render);
$('month').addEventListener('change', render);
for (const id of ['file', 'file2']) $(id).addEventListener('change', e => { openFile(e.target.files[0]); e.target.value = ''; });
root.addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('over'); });
root.addEventListener('dragleave', () => $('drop').classList.remove('over'));
root.addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('over'); openFile(e.dataTransfer.files[0]); });

// Optionally load an export from the URL given in the shortcode's src attribute.
const src = root.dataset.src;
if (src) {
  fetch(src).then(r => r.ok ? r.text() : null).then(t => { if (t && !checkins.length) load(t); }).catch(() => {});
}
})();
