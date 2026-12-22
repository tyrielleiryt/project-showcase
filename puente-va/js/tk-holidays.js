(function() {
  "use strict";
  var COUNTRIES = [["US", "United States"], ["PH", "Philippines"], ["MX", "Mexico"], ["ES", "Spain"]];
  function iso(y, m, d) {
    return y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }
  function nth(y, m, wd, n) {
    if (n > 0) {
      var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
      return iso(y, m, 1 + (wd - first + 7) % 7 + (n - 1) * 7);
    }
    var lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate(), lastWd = new Date(Date.UTC(y, m - 1, lastDay)).getUTCDay();
    return iso(y, m, lastDay - (lastWd - wd + 7) % 7);
  }
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), month = Math.floor((h + l - 7 * m + 114) / 31), day = (h + l - 7 * m + 114) % 31 + 1;
    return Date.UTC(y, month - 1, day);
  }
  function shift(ms, days) {
    var d = new Date(ms + days * 864e5);
    return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  function year(y) {
    var e = easter(y), list = [];
    function add(c, date, name) {
      list.push([date, c, name]);
    }
    add("US", iso(y, 1, 1), "New Year's Day");
    add("US", nth(y, 1, 1, 3), "Martin Luther King Jr. Day");
    add("US", nth(y, 2, 1, 3), "Presidents' Day");
    add("US", nth(y, 5, 1, -1), "Memorial Day");
    add("US", iso(y, 6, 19), "Juneteenth");
    add("US", iso(y, 7, 4), "Independence Day");
    add("US", nth(y, 9, 1, 1), "Labor Day");
    add("US", nth(y, 10, 1, 2), "Columbus Day / Indigenous Peoples' Day");
    add("US", iso(y, 11, 11), "Veterans Day");
    add("US", nth(y, 11, 4, 4), "Thanksgiving");
    add("US", iso(y, 12, 25), "Christmas Day");
    add("PH", iso(y, 1, 1), "New Year's Day");
    add("PH", iso(y, 4, 9), "Day of Valor (Araw ng Kagitingan)");
    add("PH", shift(e, -3), "Maundy Thursday");
    add("PH", shift(e, -2), "Good Friday");
    add("PH", shift(e, -1), "Black Saturday");
    add("PH", iso(y, 5, 1), "Labor Day");
    add("PH", iso(y, 6, 12), "Independence Day");
    add("PH", iso(y, 8, 21), "Ninoy Aquino Day");
    add("PH", nth(y, 8, 1, -1), "National Heroes Day");
    add("PH", iso(y, 11, 1), "All Saints' Day");
    add("PH", iso(y, 11, 2), "All Souls' Day");
    add("PH", iso(y, 11, 30), "Bonifacio Day");
    add("PH", iso(y, 12, 8), "Feast of the Immaculate Conception");
    add("PH", iso(y, 12, 24), "Christmas Eve");
    add("PH", iso(y, 12, 25), "Christmas Day");
    add("PH", iso(y, 12, 30), "Rizal Day");
    add("PH", iso(y, 12, 31), "New Year's Eve");
    add("MX", iso(y, 1, 1), "New Year's Day");
    add("MX", nth(y, 2, 1, 1), "Constitution Day");
    add("MX", nth(y, 3, 1, 3), "Benito Juárez's Birthday");
    add("MX", iso(y, 5, 1), "Labor Day");
    add("MX", iso(y, 9, 16), "Independence Day");
    add("MX", nth(y, 11, 1, 3), "Revolution Day");
    add("MX", iso(y, 12, 25), "Christmas Day");
    add("ES", iso(y, 1, 1), "New Year's Day");
    add("ES", iso(y, 1, 6), "Epiphany");
    add("ES", shift(e, -2), "Good Friday");
    add("ES", iso(y, 5, 1), "Labor Day");
    add("ES", iso(y, 8, 15), "Assumption Day");
    add("ES", iso(y, 10, 12), "National Day of Spain");
    add("ES", iso(y, 11, 1), "All Saints' Day");
    add("ES", iso(y, 12, 6), "Constitution Day");
    add("ES", iso(y, 12, 8), "Feast of the Immaculate Conception");
    add("ES", iso(y, 12, 25), "Christmas Day");
    return list;
  }
  var cache = {};
  function on(date, countries) {
    var y = +String(date).slice(0, 4);
    if (!y) return [];
    if (!cache[y]) cache[y] = year(y);
    return cache[y].filter(function(x) {
      return x[0] === date && (!countries || countries.indexOf(x[1]) !== -1);
    }).map(function(x) {
      return { c: x[1], name: x[2] };
    });
  }
  window.PVHolidays = { COUNTRIES, on };
})();
