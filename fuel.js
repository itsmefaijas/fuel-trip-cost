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
    switch (unit) { case 'kmpl': return 1 / value; case 'l100': return value / 100; case 'mpgus': return L_PER_USGAL / (value * KM_PER_MILE); case 'mpguk': return L_PER_UKGAL / (value * KM_PER_MILE); default: return NaN; }
  }
  function fromLPerKm(x, unit) { switch (unit) { case 'kmpl': return 1 / x; case 'l100': return x * 100; case 'mpgus': return L_PER_USGAL / (x * KM_PER_MILE); case 'mpguk': return L_PER_UKGAL / (x * KM_PER_MILE); } return NaN; }
  /**
   * o: {distance, distUnit: 'km'|'mi', roundTrip, eff, effUnit, price (per litre), extras (tolls, parking), people}
   */
  function trip(o) {
    var km = (+o.distance || 0) * (o.distUnit === 'mi' ? KM_PER_MILE : 1) * (o.roundTrip ? 2 : 1), lpk = lPerKm(o.eff, o.effUnit);
    if (!(km > 0) || isNaN(lpk) || !(+o.price >= 0)) return null;
    var litres = km * lpk, fuel = litres * +o.price, total = fuel + Math.max(0, +o.extras || 0), people = Math.max(1, Math.round(+o.people || 1));
    return { km: km, litres: litres, fuelCost: fuel, total: total, perPerson: total / people, perKm: fuel / km, people: people, co2kg: litres * 2.31 };
  }
  /** how far a given budget goes */
  function range(budget, o) { var lpk = lPerKm(o.eff, o.effUnit); if (!(+o.price > 0) || isNaN(lpk)) return NaN; return budget / +o.price / lpk; }
  /** split total among people in fair shares that add up exactly in minor units */
  function split(total, people, decimals) { var f = Math.pow(10, decimals), minor = Math.round(total * f), base = Math.floor(minor / people), rest = minor - base * people, out = []; for (var i = 0; i < people; i++) out.push((base + (i < rest ? 1 : 0)) / f); return out; }
  return { lPerKm: lPerKm, fromLPerKm: fromLPerKm, trip: trip, range: range, split: split, KM_PER_MILE: KM_PER_MILE };
});
