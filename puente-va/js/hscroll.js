(function() {
  "use strict";
  var SEL = ".dash-shortcuts, .dash-stats, .dash-forme-list, .tk-tiles, .ts-roles, .dr-grid, .tk-to-types, .tk-to-pages";
  function enhance(row) {
    if (row.getAttribute("data-hs") || !row.parentNode || row.classList.contains("tk-tiles-grid")) return;
    row.setAttribute("data-hs", "1");
    var wrap = document.createElement("div");
    wrap.className = "hs-wrap";
    row.parentNode.insertBefore(wrap, row);
    wrap.appendChild(row);
    function mk(dir) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hs-btn hs-" + dir;
      b.hidden = true;
      b.setAttribute("aria-label", dir === "prev" ? "Scroll left" : "Scroll right");
      b.textContent = dir === "prev" ? "‹" : "›";
      b.addEventListener("click", function() {
        row.scrollBy({ left: (dir === "prev" ? -1 : 1) * Math.max(200, row.clientWidth * 0.8), behavior: "smooth" });
      });
      wrap.appendChild(b);
      return b;
    }
    var p = mk("prev"), n = mk("next");
    function upd() {
      p.hidden = row.scrollLeft < 8;
      n.hidden = row.scrollLeft + row.clientWidth >= row.scrollWidth - 8;
    }
    row.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    if (window.ResizeObserver) new ResizeObserver(upd).observe(row);
    new MutationObserver(upd).observe(row, { childList: true });
    upd();
    setTimeout(upd, 600);
  }
  function scan() {
    Array.prototype.forEach.call(document.querySelectorAll(SEL), enhance);
  }
  scan();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
