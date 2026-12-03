// The page shell shared by the generated Budget pages (build-budget.js and build-budget-2025.js).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const { ICON_BANKNOTE } = require('./icons');
const ICON = ICON_BANKNOTE; // Lucide banknote
const FAVICON = "<link rel=\"icon\" type=\"image/svg+xml\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='10' fill='%23000'/%3E%3Cg fill='none' stroke='%23e5b53b' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round' transform='translate(9,9) scale(1.25)'%3E" + ICON.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, "'") + "%3C/g%3E%3C/svg%3E\">";

const { testBanner } = require('./test-banner');

// A browser keeps a stylesheet it has already read, so the link carries a stamp of the styles it pulls in: a change to them is read at once.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
// The shared scripts carry a stamp of themselves too, for the same reason: a changed script is read at once, not an older copy.
const SCRIPT_STAMP = (file) => crypto.createHash('sha1').update(require('fs').readFileSync(require('path').join(__dirname, '..', file))).digest('hex').slice(0, 8);
const CSS_STAMP = crypto.createHash('sha1').update(['budget/styles.css', 'capital/styles.css', 'contracts/styles.css', 'reports/styles.css', 'data/styles.css', 'shared/styles.css', 'shared/search-layout.css'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\?v=[0-9a-f]+/g, '')).join('\n')).digest('hex').slice(0, 8);

// The tabs of the app, on every page. The first crumb is the Dashboard; the current tab follows the second crumb.
function tabNav(crumbs) {
  const root = (crumbs[0][1] || '').replace(/index\.html$/, '');
  const here = (crumbs[1] && crumbs[1][0]) || '';
  const tab = (label, href, current) => `<a href="${href}"${current ? ' aria-current="page"' : ''}>${label}</a>`;
  // The budget books and the budget and spending page are two tabs where the financial-system data is here (see build-spending.js); otherwise there is one, Budget.
  const spending = fs.existsSync(path.join(__dirname, '..', 'data', 'accounting', 'rollups', 'index.json'));
  return `<nav class="org-tabs" aria-label="Sections">${tab('Dashboard', root + 'index.html', !crumbs[1])}${spending ? tab('Budget and spending', root + 'budget/accounting/', here === 'Budget and spending') : ''}${tab(spending ? 'Budget books' : 'Budget', root + 'budget/', here === 'Budget')}${tab('Capital improvement plan', root + 'capital/projects.html', here === 'Capital improvement plan')}${tab('Contracts', root + 'contracts/', here === 'Contracts')}${tab('Reports', root + 'reports/', here === 'Reports')}${tab('Data', root + 'data/', here === 'Data')}</nav>`;
}

// Every page uses the MarinOS app shell: header, About / Security / Accessibility / Updates, footer and feedback, as in
// Marin Mentions. The tabs are in the page (`crumbs` only says which tab is current). `up` is 'root' for the home page, else '' for a page one
// folder down and '../' for two.
const DESCRIPTION = 'County of Marin budget, Capital Improvement Plan and contracts.';
const ABOUT = '<p>Marin Budget shows the County of Marin budget and its Capital Improvement Plan. The figures come from the County\'s budget books and the Capital Improvement Plan book, read by Marin Data, and every page cites the book pages it comes from.</p>';
// `home` is the app's home page: its browser tab title is "Marin Budget | Marin County" (marin-digital-standards, "Browser tab titles").
function shell(title, description, crumbs, body, up = '', home = false) {
  const root = up === 'root' ? './' : up + '../';
  const banner = testBanner(crumbs[1] && crumbs[1][0] === 'Capital improvement plan' ? 'capital/' : crumbs[1] && crumbs[1][0] === 'Contracts' ? 'contracts/' : crumbs[1] && crumbs[1][0] === 'Reports' ? 'reports/' : 'budget/');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${home ? 'Marin Budget | Marin County' : `${esc(title)} | Marin Budget`}</title>${FAVICON}<meta name="description" content="${esc(description)}"><link rel="stylesheet" href="${up === 'root' ? './' : ''}styles.css?v=${CSS_STAMP}"><script src="${root}shared/gate.js"></script><script src="${root}vendor/marinos/marinos.js" defer></script><script src="${root}shared/table-fullscreen.js?v=${SCRIPT_STAMP('shared/table-fullscreen.js')}" defer></script><script src="${root}shared/results-line.js?v=${SCRIPT_STAMP('shared/results-line.js')}"></script></head>` +
    `<body data-app-id="marin-budget" data-app-root="${root}"><a class="skip-link" href="#main">Skip to main content</a><marin-os-banner></marin-os-banner>` +
    `<marin-app-header app-name="Marin Budget" app-description="${esc(DESCRIPTION)}"><template data-icon><svg viewBox="0 0 24 24">${ICON}</svg></template></marin-app-header>${banner}` +
    `<main id="main" class="page" tabindex="-1"><div id="app-status-message" class="visually-hidden" role="status" aria-live="polite"></div>${body.includes('data-tab-section=') ? tabNav(crumbs) + body : `<div id="start" data-tab-section="start">${tabNav(crumbs)}${body}</div>`}` +
    `<marin-app-info app-name="Marin Budget" repo="marin-budget" security-src="${root}security.json"><template data-about>${ABOUT}</template></marin-app-info></main>` +
    `<marin-app-footer app-name="Marin Budget"></marin-app-footer></body></html>\n`;
}

// What the data on a tab is, said at the top of the tab: the document it comes from, that it is static (read from
// that document once, not live), and when these pages were built. `items`: [{ label, url, edition }]; `how`: what it was read from;
// `built`: the date, given by writeDated.
const TODAY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
function dataStrip(items, how, built) {
  const one = (i) => `${i.url ? `<a href="${esc(i.url)}">${esc(i.label)}</a>` : esc(i.label)}${i.edition ? `, ${esc(i.edition)}` : ''}`;
  return `<p class="data-strip app-help-text"><strong>Data:</strong> ${items.map(one).join('; ')}. Static, read from ${esc(how)}, not live. Pages built ${built}.</p>`;
}

// Writes a file that carries that date. `render(date)` returns the file's text. The date already in the file stays when
// nothing else in it would change, so a rebuild on a later day changes nothing (Data sync runs every hour).
function writeDated(file, render) {
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const was = (old.match(/Pages built ([A-Z][a-z]+ \d{1,2}, \d{4})\./) || [])[1];
  if (was && render(was) === old) return;
  fs.writeFileSync(file, render(TODAY));
}

module.exports = { tabNav, ICON, FAVICON, shell, esc, dataStrip, writeDated, CSS_STAMP };
