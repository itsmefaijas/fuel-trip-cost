const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../fuel.js');
const near = (a, b, t) => assert.ok(Math.abs(a - b) < (t || 1e-6), a + ' vs ' + b);
test('efficiency units', () => {
  near(F.lPerKm(10, 'kmpl'), 0.1); near(F.lPerKm(8, 'l100'), 0.08); near(F.lPerKm(30, 'mpgus'), 0.0784, 1e-4); near(F.lPerKm(30, 'mpguk'), 0.0942, 1e-4);
  near(F.fromLPerKm(F.lPerKm(42, 'mpgus'), 'mpgus'), 42); assert.ok(isNaN(F.lPerKm(0, 'kmpl'))); assert.ok(isNaN(F.lPerKm(5, 'x')));
});
test('trip', () => {
  const t = F.trip({ distance: 240, distUnit: 'km', roundTrip: true, eff: 12, effUnit: 'kmpl', price: 0.239, extras: 1, people: 3 });
  near(t.km, 480); near(t.litres, 40); near(t.fuelCost, 9.56); near(t.total, 10.56); near(t.perPerson, 3.52); near(t.co2kg, 92.4);
  near(F.trip({ distance: 100, distUnit: 'mi', eff: 10, effUnit: 'kmpl', price: 1 }).km, 160.9344);
  assert.equal(F.trip({ distance: 0, eff: 10, effUnit: 'kmpl', price: 1 }), null);
});
test('range and split', () => {
  near(F.range(10, { eff: 12, effUnit: 'kmpl', price: 0.25 }), 480);
  assert.deepEqual(F.split(10, 3, 3), [3.334, 3.333, 3.333]); assert.equal(F.split(10, 3, 3).reduce((a, b) => a + b, 0).toFixed(3), '10.000');
});
