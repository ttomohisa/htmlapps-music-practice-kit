const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');

// A checked-in snapshot is created before its own commit can be known.
// Derive the unversioned link only when comparing that snapshot to a new
// expansion. A build with a revision must match the expansion byte for byte.
function forSnapshot(actual, generated) {
  const revision = text => text.match(/<div data-bk-info [^>]* data-revision="([^"]*)"/)?.[1];
  const current = revision(generated);
  if (revision(actual) !== '' || !current) return generated;
  assert.match(current, /^[0-9a-f]{40}$/);
  const repo = 'https://github.com/ttomohisa/htmlapps-music-practice-kit';
  const url = `${repo}/tree/${current}`;
  const link = u => `<a data-bk-source href="${u}" rel="noopener noreferrer" target="_blank">${u}</a>`;
  assert.ok(generated.includes(link(url)), 'source link agrees with generated revision');
  return generated.replace(`data-revision="${current}"`, 'data-revision=""').replace(link(url), link(repo));
}

test('snapshot comparison preserves source links, content, and pinned revisions', () => {
  const repo = 'https://github.com/ttomohisa/htmlapps-music-practice-kit';
  const fixture = hash => {
    const url = hash ? `${repo}/tree/${hash}` : repo;
    return `<div data-bk-info data-name="app" data-revision="${hash}"><a data-bk-source href="${url}" rel="noopener noreferrer" target="_blank">${url}</a></div>`;
  };
  const plain = fixture(''), current = fixture('a'.repeat(40)), older = fixture('b'.repeat(40));
  assert.equal(forSnapshot(plain, current), plain);
  assert.equal(forSnapshot(current, current), current);
  assert.notEqual(forSnapshot(older, current), older);
  assert.notEqual(forSnapshot(plain, current + 'edit'), plain);
  assert.notEqual(forSnapshot(plain, current), plain.replace(repo, 'https://example.org'));
  assert.throws(() => forSnapshot(plain, current.replace(repo, 'https://example.org')));
});

test('built HTML contains the current source, and the Browser Kitty alias is byte-identical', () => {
  const normalize = text => text.replace(/const APP_CONFIG = .*;/, 'const APP_CONFIG = CONFIG;').replace(/const BUILD_MANIFEST = .*;/, 'const BUILD_MANIFEST = MANIFEST;').replace(/const EMBEDDED_ASSET_BUNDLE_BASE64 = .*;/, 'const EMBEDDED_ASSET_BUNDLE_BASE64 = ASSETS;');
  const when = JSON.parse(html.match(/const BUILD_MANIFEST = (.*);/)[1]).generatedAtUtc;
  const script = "$t=[IO.File]::ReadAllText((Join-Path $PWD 'src/index.template.html'));" +
    "$s=& ./scripts/expand-app-info.ps1 -Template $t -Timestamp $env:APP_TEST_TIMESTAMP;" +
    "[Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($s)))";
  const assembled = require('node:child_process').execFileSync('pwsh',['-NoProfile','-Command',script],
    {cwd:root, env:{...process.env, APP_TEST_TIMESTAMP:when}, encoding:'utf8'});
  assert.equal(normalize(html).replace(/\r/g,''), normalize(forSnapshot(html, Buffer.from(assembled, 'base64').toString('utf8'))).replace(/\r/g,''));
  assert.deepEqual(fs.readFileSync(path.join(root, 'music-practice-kit.html')), Buffer.from(html));
});

test('self-extracting release restores the exact standalone HTML', () => {
  const loader = fs.readFileSync(path.join(root, 'dist/index.self-extract.html'), 'utf8');
  const payload = loader.match(/const b='([^']+)'/)[1];
  assert.deepEqual(zlib.gunzipSync(Buffer.from(payload, 'base64')), Buffer.from(html));
});

test('standalone source has valid JavaScript, unique IDs, and no remote runtime dependency', () => {
  for (const match of html.matchAll(/<script(?: data-bk-info-actions)?>\s*([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /__(?:APP_CONFIG_JSON|BUILD_MANIFEST_JSON|EMBEDDED_ASSET_BUNDLE_BASE64)__/);
  assert.doesNotMatch(html, /<script\s+[^>]*src\s*=|<link\s+[^>]*href\s*=\s*["']https?:\/\/|@import\s+url|fetch\s*\(|XMLHttpRequest|WebSocket\s*\(/);
});

test('all localization keys, including ramp labels and help, exist in both languages', () => {
  const block = source.slice(source.indexOf('const translations = '), source.indexOf('let settings = loadSettings();'));
  const translations = vm.runInNewContext(`${block}; translations;`);
  assert.deepEqual(Object.keys(translations.ja).sort(), Object.keys(translations.en).sort());
  for (const match of source.matchAll(/data-i18n(?:-title|-aria-label)?="([^"]+)"/g)) {
    for (const language of ['ja', 'en']) assert.ok(translations[language][match[1]], `${language}: ${match[1]}`);
  }
  assert.match(translations.en.helpRampBody, /interrupted bar/);
  assert.match(translations.ja.helpRampBody, /小節/);
});
