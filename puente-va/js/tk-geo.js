(function() {
  "use strict";
  var TK = window.TK;
  if (!TK) return;
  var h = TK.h, T = function(s) {
    return window.PVLang && window.PVLang.t ? window.PVLang.t(s) : s;
  };
  var TOP = "Philippines";
  var COUNTRIES = "United States|Canada|Mexico|Spain|United Kingdom|Australia|India|Afghanistan|Albania|Algeria|Argentina|Armenia|Austria|Azerbaijan|Bahrain|Bangladesh|Belarus|Belgium|Bolivia|Bosnia and Herzegovina|Brazil|Bulgaria|Cambodia|Cameroon|Chile|China|Colombia|Costa Rica|Croatia|Cuba|Cyprus|Czechia|Denmark|Dominican Republic|Ecuador|Egypt|El Salvador|Estonia|Ethiopia|Finland|France|Georgia|Germany|Ghana|Greece|Guatemala|Honduras|Hong Kong|Hungary|Iceland|Indonesia|Iran|Iraq|Ireland|Israel|Italy|Jamaica|Japan|Jordan|Kazakhstan|Kenya|Kuwait|Latvia|Lebanon|Lithuania|Luxembourg|Malaysia|Malta|Morocco|Nepal|Netherlands|New Zealand|Nicaragua|Nigeria|Norway|Pakistan|Panama|Paraguay|Peru|Poland|Portugal|Puerto Rico|Qatar|Romania|Russia|Saudi Arabia|Serbia|Singapore|Slovakia|Slovenia|South Africa|South Korea|Sri Lanka|Sweden|Switzerland|Taiwan|Thailand|Turkey|Ukraine|United Arab Emirates|Uruguay|Venezuela|Vietnam|Zimbabwe".split("|");
  COUNTRIES.sort(function(a, b) {
    return a.localeCompare(b);
  });
  var L = function(s) {
    return s.split("|");
  };
  var STATES = { "Philippines": L("Abra|Agusan del Norte|Agusan del Sur|Aklan|Albay|Antique|Apayao|Aurora|Basilan|Bataan|Batanes|Batangas|Benguet|Biliran|Bohol|Bukidnon|Bulacan|Cagayan|Camarines Norte|Camarines Sur|Camiguin|Capiz|Catanduanes|Cavite|Cebu|Cotabato|Davao de Oro|Davao del Norte|Davao del Sur|Davao Occidental|Davao Oriental|Dinagat Islands|Eastern Samar|Guimaras|Ifugao|Ilocos Norte|Ilocos Sur|Iloilo|Isabela|Kalinga|La Union|Laguna|Lanao del Norte|Lanao del Sur|Leyte|Maguindanao del Norte|Maguindanao del Sur|Marinduque|Masbate|Metro Manila (NCR)|Misamis Occidental|Misamis Oriental|Mountain Province|Negros Occidental|Negros Oriental|Northern Samar|Nueva Ecija|Nueva Vizcaya|Occidental Mindoro|Oriental Mindoro|Palawan|Pampanga|Pangasinan|Quezon|Quirino|Rizal|Romblon|Samar|Sarangani|Siquijor|Sorsogon|South Cotabato|Southern Leyte|Sultan Kudarat|Sulu|Surigao del Norte|Surigao del Sur|Tarlac|Tawi-Tawi|Zambales|Zamboanga del Norte|Zamboanga del Sur|Zamboanga Sibugay"), "United States": L("Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming"), "Canada": L("Alberta|British Columbia|Manitoba|New Brunswick|Newfoundland and Labrador|Northwest Territories|Nova Scotia|Nunavut|Ontario|Prince Edward Island|Quebec|Saskatchewan|Yukon"), "Mexico": L("Aguascalientes|Baja California|Baja California Sur|Campeche|Chiapas|Chihuahua|Ciudad de México|Coahuila|Colima|Durango|Guanajuato|Guerrero|Hidalgo|Jalisco|México|Michoacán|Morelos|Nayarit|Nuevo León|Oaxaca|Puebla|Querétaro|Quintana Roo|San Luis Potosí|Sinaloa|Sonora|Tabasco|Tamaulipas|Tlaxcala|Veracruz|Yucatán|Zacatecas"), "Spain": L("Andalucía|Aragón|Asturias|Baleares|Canarias|Cantabria|Castilla-La Mancha|Castilla y León|Cataluña|Ceuta|Comunidad Valenciana|Extremadura|Galicia|La Rioja|Madrid|Melilla|Murcia|Navarra|País Vasco"), "United Kingdom": L("England|Northern Ireland|Scotland|Wales"), "Australia": L("Australian Capital Territory|New South Wales|Northern Territory|Queensland|South Australia|Tasmania|Victoria|Western Australia"), "India": L("Andhra Pradesh|Assam|Bihar|Chhattisgarh|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Odisha|Punjab|Rajasthan|Tamil Nadu|Telangana|Uttar Pradesh|Uttarakhand|West Bengal") };
  var ES = { "Philippines": "Filipinas", "United States": "Estados Unidos", "Canada": "Canadá", "Mexico": "México", "Spain": "España" };
  var ZIP = { "Philippines": "e.g. 1100", "United States": "e.g. 90210", "Canada": "e.g. M5V 2T6", "Mexico": "e.g. 01000", "Spain": "e.g. 28001", "United Kingdom": "e.g. SW1A 1AA" };
  function countries() {
    return [TOP].concat(COUNTRIES.filter(function(c) {
      return c !== TOP;
    }));
  }
  function compose(a) {
    a = a || {};
    var stateZip = [a.state, a.zip].filter(Boolean).join(" ");
    return [a.street, a.city, stateZip, a.country].map(function(x) {
      return String(x || "").trim();
    }).filter(Boolean).join(", ");
  }
  function guess(loc) {
    var parts = String(loc || "").replace(/\(remote\)/i, "").split(",").map(function(x) {
      return x.trim();
    }).filter(Boolean);
    var last = parts[parts.length - 1], all = countries();
    if (last && all.indexOf(last) >= 0) return { city: parts.slice(0, -1).join(", "), country: last };
    return null;
  }
  function block(obj, onChange, ui) {
    var inCls = ui.cls || "";
    function txt(key, ph, ac) {
      var i = h("input", { type: "text", className: inCls, value: obj[key] || "", placeholder: ph ? T(ph) : null, autocomplete: ac || "off", oninput: function() {
        obj[key] = this.value;
        onChange();
      } });
      return i;
    }
    var stateHost = h("span", { className: "geo-state" });
    function drawState() {
      TK.clear(stateHost);
      var list = STATES[obj.country];
      if (list) {
        var sel = h("select", { className: inCls, "aria-label": T("State / Province"), onchange: function() {
          obj.state = this.value;
          onChange();
        } }, [h("option", { value: "", text: T("Choose…") })].concat(list.map(function(s) {
          return h("option", { value: s, selected: s === obj.state ? "selected" : null, text: s });
        })));
        if (obj.state && list.indexOf(obj.state) < 0) sel.appendChild(h("option", { value: obj.state, selected: "selected", text: obj.state }));
        stateHost.appendChild(sel);
      } else stateHost.appendChild(h("input", { type: "text", className: inCls, value: obj.state || "", placeholder: T("State / Province / Region"), autocomplete: "address-level1", oninput: function() {
        obj.state = this.value;
        onChange();
      } }));
    }
    var zip = txt("zip", ZIP[obj.country] || "Zip / Postal code", "postal-code");
    var country = h("select", { className: inCls, "aria-label": T("Country"), autocomplete: "country-name", onchange: function() {
      obj.country = this.value;
      obj.state = "";
      drawState();
      zip.placeholder = T(ZIP[obj.country] || "Zip / Postal code");
      onChange();
    } }, [h("option", { value: "", text: T("Choose…") })].concat(countries().map(function(c, i) {
      var o = h("option", { value: c, selected: c === obj.country ? "selected" : null, text: window.PVLang && window.PVLang.lang === "es" && ES[c] || c });
      return o;
    })));
    var cs = country.querySelectorAll("option");
    if (cs[1] && cs[2]) cs[1].setAttribute("data-top", "1");
    drawState();
    return [ui.wrap("Address", txt("street", "Street, building, barangay", "street-address"), true), ui.wrap("City", txt("city", "", "address-level2")), ui.wrap("State / Province", stateHost), ui.wrap("Country", country), ui.wrap("Zip code", zip)];
  }
  function puentefy(o) {
    var base = o.label || "Puente-fy", btn;
    var undo = null, msg = null;
    function say(t, ok) {
      var host = btn.closest("label") || btn.parentNode;
      if (!host) return;
      if (!msg || !msg.isConnected) {
        msg = document.createElement("span");
        msg.className = "pf-msg";
        msg.setAttribute("role", "alert");
        host.appendChild(msg);
      }
      msg.classList.toggle("is-ok", !!ok);
      msg.textContent = T(t);
      clearTimeout(say.t);
      say.t = setTimeout(function() {
        if (msg) msg.remove();
      }, 8e3);
    }
    function idle() {
      btn.disabled = false;
      btn.classList.remove("is-busy", "is-undo");
      btn.textContent = "";
      btn.appendChild(h("span", { "aria-hidden": "true", text: "✦ " }));
      btn.appendChild(document.createTextNode(T(base)));
      undo = null;
    }
    function toUndo(prev) {
      undo = prev;
      btn.classList.add("is-undo");
      btn.textContent = "↶ " + T("Undo");
      btn.title = T("Put back what you wrote");
    }
    btn = h("button", { type: "button", className: "pf-btn", title: T("Improve this with AI"), onclick: function() {
      if (undo !== null) {
        o.apply(undo.v, true);
        idle();
        return;
      }
      var d = o.get();
      btn.disabled = true;
      btn.classList.add("is-busy");
      btn.textContent = T("Puente-fying…");
      fetch(o.url || "/api/worker/resume/puentefy", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(o.body ? o.body(d) : { kind: o.kind, title: d.title || "", did: d.did || "", company: d.company || "", lang: o.lang ? o.lang() : "en" }) }).then(function(r) {
        return r.json().catch(function() {
          return {};
        }).then(function(j) {
          if (!r.ok) throw new Error(j.message || "The AI helper couldn't answer.");
          return j;
        });
      }).then(function(res) {
        btn.disabled = false;
        btn.classList.remove("is-busy");
        var prev = o.kind === "title" ? d.title : d.did;
        var next = o.result ? o.result(res) : o.kind === "title" ? res.title : res.bullets;
        if (String(next).trim().toLowerCase() === String(prev || "").trim().toLowerCase()) {
          idle();
          say("Already reads well. No change needed.", true);
          return;
        }
        o.apply(next);
        toUndo({ v: prev || "" });
        btn.classList.add("is-done");
        say(o.kind === "title" ? "Job title improved. Press Undo to put yours back." : "Rewritten. Read it and keep only what is true. Press Undo to put yours back.", true);
      }, function(err) {
        idle();
        say(err && err.message || "The AI helper couldn't answer.");
      });
    } });
    idle();
    return btn;
  }
  TK.geo = { countries, states: function(c) {
    return STATES[c] || null;
  }, compose, guess, block, puentefy };
})();
