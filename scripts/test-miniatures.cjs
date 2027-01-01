const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync('src/lib/gw2-api.ts', 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
const api = {};
let requests = [];
let mode = 'catalog';
const gw2PublicGet = async (path) => {
  requests.push(path);
  if (mode === 'price-missing') return new Response(JSON.stringify({ text: 'all ids provided are invalid' }), { status: 404 });
  if (mode === 'price-error') return new Response('error', { status: 503 });
  if (mode === 'price-partial') return new Response(JSON.stringify([{ id: 101, buys: { unit_price: 10 }, sells: { unit_price: 20 } }]), { status: 206 });
  if (mode === 'price-batches') return Response.json([]);
  if (path === '/minis') return Response.json([...Array.from({ length: 200 }, (_, i) => i + 1), 599]);
  const url = new URL(path, 'https://api.guildwars2.com');
  const ids = url.searchParams.get('ids').split(',').map(Number);
  if (url.pathname === '/minis') return Response.json(ids.map((id) => ({ id, name: `Mini ${id}`, item_id: id === 1 || id === 599 ? 6 : 100 + id })));
  if (url.pathname === '/items') return Response.json(ids.map((id) => ({ id, name: `Mini ${id}`, type: 'MiniPet' })));
  throw new Error(`Unexpected request: ${path}`);
};
const gw2AuthedGet = async (path, key) => {
  assert.equal(path, '/account/minis');
  assert.equal(key, 'test-key');
  if (mode === 'account-error') return new Response('forbidden', { status: 403 });
  return Response.json([1, 599, 99999]);
};
vm.runInNewContext(compiled, {
  exports: api,
  require: (id) => id === '@/lib/gw2-client-api' ? { gw2PublicGet, gw2AuthedGet } : require(id),
  console,
});

(async () => {
  const items = await api.getMiniatureCatalog('es');
  assert.equal(items.length, 201);
  assert.equal(requests.filter((path) => path.startsWith('/minis?')).length, 2);
  assert.equal(requests.filter((path) => path.startsWith('/items?')).length, 1);
  assert.equal(items.find((mini) => mini.id === 1).item, undefined);
  assert.equal(items.find((mini) => mini.id === 599).item.id, 85467);
  const count = requests.length;
  await api.getMiniatureCatalog('es');
  assert.equal(requests.length, count);

  mode = 'price-missing';
  assert.equal((await api.getMiniaturePrices([101])).length, 0);
  mode = 'price-partial';
  assert.equal((await api.getMiniaturePrices([101, 102]))[0].sells.unit_price, 20);
  mode = 'price-batches';
  requests = [];
  await api.getMiniaturePrices(Array.from({ length: 401 }, (_, index) => index + 1));
  assert.equal(requests.length, 3);
  assert.ok(requests.every((path) => new URL(path, 'https://api.guildwars2.com').searchParams.get('ids').split(',').length <= 200));
  mode = 'price-error';
  await assert.rejects(api.getMiniaturePrices([101]), /503/);
  mode = 'account';
  const unlocked = await api.getUnlockedMiniatures('test-key');
  const progress = api.getMiniatureProgress(items, new Set(unlocked));
  assert.equal(progress.count, 2);
  assert.equal(progress.percent, 2 / 201 * 100);
  assert.equal(api.getMiniatureProgress([], new Set()).percent, 0);
  mode = 'account-error';
  await assert.rejects(api.getUnlockedMiniatures('test-key'), /403/);
  console.log('Miniature catalog and price checks passed');
})().catch((error) => { console.error(error); process.exitCode = 1; });
