(function() {
  "use strict";
  var KEY = "pv_lang";
  function stored() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }
  function store(v) {
    try {
      localStorage.setItem(KEY, v);
    } catch (e) {
    }
  }
  var fromUrl = new URLSearchParams(location.search).get("lang");
  if (fromUrl === "en" || fromUrl === "es") store(fromUrl);
  var lang = fromUrl || stored() || ((navigator.language || "").toLowerCase().indexOf("es") === 0 ? "es" : "en");
  if (lang !== "es") lang = "en";
  var forced = document.documentElement.getAttribute("data-force-lang");
  if ((forced === "en" || forced === "es") && !fromUrl) {
    if (!stored()) store(forced);
    lang = forced;
  }
  var DICT = window.PV_ES || {};
  var PATTERNS = (window.PV_ES_PATTERNS || []).map(function(p) {
    return [new RegExp(p[0]), p[1], p[2]];
  });
  var missing = {};
  var produced = {};
  Object.keys(DICT).forEach(function(k) {
    produced[DICT[k]] = true;
  });
  function norm(s) {
    return s.replace(/\s+/g, " ").trim();
  }
  function es(text, inner) {
    var key = norm(text);
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(DICT, key)) return DICT[key];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = key.match(PATTERNS[i][0]);
      if (m) {
        var changed = false;
        var out = PATTERNS[i][1].replace(/\$(\d)/g, function(_, n) {
          var part = m[Number(n)] || "";
          var t = es(part, true);
          if (t !== null) changed = true;
          return t !== null ? t : part;
        });
        if (out !== PATTERNS[i][1].replace(/\$(\d)/g, function(_, n) {
          return m[Number(n)] || "";
        }) || changed) return out;
        if (PATTERNS[i][2] !== "split") return out;
      }
    }
    if (!inner && !produced[key] && /[A-Za-z]{2}/.test(key)) missing[key] = true;
    return null;
  }
  window.PVLang = { lang, t: function(text) {
    return lang === "es" ? es(text) || text : text;
  }, set: function(v) {
    store(v);
    var alt = document.documentElement.getAttribute("data-alt-url");
    if (forced && v !== forced && alt) {
      location.href = alt;
      return;
    }
    var u = new URL(location.href);
    u.searchParams.delete("lang");
    location.href = u.toString();
  }, missing: function() {
    return Object.keys(missing);
  } };
  document.documentElement.lang = lang;
  var SKIP = "script, style, textarea, code, [data-no-translate], [contenteditable]";
  function skipped(node) {
    var elm = node.nodeType === 1 ? node : node.parentElement;
    if (!elm || elm.closest(SKIP)) return true;
    var tagged = elm.closest("[lang]");
    return !!(tagged && tagged !== document.documentElement && tagged.getAttribute("lang") !== "en");
  }
  function translateText(node) {
    if (skipped(node)) return;
    var spanish = es(node.data);
    if (spanish === null) return;
    var lead = node.data.match(/^\s*/)[0], trail = node.data.match(/\s*$/)[0];
    produced[norm(spanish)] = true;
    var next = lead + spanish + trail;
    if (next !== node.data) node.data = next;
  }
  var ATTRS = ["placeholder", "aria-label", "title", "alt"];
  function translateAttrs(elm) {
    if (elm.closest(SKIP)) return;
    ATTRS.forEach(function(a) {
      var v = elm.getAttribute(a);
      if (!v) return;
      var spanish = es(v);
      if (spanish !== null && spanish !== v) elm.setAttribute(a, spanish);
    });
    if (elm.tagName === "INPUT" && /^(submit|button)$/i.test(elm.type) && elm.value) {
      var s = es(elm.value);
      if (s !== null) elm.value = s;
    }
  }
  function translateTree(root) {
    if (root.nodeType === 3) {
      translateText(root);
      return;
    }
    if (root.nodeType !== 1) return;
    translateAttrs(root);
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var n;
    while (n = walker.nextNode()) {
      if (n.nodeType === 3) translateText(n);
      else translateAttrs(n);
    }
  }
  function translateTitle() {
    var t = document.title, whole = es(t, true), parts = t.split(" — ");
    var first = whole === null ? es(parts[0], true) : null;
    if (whole !== null) document.title = whole;
    else if (first !== null) document.title = [first].concat(parts.slice(1)).join(" — ");
    var desc = document.querySelector('meta[name="description"]');
    if (desc) {
      var d = es(desc.content);
      if (d !== null) desc.content = d;
    }
  }
  function addSwitch() {
    var bar = document.querySelector(".header-inner");
    if (!bar || bar.querySelector(".lang-switch")) return;
    var group = document.createElement("div");
    group.className = "lang-switch";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Language / Idioma");
    group.setAttribute("data-no-translate", "");
    [["en", "EN", "English"], ["es", "ES", "Español"]].forEach(function(o) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = o[1];
      b.title = o[2];
      b.setAttribute("lang", o[0]);
      b.setAttribute("aria-pressed", String(lang === o[0]));
      b.addEventListener("click", function() {
        if (lang !== o[0]) window.PVLang.set(o[0]);
      });
      group.appendChild(b);
    });
    bar.appendChild(group);
  }
  function start() {
    addSwitch();
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang-only]"), function(n) {
      n.hidden = n.getAttribute("data-lang-only") !== lang;
    });
    Array.prototype.forEach.call(document.querySelectorAll("input[data-ui-lang]"), function(n) {
      n.value = lang;
    });
    if (lang !== "es") return;
    translateTitle();
    translateTree(document.body);
    new MutationObserver(function(records) {
      records.forEach(function(r) {
        if (r.type === "characterData") translateText(r.target);
        else if (r.type === "attributes") translateAttrs(r.target);
        else Array.prototype.forEach.call(r.addedNodes, translateTree);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
