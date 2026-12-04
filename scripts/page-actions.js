// The action buttons of a page, a list of results, a table and a chart: the shell's <marin-actions> (App Shell 2.21.0;
// marin-app-shell docs/components.md, "Action buttons"). The shell draws them, does Text, HTML and Markdown, Share, Bookmark,
// Print and Expand, and says what happened; shared/page-data.js adds the JSON and the CSVs from what this writes on the
// group, and, on a page with tabs, points it at the tab that is open and offers only what that tab has.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const data = (value) => esc(JSON.stringify(value));

// `scope` is the selector of the content Copy and Download read; on a page with tabs it is replaced by the open tab.
// `json` is whether the page carries its data as JSON-LD; `csvs` is [{ id, label, tab, file }], one for each table.
// `tabs` is { content: [tabs with text to copy], json: [tabs with JSON] }. Without it every format is always offered.
// `kind` is the group's context: page (below the title), results (in a tool's toolbar) or table (above a table).
// `options.expand` is a selector for what Expand opens; `options.actions` limits the actions ("copy download expand");
// `options.own` marks a group whose formats all come from the page's own script (data-own-formats), so the page data leaves it alone.
const actions = (fileName, scope = 'article.content', json = false, csvs = [], tabs = null, kind = 'page', options = {}) =>
  `<marin-actions context="${kind === 'table' ? 'table' : kind === 'results' ? 'results' : 'page'}"${options.actions ? ` actions="${esc(options.actions)}"` : ''}` +
  `${scope ? ` for="${esc(scope)}"` : ''} file-name="${esc(fileName)}"${options.expand != null ? ` expand="${esc(options.expand)}"` : ''}${options.own ? ' data-own-formats' : ' data-page-formats'}` +
  `${json ? ' data-json' : ''}${!options.own && csvs.length ? ` data-csvs="${data(csvs.map(({ id, label, tab, file }) => ({ id, label, tab, file })))}"` : ''}${tabs ? ` data-tabs="${data(tabs)}"` : ''}></marin-actions>`;

// A chart's own group, at the top of its block: Copy as an image or as text, Download as a PNG, and Expand (the chart and
// its buttons open together). shared/page-data.js makes them from the chart in the same .chart-block.
const chartActions = (id) => `<marin-actions context="chart" for=".chart-block" copy="image text" download="png" expand=".chart-block" data-chart-actions="${esc(id)}"></marin-actions>`;

// The page's data for the buttons: JSON-LD (the JSON items) and its tables as rows (the CSV items).
//   graph   an array (one JSON for the page), an object { tab: array } (one for each tab), or null (tables only).
//   csvs    [{ id, label, rows }].
// `scriptPath` is how the page reaches page-data.js.
const ld = (id, graph) => `<script type="application/ld+json" id="${id}">${JSON.stringify({ '@context': 'https://schema.govfresh.com/v1/context.jsonld', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
// The script's address changes when the script does, so a page never runs an older cached copy of it.
const stamp = (scriptPath) => {
  const file = path.join(__dirname, '..', 'shared', 'page-data.js');
  return /shared\/page-data\.js$/.test(scriptPath) && fs.existsSync(file) ? `?v=${crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8)}` : '';
};
const jsonBlock = (graph, scriptPath, csvs = []) =>
  (Array.isArray(graph) ? ld('page-data', graph) : graph ? Object.entries(graph).filter(([, g]) => g && g.length).map(([tab, g]) => ld(`page-data-${tab}`, g)).join('') : '') +
  csvs.map((c) => `<script type="application/json" id="csv-${esc(c.id)}">${JSON.stringify(c.rows).replace(/</g, '\\u003c')}</script>`).join('') +
  `<script src="${esc(scriptPath)}${stamp(scriptPath)}" defer></script>`;

// The tables of a Stats tab change with the filters, so their file is read from the table as it is. Each one is a block with the buttons every table has
// (Copy, Download, Expand) above it: this wraps the `<div class="table-scroll">` of each table in an HTML string.
const statTables = (html) => html.replace(/<div class="table-scroll" role="region" tabindex="0" aria-label="([^"]*)">(<table[^>]*>\s*<caption>([^<]*)<\/caption>[\s\S]*?<\/table>)<\/div>/g, (whole, label, table, caption) => {
  const id = `stats-${caption.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}`;
  return `<div class="table-block" id="${id}">${actions(id, `#${id} .table-scroll`, false, [{ id, file: id }], null, 'table', { expand: `#${id}` })}<div class="table-scroll" role="region" tabindex="0" aria-label="${label}">${table}</div></div>`;
});
// The two tables of the Stats tab of the budget and capital tools sit in one box (`capital-stats__tables`); this wraps those and no other table.
const statTablesIn = (html) => html.replace(/(<div class="capital-stats__tables">)([\s\S]*?<\/table><\/div>[\s\S]*?<\/table><\/div>)(<\/div>)/, (m, open, tables, close) => open + statTables(tables) + close);

module.exports = { actions, chartActions, statTables, statTablesIn, jsonBlock };
