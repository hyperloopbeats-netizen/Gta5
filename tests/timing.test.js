const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

const { splitFrame, substeps } = load('timing.js', ['splitFrame', 'substeps']);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('a normal frame is one step', () => {
  const [n, dt] = splitFrame(1 / 60);
  assert.equal(n, 1); close(dt, 1 / 60);
});

test('a slow frame runs several steps and keeps real time', () => {
  for (const fps of [29, 20, 15, 10, 8]) {
    const [n, dt] = splitFrame(1 / fps);
    close(n * dt, 1 / fps);
    assert.ok(dt <= 1 / 30 + 1e-9);
  }
});

test('a long stall is capped', () => {
  const [n, dt] = splitFrame(5);
  assert.equal(n, 4); close(dt, 1 / 30);
  assert.deepEqual([...splitFrame(-1)], [1, 0]);
});

test('a fast bike moves in pieces under a metre', () => {
  const dt = 1 / 20, speed = 52; // the Kestrel bike over 1/20 s
  const n = substeps(speed * dt);
  assert.equal(n, 4);
  assert.ok(speed * dt / n < .8);
  assert.equal(substeps(.1), 1);
  assert.equal(substeps(100), 4);
});
