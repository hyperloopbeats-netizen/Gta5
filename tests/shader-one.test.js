const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

const { ShaderOne } = load('shader-one.js', ['ShaderOne']);
const plain = v => JSON.parse(JSON.stringify(v));

test('a good level config passes strict, with defaults filled in', () => {
  const r = ShaderOne.validateShaderOneLevelConfig({ name: 'Saltline', depth: 5, arms: 3, clampDepthMax: 5, phases: [{ arms: 4 }, { arms: 5, colHigh: '#ff2030' }] }, { strict: true });
  assert.equal(r.ok, true);
  assert.equal(r.config.depth, 5);
  assert.deepEqual(plain(r.config.foldBias), [0.32, 0.14]);
  assert.equal(r.config.phases.length, 2);
  assert.equal(r.config.phases[1].arms, 5);
  assert.ok(Math.abs(r.config.phases[1].colHigh[0] - 1) < 1e-9);
});

test('depth is clamped to the mobile cap, and strict mode refuses it', () => {
  const r = ShaderOne.validateShaderOneLevelConfig({ depth: 9 }, { clampDepthMax: 5.5 });
  assert.equal(r.ok, true);
  assert.equal(r.config.depth, 5.5);
  assert.ok(r.warnings.some(w => /mobile cap/.test(w)));
  assert.throws(() => ShaderOne.validateShaderOneLevelConfig({ depth: 9 }, { clampDepthMax: 5.5, strict: true }), /mobile cap/);
});

test('bad values are errors; unknown keys and half arms are warnings', () => {
  const r = ShaderOne.validateShaderOneLevelConfig({ depth: 'deep', colLow: [1, 2], arms: 3.6, glow: 1, phases: {} });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => /depth/.test(e)) && r.errors.some(e => /colLow/.test(e)) && r.errors.some(e => /phases/.test(e)));
  assert.equal(r.config.arms, 4);
  assert.ok(r.warnings.some(w => /glow/.test(w)));
});

test('the shader module starts no loop and listens to nothing', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'shader-one.js'), 'utf8');
  assert.ok(!/requestAnimationFrame|addEventListener|onaudioprocess|AudioContext/.test(src));
});
