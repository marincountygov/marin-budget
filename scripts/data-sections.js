// Each tool writes what it says about its data (sources, files, pages) here, and the Data page (build-data.js) puts them together.
// `base` is the folder the tool's links are relative to, seen from the Data page.
const fs = require('fs');
const path = require('path');
const { writeDated } = require('./budget-shell');
const DIR = path.join(__dirname, '..', 'data', 'sections');

// `html` is the section's text, or a function of the build date for a section that says when it was built.
function writeSection(id, title, html, base) {
  fs.mkdirSync(DIR, { recursive: true });
  const render = (date) => JSON.stringify({ id, title, html: (typeof html === 'function' ? html(date) : html).replace(/href="\.\//g, `href="${base}`) });
  const file = path.join(DIR, id + '.json');
  if (typeof html === 'function') writeDated(file, render);
  else fs.writeFileSync(file, render());
}
function readSections(order) {
  return order.map((id) => JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')));
}
module.exports = { writeSection, readSections };
