// Loads one or more source files from src/ into a fresh sandbox and returns the names asked for.
// The game files are plain scripts that share one scope when built, so tests evaluate them the same way.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(files, names, globals = {}) {
  const code = [].concat(files).map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
  const sandbox = { console, ...globals };
  vm.createContext(sandbox);
  vm.runInContext(`${code}\n;globalThis.__out = { ${names.join(', ')} };`, sandbox, { filename: [].concat(files).join('+') });
  return sandbox.__out;
}

module.exports = { load };
