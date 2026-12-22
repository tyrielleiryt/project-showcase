(function() {
  var PAGES = ["talent", "messages", "applications", "hire", "career", "toolkit", "offer", "screening", "interview", "jobs", "apply", "plans", "team", "placements"];
  window.PVShellPages = PAGES;
  var parentShell = null;
  try {
    if (window.top !== window.self && window.top.PVShell) parentShell = window.top.PVShell;
  } catch (e) {
    parentShell = null;
  }
  window.PVEmbedded = !!parentShell;
  if (!parentShell) return;
  var file = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
  if (PAGES.indexOf(file) === -1) {
    window.top.location.href = location.href;
    return;
  }
  document.documentElement.classList.add("is-embedded");
  document.addEventListener("click", function(e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.hasAttribute("download")) return;
    var url;
    try {
      url = new URL(a.getAttribute("href"), location.href);
    } catch (err) {
      return;
    }
    if (url.origin !== location.origin) return;
    var to = (url.pathname.split("/").pop() || "index").replace(/\.html$/, "");
    if (to === file && url.search === location.search) return;
    if (PAGES.indexOf(to) === -1) {
      e.preventDefault();
      parentShell.open(url.pathname + url.search + url.hash, { top: true });
      return;
    }
    e.preventDefault();
    parentShell.open(url.pathname + url.search + url.hash);
  });
})();
