(function() {
  "use strict";
  function fallback(el) {
    var r = document.createRange();
    r.selectNodeContents(el);
    var s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
    }
    return ok;
  }
  document.addEventListener("click", function(e) {
    var b = e.target.closest && e.target.closest("[data-copy]");
    if (!b) return;
    var el = document.querySelector(b.getAttribute("data-copy"));
    if (!el) return;
    var label = b.getAttribute("data-label") || b.textContent;
    b.setAttribute("data-label", label);
    var done = function(ok) {
      b.textContent = ok ? "Copied" : "Text selected: press Ctrl+C / Cmd+C";
      setTimeout(function() {
        b.textContent = label;
      }, 2500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.innerText).then(function() {
      done(true);
    }, function() {
      done(fallback(el));
    });
    else done(fallback(el));
  });
})();
