(function() {
  var full = document.getElementById("full_name");
  var first = document.getElementById("name_first"), middle = document.getElementById("name_middle"), last = document.getElementById("name_last");
  if (!full || !first || !middle || !last) return;
  var form = full.form;
  var clean = function(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  };
  var joined = "";
  function join() {
    joined = full.value = [first.value, middle.value, last.value].map(clean).filter(Boolean).join(" ");
  }
  var PARTICLE = /^(de|del|dela|della|delos|de\.|dos|da|das|di|la|las|los|san|santa|sta\.?|sto\.?|van|von|y)$/i;
  function split(name) {
    var w = clean(name).split(" ").filter(Boolean);
    if (!w.length) return null;
    if (w.length === 1) return { first: w[0], middle: "", last: "" };
    var i = w.length - 1;
    while (i > 1 && PARTICLE.test(w[i - 1])) i--;
    var lastName = w.slice(i).join(" "), rest = w.slice(0, i);
    var mid = rest.length >= 3 ? rest.pop() : "";
    return { first: rest.join(" "), middle: mid, last: lastName };
  }
  function fillFrom(name) {
    if (clean(first.value) || clean(last.value)) return;
    var p = split(name);
    if (!p) return;
    first.value = p.first;
    middle.value = p.middle;
    last.value = p.last;
    [first, middle, last].forEach(function(el) {
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  [first, middle, last].forEach(function(el) {
    el.addEventListener("input", join);
    el.addEventListener("change", join);
  });
  function sync() {
    if (full.value !== joined) fillFrom(full.value);
    join();
  }
  full.addEventListener("change", sync);
  if (form) {
    form.addEventListener("change", sync);
    form.addEventListener("submit", join, true);
  }
  window.PVNameParts = { split };
  join();
})();
