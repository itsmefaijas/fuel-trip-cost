/* Trip fuel cost maths. Browser: window.Fuel. Node: require('./fuel.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Fuel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KM_PER_MILE = 1.609344, L_PER_USGAL = 3.785411784, L_PER_UKGAL = 4.54609;
  /** convert an efficiency value to litres per km */
  function lPerKm(value, unit) {
    value = +value; if (!(value > 0)) return NaN;
    switch (unit) { case 'kmpl': return 1 / value; case 'l100': return value / 100; case 'mpgus': return L_PER_USGAL / (value * KM_PER_MILE); case 'mpguk': return L_PER_UKGAL / (value * KM_PER_MILE); case 'kwh100': return value / 100; default: return NaN; }
  }
  function fromLPerKm(x, unit) { switch (unit) { case 'kmpl': return 1 / x; case 'l100': return x * 100; case 'mpgus': return L_PER_USGAL / (x * KM_PER_MILE); case 'mpguk': return L_PER_UKGAL / (x * KM_PER_MILE); case 'kwh100': return x * 100; } return NaN; }
  /**
   * o: {distance, distUnit: 'km'|'mi', roundTrip, eff, effUnit, price (per litre), extras (tolls, parking), people}
   */
  function trip(o) {
    var km = (+o.distance || 0) * (o.distUnit === 'mi' ? KM_PER_MILE : 1) * (o.roundTrip ? 2 : 1), lpk = lPerKm(o.eff, o.effUnit) * (1 + Math.max(0, +o.adjust || 0) / 100);
    if (!(km > 0) || isNaN(lpk) || !(+o.price >= 0)) return null;
    var litres = km * lpk, fuel = litres * +o.price, total = fuel + Math.max(0, +o.extras || 0), people = Math.max(1, Math.round(+o.people || 1));
    return { km: km, litres: litres, fuelCost: fuel, total: total, perPerson: total / people, perKm: fuel / km, people: people, co2kg: o.effUnit === 'kwh100' ? null : litres * 2.31, ev: o.effUnit === 'kwh100' };
  }
  /** how far a given budget goes */
  function range(budget, o) { var lpk = lPerKm(o.eff, o.effUnit); if (!(+o.price > 0) || isNaN(lpk)) return NaN; return budget / +o.price / lpk; }
  /** split total among people in fair shares that add up exactly in minor units */
  function split(total, people, decimals) { var f = Math.pow(10, decimals), minor = Math.round(total * f), base = Math.floor(minor / people), rest = minor - base * people, out = []; for (var i = 0; i < people; i++) out.push((base + (i < rest ? 1 : 0)) / f); return out; }
  /** fuel stops for a tank size (starting full) and range per tank */
  function tank(litres, km, tankL) { tankL = +tankL; if (!(tankL > 0) || !(litres > 0)) return null; return { stops: Math.max(0, Math.ceil(litres / tankL - 1e-9) - 1), rangeKm: tankL / (litres / km) }; }
  /** driving time with a short break every `every` hours */
  function driveTime(km, speed, every, breakMin) { speed = +speed; if (!(speed > 0)) return null; var h = km / speed, breaks = every ? Math.max(0, Math.ceil(h / every - 1e-9) - 1) : 0, total = h * 60 + breaks * (breakMin || 15); return { driveMin: Math.round(h * 60), breaks: breaks, totalMin: Math.round(total) }; }
  /** monthly and yearly commute cost */
  function commute(kmPerDay, days, o) { var lpk = lPerKm(o.eff, o.effUnit) * (1 + Math.max(0, +o.adjust || 0) / 100); if (isNaN(lpk) || !(+o.price >= 0)) return null; var month = kmPerDay * days * lpk * +o.price; return { month: month, year: month * 12, litresMonth: kmPerDay * days * lpk }; }
  /** real fuel use from fill-ups [{odo, litres}] (each fill to full); first fill only sets the start */
  function logEff(fills) { var f = (fills || []).filter(function (x) { return +x.odo > 0 && +x.litres > 0; }).sort(function (a, b) { return a.odo - b.odo; }); if (f.length < 2) return null; var km = f[f.length - 1].odo - f[0].odo, l = f.slice(1).reduce(function (a, x) { return a + +x.litres; }, 0); return km > 0 ? { kmpl: km / l, l100: l / km * 100, km: km, litres: l } : null; }
  /** split by weights (e.g. driver 0, others 1) in minor units that add up exactly */
  function weighted(total, weights, decimals) { var f = Math.pow(10, decimals), minor = Math.round(total * f), sw = weights.reduce(function (a, w) { return a + w; }, 0); if (!sw) return weights.map(function () { return 0; }); var raw = weights.map(function (w) { return minor * w / sw; }), out = raw.map(Math.floor), rest = minor - out.reduce(function (a, b) { return a + b; }, 0), order = raw.map(function (r, i) { return { i: i, frac: r - Math.floor(r) }; }).sort(function (a, b) { return b.frac - a.frac; }); for (var k = 0; k < rest; k++) out[order[k % order.length].i]++; return out.map(function (x) { return x / f; }); }
  /** compare two cars or fuel grades for the same distance */
  function compare(km, a, b) { var ca = km * lPerKm(a.eff, a.effUnit) * +a.price, cb = km * lPerKm(b.eff, b.effUnit) * +b.price; return { a: ca, b: cb, diff: ca - cb }; }
  var KEYS = ['distance', 'distUnit', 'roundTrip', 'eff', 'effUnit', 'price', 'cur', 'extras', 'people', 'adjust'];
  function encode(o) { return '#' + KEYS.filter(function (k) { return o[k] != null && o[k] !== ''; }).map(function (k) { return k + '=' + encodeURIComponent(o[k] === true ? 1 : o[k] === false ? 0 : o[k]); }).join('&'); }
  function decode(h) { var q = {}, out = {}; String(h || '').replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); }); KEYS.forEach(function (k) { var v = q[k]; if (v == null) return; if (k === 'distUnit') { if (v === 'km' || v === 'mi') out[k] = v; } else if (k === 'effUnit') { if (['kmpl', 'l100', 'mpgus', 'mpguk', 'kwh100'].indexOf(v) >= 0) out[k] = v; } else if (k === 'cur') { if (/^[A-Z]{3}$/.test(v)) out[k] = v; } else if (k === 'roundTrip') out[k] = v === '1'; else { var n = parseFloat(v); if (isFinite(n) && n >= 0) out[k] = n; } }); return out; }
  return { tank: tank, driveTime: driveTime, commute: commute, logEff: logEff, weighted: weighted, compare: compare, encode: encode, decode: decode, lPerKm: lPerKm, fromLPerKm: fromLPerKm, trip: trip, range: range, split: split, KM_PER_MILE: KM_PER_MILE };
});
