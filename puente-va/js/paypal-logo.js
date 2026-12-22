(function() {
  "use strict";
  var WORD = /PayPal/g, SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, SELECT: 1, TITLE: 1, CODE: 1, NOSCRIPT: 1, SVG: 1, IMG: 1 };
  function skip(node) {
    var e = node.parentElement;
    if (!e || SKIP[e.tagName]) return true;
    return !!e.closest("[contenteditable], [data-no-logo], .pp-logo-fix, svg");
  }
  function logo() {
    var i = document.createElement("img");
    i.src = window.PVBASE + "img/paypal-logo.png";
    i.alt = "PayPal";
    i.className = "pp-logo";
    i.setAttribute("data-no-translate", "");
    i.decoding = "async";
    return i;
  }
  function fix(node) {
    if (!node.data || node.data.indexOf("PayPal") === -1 || skip(node)) return;
    var parts = node.data.split(WORD), frag = document.createDocumentFragment();
    parts.forEach(function(p, i) {
      if (i) frag.appendChild(logo());
      if (p) frag.appendChild(document.createTextNode(p));
    });
    node.parentNode.replaceChild(frag, node);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      fix(root);
      return;
    }
    if (root.nodeType !== 1 || SKIP[root.tagName]) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while (n = w.nextNode()) if (n.data.indexOf("PayPal") !== -1) list.push(n);
    list.forEach(fix);
  }
  function start() {
    walk(document.body);
    var pending = false;
    new MutationObserver(function(recs) {
      recs.forEach(function(r) {
        if (r.type === "characterData") fix(r.target);
        else Array.prototype.forEach.call(r.addedNodes, function(n) {
          walk(n);
        });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
