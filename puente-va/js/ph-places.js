(function() {
  var loc = document.getElementById("location");
  var prov = document.getElementById("loc_province"), city = document.getElementById("loc_city");
  if (!loc || !prov || !city) return;
  var form = loc.form, data = null, written = "", pendingCity = "";
  var t = function(s) {
    return window.PVLang && window.PVLang.t ? window.PVLang.t(s) : s;
  };
  var norm = function(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(city of|city|municipality of|province of|province)\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  };
  function option(value, label) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = label;
    return o;
  }
  function fillCities(chosen) {
    var list = data && data[prov.value] || [];
    city.innerHTML = "";
    city.appendChild(option("", prov.value ? t("Choose a city or municipality") : t("Choose a province first")));
    list.forEach(function(c) {
      city.appendChild(option(c, c));
    });
    city.disabled = !list.length;
    if (chosen && list.indexOf(chosen) !== -1) city.value = chosen;
  }
  var DRAFT = "pv_draft_vaApplication_place";
  function join() {
    written = loc.value = prov.value && city.value ? city.value + ", " + prov.value : "";
    try {
      if (written) localStorage.setItem(DRAFT, written);
    } catch (e) {
    }
  }
  function match(text) {
    if (!data || !String(text || "").trim()) return null;
    var parts = String(text).split(",").map(norm).filter(Boolean);
    var provinces = Object.keys(data);
    var pHit = null, cHit = null;
    if (parts.length > 1) {
      var pn = parts[parts.length - 1];
      if (pn === "ncr" || pn === "metro manila" || pn === "metro") pn = "metro manila";
      pHit = provinces.filter(function(p) {
        return norm(p) === pn;
      })[0] || null;
    }
    var cn = parts[0];
    var search = pHit ? [pHit] : provinces;
    search.some(function(p) {
      var c = data[p].filter(function(x) {
        return norm(x) === cn;
      })[0];
      if (c) {
        pHit = p;
        cHit = c;
        return true;
      }
      return false;
    });
    if (!pHit && parts.length === 1) pHit = provinces.filter(function(p) {
      return norm(p) === cn;
    })[0] || null;
    return pHit ? { province: pHit, city: cHit } : null;
  }
  function apply(text) {
    if (!data) {
      pendingCity = text;
      return;
    }
    if (prov.value && city.value) return;
    var m = match(text);
    if (!m) return;
    prov.value = m.province;
    fillCities(m.city);
    join();
    [prov, city].forEach(function(el) {
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  prov.addEventListener("change", function() {
    fillCities("");
    join();
  });
  city.addEventListener("change", join);
  function sync() {
    if (loc.value && loc.value !== written) apply(loc.value);
    else join();
  }
  loc.addEventListener("change", sync);
  if (form) {
    form.addEventListener("change", function(e) {
      if (e.target !== prov && e.target !== city) sync();
    });
    form.addEventListener("submit", join, true);
  }
  fetch(window.PVBASE + "data/ph-places.json", { credentials: "same-origin" }).then(function(r) {
    return r.ok ? r.json() : null;
  }).then(function(j) {
    data = j && j.provinces;
    if (!data) return;
    Object.keys(data).forEach(function(p) {
      prov.appendChild(option(p, p));
    });
    var draft = null;
    try {
      draft = localStorage.getItem(DRAFT);
    } catch (e) {
    }
    if (draft) apply(draft);
    if (pendingCity) apply(pendingCity);
    else if (loc.value && loc.value !== written) apply(loc.value);
  }).catch(function() {
  });
  window.PVPlaces = { match };
})();
