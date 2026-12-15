// Regenerate armor_overmatch.py from the committed armor_overmatch.json,
// reusing the exact pythonLiteral serializer from generate-armor-db-fast.mjs
// so the two stay byte-compatible. Needed because the refine step edits the
// JSON in place and the generator only writes .py while building from
// GameParams.
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const genPath = path.join(projectRoot, 'tools', 'generate-armor-db-fast.mjs');
const jsonPath = path.join(projectRoot, 'src', 'res_mods', 'PnFMods', 'APOvermatchAssistant', 'data', 'armor_overmatch.json');
const pyPath = jsonPath.replace(/\.json$/, '.py');

const src = fs.readFileSync(genPath, 'utf8');
const start = src.indexOf('function pythonLiteral');
const end = src.indexOf('function writePythonDatabase');
if (start < 0 || end < 0) throw new Error('Unable to locate pythonLiteral in generate-armor-db-fast.mjs');

const holder = { exports: {} };
new Function('module', 'exports', `${src.slice(start, end)}\nmodule.exports = { pythonLiteral };`)(holder, holder.exports);

const database = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const pyText = `# -*- coding: utf-8 -*-\n# Generated from armor_overmatch.json. WoWS ModsAPI blocks the json module.\nDATABASE = ${holder.exports.pythonLiteral(database)}\n`;
fs.writeFileSync(pyPath, pyText, 'utf8');
console.log(`Wrote ${pyPath} (realm=${database.meta.realm}, build=${database.meta.gameBuild}, ships=${Object.keys(database.ships || {}).length})`);
