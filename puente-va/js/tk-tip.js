(function() {
  var SEL = ".tk-rb-btn, .tk-rb-mini, .tk-rb-color, .tk-to-type, .tk-to-tpl, .tk-rb-ctx[title]";
  var tip = null, timer = null, cur = null, saved = "";
  function hide() {
    clearTimeout(timer);
    timer = null;
    if (tip) tip.classList.remove("is-on");
    if (cur && saved && !cur.getAttribute("title")) cur.setAttribute("title", saved);
    cur = null;
    saved = "";
  }
  function show(el, text) {
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "tk-tip";
      tip.setAttribute("role", "tooltip");
      document.body.appendChild(tip);
    }
    tip.textContent = text;
    tip.style.left = "0px";
    tip.style.top = "0px";
    tip.classList.add("is-on");
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, hh = tip.offsetHeight, vw = document.documentElement.clientWidth;
    var x = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2));
    var y = r.bottom + 8;
    if (y + hh > window.innerHeight - 8) y = Math.max(8, r.top - hh - 8);
    tip.style.left = Math.round(x) + "px";
    tip.style.top = Math.round(y) + "px";
  }
  document.addEventListener("mouseover", function(e) {
    if (e.target.closest && e.target.closest(".tk-tip")) return;
    var el = e.target.closest ? e.target.closest(SEL) : null;
    if (el === cur) return;
    hide();
    if (!el || window.matchMedia && window.matchMedia("(hover: none)").matches) return;
    var text = el.getAttribute("title");
    if (!text) return;
    cur = el;
    saved = text;
    el.removeAttribute("title");
    timer = setTimeout(function() {
      if (cur === el) show(el, text);
    }, 380);
  });
  document.addEventListener("mouseout", function(e) {
    if (cur && !cur.contains(e.relatedTarget)) hide();
  });
  document.addEventListener("mousedown", hide, true);
  document.addEventListener("scroll", hide, true);
  document.addEventListener("keydown", hide, true);
})();
