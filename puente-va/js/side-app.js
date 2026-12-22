(function() {
  "use strict";
  var side = document.querySelector("aside.tk-side");
  if (!side) return;
  try {
    if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  } catch (e) {
  }
  var client = /client/i.test(side.getAttribute("aria-label") || "");
  var a = document.createElement("a");
  a.className = "side-app";
  a.href = "https://puenteva.com/app";
  a.innerHTML = '<img class="side-app-ico" src="img/app/icon.svg" alt="" width="40" height="40"><span class="side-app-txt"><strong>Get the app</strong><small>' + (client ? "Free · install in seconds" : "Free · job alerts on your phone") + '</small></span><span class="side-app-go" aria-hidden="true">↓</span>';
  function put() {
    if (!side.contains(a)) {
      var foot = side.querySelector(".pv-drawer-foot");
      if (foot) side.insertBefore(a, foot);
      else side.appendChild(a);
      return;
    }
    var f = side.querySelector(".pv-drawer-foot");
    if (f && a.nextElementSibling !== f) side.insertBefore(a, f);
  }
  put();
  document.addEventListener("DOMContentLoaded", put);
  setTimeout(put, 400);
  setTimeout(put, 1500);
})();
