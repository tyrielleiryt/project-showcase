(function() {
  "use strict";
  var box = document.querySelector("[data-account]");
  if (!box) return;
  fetch("/api/worker/profile", { credentials: "same-origin" }).then(function(r) {
    return r.ok ? r.json() : null;
  }).then(function(res) {
    if (!res || !res.private) return;
    var es = window.PVLang && PVLang.lang === "es";
    box.querySelector("[data-private-email]").textContent = res.private.email || "";
    box.querySelector("[data-consent-at]").textContent = res.private.consentAt ? new Date(res.private.consentAt).toLocaleDateString(es ? "es" : void 0, { year: "numeric", month: "short", day: "numeric" }) : "";
    box.hidden = false;
  }).catch(function() {
  });
  box.querySelector("[data-delete]").addEventListener("click", function() {
    if (!confirm("Delete your profile and account? Contractors will no longer see you, and this can't be undone.")) return;
    fetch("/api/worker/account", { method: "DELETE", credentials: "same-origin" }).then(function(r) {
      if (!r.ok) throw new Error("Couldn't delete your account. Please try again.");
      location.href = "index.html";
    }).catch(function(e) {
      alert(e.message);
    });
  });
})();
