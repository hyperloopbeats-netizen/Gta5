const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

const { governScale } = load('timing.js', ['governScale']);

/* a device model: frame time from resolution, never faster than the refresh cap */
const device = (gpuMsAtFull, capMs) => scale => Math.max(capMs, gpuMsAtFull * scale * scale);
function run(model, windows = 40) {
  const g = { scale: 1 };
  for (let i = 0; i < windows; i++) governScale(g, model(g.scale));
  return g;
}

test('a phone capped at 30 fps keeps full resolution', () => {
  const g = run(device(12, 33.3));
  assert.equal(g.scale, 1);
  assert.ok(g.cap > 33 && g.cap < 34);
});

test('a slow GPU at 60 Hz still lowers resolution', () => {
  const g = run(device(30, 16.7));
  assert.ok(g.scale < .9, `scale ${g.scale}`);
  assert.ok(g.scale >= .65);
});

test('a fast device stays at full resolution', () => {
  assert.equal(run(device(8, 16.7)).scale, 1);
});

test('the cap is forgotten when frames get much faster', () => {
  const g = run(device(12, 33.3));
  for (let i = 0; i < 10; i++) governScale(g, 16.7);
  assert.equal(g.cap, 0);
  assert.equal(g.scale, 1);
});

test('a GPU that is slow even at the cap still drops resolution', () => {
  const g = run(device(60, 33.3));
  assert.ok(g.scale < 1, `scale ${g.scale}`);
});

const { deviceTier } = load('timing.js', ['deviceTier']);
test('the device tier comes from cores and memory', () => {
  assert.equal(deviceTier({ cores: 4, memory: 4, touch: true }), 'low');   // a budget phone
  assert.equal(deviceTier({ cores: 8, memory: 2, touch: true }), 'low');   // many slow cores, little memory
  assert.equal(deviceTier({ cores: 8, memory: undefined, touch: true }), 'mid');   // an iPhone reports no memory
  assert.equal(deviceTier({ cores: 12, memory: 8, touch: false }), 'high');
  assert.equal(deviceTier({ cores: undefined, memory: undefined, touch: false }), 'mid');
});
