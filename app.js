const CITY_ALIASES = { bangalore: 'Bengaluru', gurgaon: 'Gurugram', delhi: 'New Delhi', 'navi mumbai': 'Mumbai' };
const TRACKING_KEYS = new Set(['gclid', 'fbclid', 'mc_cid', 'mc_eid']);
const $ = (id) => document.getElementById(id);
let allJobs = [];

function normalizeCity(city = '') {
  const cleaned = String(city).trim().replace(/\s+/g, ' ');
  return CITY_ALIASES[cleaned.toLowerCase()] || cleaned.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
function minimumYears(experience = '') {
  const value = String(experience).toLowerCase();
  if (value.includes('fresher') || value.includes('intern')) return 0;
  const numbers = [...value.matchAll(/\d+(?:\.\d+)?/g)].map(match => Number(match[0]));
  return numbers.length ? Math.min(...numbers) : null;
}
function isFresher(job) {
  const years = minimumYears(job.experience);
  return years !== null && years <= 1;
}
function cleanUrl(url = '') {
  try {
    const parsed = new URL(url, window.location.href);
    [...parsed.searchParams.keys()].forEach(key => {
      if (key.toLowerCase().startsWith('utm_') || TRACKING_KEYS.has(key.toLowerCase())) parsed.searchParams.delete(key);
    });
    parsed.hash = '';
    return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}?${parsed.searchParams.toString()}`.replace(/\?$/, '').toLowerCase();
  } catch { return String(url).trim().toLowerCase().split('?')[0]; }
}
function getFresherJobs(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    if (!isFresher(job)) return false;
    const key = [job.company, job.title, normalizeCity(job.city), cleanUrl(job.url)].map(v => String(v || '').trim().toLowerCase()).join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(job => ({ ...job, city: normalizeCity(job.city) }))
    .sort((a, b) => String(b.posted_on).localeCompare(String(a.posted_on)));
}
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function render() {
  const query = $('search-input').value.trim().toLowerCase();
  const city = $('city-filter').value;
  const filtered = allJobs.filter(job => (!city || job.city === city) &&
    (!query || `${job.title} ${job.company}`.toLowerCase().includes(query)));
  $('results-label').textContent = `${filtered.length} ${filtered.length === 1 ? 'job' : 'jobs'} found`;
  $('job-count').textContent = allJobs.length;
  $('job-list').innerHTML = filtered.map(job => `
    <article class="job-card">
      <div class="card-top"><div class="company-mark" aria-hidden="true">${escapeHtml((job.company || '?').trim().charAt(0).toUpperCase())}</div><span class="tag">Fresher friendly</span></div>
      <h3>${escapeHtml(job.title)}</h3><p class="company">${escapeHtml(job.company)}</p>
      <div class="meta"><span>⌖ ${escapeHtml(job.city)}</span><span>◷ ${escapeHtml(job.experience)}</span></div>
      <div class="card-bottom"><span class="posted">Posted ${escapeHtml(job.posted_on || 'Recently')}</span><a class="apply-link" href="${escapeHtml(job.url || '#')}" target="_blank" rel="noopener noreferrer">View opening ↗</a></div>
    </article>`).join('');
  $('empty-state').hidden = filtered.length !== 0;
  $('job-list').hidden = filtered.length === 0;
}
function resetFilters() { $('search-input').value = ''; $('city-filter').value = ''; render(); }
async function init() {
  try {
    const response = await fetch('data/jobs.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const jobs = await response.json();
    allJobs = getFresherJobs(jobs);
    const cities = [...new Set(allJobs.map(job => job.city))].sort((a,b) => a.localeCompare(b));
    $('city-filter').insertAdjacentHTML('beforeend', cities.map(city => `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`).join(''));
    $('city-count').textContent = cities.length;
    render();
  } catch (error) {
    console.error('Could not load jobs.json', error);
    $('load-error').hidden = false;
    $('results-label').textContent = 'Feed unavailable';
  }
}
$('search-input').addEventListener('input', render);
$('city-filter').addEventListener('change', render);
$('clear-filters').addEventListener('click', resetFilters);
$('empty-clear').addEventListener('click', resetFilters);
init();
