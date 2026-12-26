(function () {
  'use strict';
  var F = window.Fuel, $ = function (id) { return document.getElementById(id); }, IDS = ['distance', 'distUnit', 'roundTrip', 'eff', 'effUnit', 'price', 'cur', 'extras', 'people', 'budget'], DEC = { OMR: 3, KWD: 3, BHD: 3 }, sum = '';
  var ROUTES = [['Muscat → Sohar', 230], ['Muscat → Sur', 210], ['Muscat → Nizwa', 165], ['Muscat → Salalah', 1040], ['Sohar → Dubai', 230], ['Muscat → Dubai', 450], ['Dubai → Abu Dhabi', 140], ['Dubai → Al Ain', 130], ['Riyadh → Dammam', 410], ['Doha → Riyadh', 590]];
  ROUTES.forEach(function (r) { var b = document.createElement('button'); b.type = 'button'; b.textContent = r[0]; b.onclick = function () { $('distance').value = r[1]; $('distUnit').value = 'km'; calc(); }; $('routes').appendChild(b); });
  try { var s = JSON.parse(localStorage.getItem('fuel-trip')); if (s) IDS.forEach(function (k) { if (s[k] == null) return; if ($(k).type === 'checkbox') $(k).checked = s[k]; else $(k).value = s[k]; }); } catch (e) {}
  function val(k) { return $(k).type === 'checkbox' ? $(k).checked : $(k).value; }
  function money(v) { var d = DEC[$('cur').value] != null ? DEC[$('cur').value] : 2; return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' ' + $('cur').value; }
  function calc() {
    var keep = {}; IDS.forEach(function (k) { keep[k] = val(k); }); try { localStorage.setItem('fuel-trip', JSON.stringify(keep)); } catch (e) {}
    var o = { distance: val('distance'), distUnit: val('distUnit'), roundTrip: val('roundTrip'), eff: val('eff'), effUnit: val('effUnit'), price: val('price'), extras: val('extras'), people: val('people') }, t = F.trip(o), big = $('big'); big.textContent = '';
    if (!t) { $('err').textContent = 'Enter a distance, how much fuel the car uses and the fuel price.'; $('shares').textContent = ''; sum = ''; } else {
      $('err').textContent = ''; var mi = o.distUnit === 'mi';
      [['Distance', (mi ? (t.km / F.KM_PER_MILE).toFixed(0) + ' miles' : t.km.toFixed(0) + ' km')], ['Fuel needed', t.litres.toFixed(1) + ' litres'], ['Fuel cost', money(t.fuelCost)], ['Total trip cost', money(t.total)], ['Per person', money(t.perPerson)], ['CO₂ (petrol)', Math.round(t.co2kg) + ' kg']].forEach(function (x) { var d = document.createElement('div'), b = document.createElement('b'); d.textContent = x[0]; b.textContent = x[1]; d.appendChild(b); big.appendChild(d); });
      var shares = F.split(t.total, t.people, DEC[$('cur').value] != null ? DEC[$('cur').value] : 2);
      $('shares').textContent = t.people > 1 ? 'Shares that add up exactly: ' + shares.map(money).join(', ') + '.' : 'Cost per ' + (mi ? 'mile: ' + money(t.perKm * F.KM_PER_MILE) : 'km: ' + money(t.perKm)) + '.';
      sum = 'Trip: ' + (mi ? (t.km / F.KM_PER_MILE).toFixed(0) + ' miles' : t.km.toFixed(0) + ' km') + (o.roundTrip ? ' (round trip)' : '') + '\nFuel: ' + t.litres.toFixed(1) + ' L = ' + money(t.fuelCost) + (+o.extras ? '\nOther costs: ' + money(+o.extras) : '') + '\nTotal: ' + money(t.total) + (t.people > 1 ? '\nEach of ' + t.people + ' people: ' + money(t.perPerson) : '');
    }
    var r = F.range(+val('budget') || 0, o); $('rangeOut').textContent = isNaN(r) ? '' : 'About ' + (o.distUnit === 'mi' ? Math.floor(r / F.KM_PER_MILE) + ' miles' : Math.floor(r) + ' km') + ' of driving for ' + money(+val('budget') || 0) + '.';
  }
  IDS.forEach(function (k) { $(k).addEventListener('input', calc); $(k).addEventListener('change', calc); });
  $('copy').onclick = function () { if (!sum) return; (navigator.clipboard ? navigator.clipboard.writeText(sum) : Promise.reject()).then(function () { $('msg').textContent = 'Summary copied. Paste it in your group chat.'; }, function () { $('msg').textContent = sum; }); };
  calc();
})();
