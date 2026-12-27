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
test('EV, extra use, tank stops, drive time', () => {
  const ev = F.trip({ distance: 100, distUnit: 'km', eff: 18, effUnit: 'kwh100', price: 0.03 }); near(ev.litres, 18); near(ev.fuelCost, 0.54); assert.equal(ev.co2kg, null); assert.ok(ev.ev);
  near(F.trip({ distance: 100, eff: 10, effUnit: 'kmpl', price: 1, adjust: 10 }).litres, 11);
  assert.deepEqual(F.tank(40, 480, 50), { stops: 0, rangeKm: 600 }); assert.equal(F.tank(120, 1200, 50).stops, 2); assert.equal(F.tank(100, 1000, 50).stops, 1);
  assert.deepEqual(F.driveTime(230, 100, 2, 15), { driveMin: 138, breaks: 1, totalMin: 153 }); assert.equal(F.driveTime(100, 0), null);
});
test('commute, fill-up log, weighted split, compare, link', () => {
  const c = F.commute(40, 22, { eff: 12, effUnit: 'kmpl', price: 0.24 }); near(c.month, 40 * 22 / 12 * 0.24); near(c.year, c.month * 12);
  const l = F.logEff([{ odo: 10000, litres: 30 }, { odo: 10500, litres: 40 }, { odo: 11000, litres: 45 }]); near(l.kmpl, 1000 / 85); assert.equal(F.logEff([{ odo: 1, litres: 1 }]), null);
  assert.deepEqual(F.weighted(10, [0, 1, 1, 1], 3), [0, 3.334, 3.333, 3.333]); assert.deepEqual(F.weighted(9, [2, 1], 2), [6, 3]);
  const cmp = F.compare(1000, { eff: 10, effUnit: 'kmpl', price: 0.24 }, { eff: 15, effUnit: 'kmpl', price: 0.24 }); near(cmp.diff, 24 - 16);
  const o = { distance: 230, distUnit: 'km', roundTrip: true, eff: 12, effUnit: 'kmpl', price: 0.239, cur: 'OMR', extras: 1, people: 3, adjust: 10 };
  assert.deepEqual(F.decode(F.encode(o)), o); assert.deepEqual(F.decode('#effUnit=evil&distance=-5&cur=omr'), {});
});
