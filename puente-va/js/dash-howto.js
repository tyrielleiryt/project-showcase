(function() {
  "use strict";
  var anchor = document.querySelector("[data-dash-search]");
  if (!anchor || !anchor.parentNode) return;
  var T = function(s) {
    return window.PVLang && PVLang.t ? PVLang.t(s) : s;
  };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function(c) {
      if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function flash(t) {
    if (!t) return;
    t.scrollIntoView({ behavior: "smooth", block: "start" });
    t.classList.remove("tk-flash");
    void t.offsetWidth;
    t.classList.add("tk-flash");
    setTimeout(function() {
      t.classList.remove("tk-flash");
    }, 2200);
  }
  var STEPS = [["Set up your company", "Add your company name and logo. You need a logo and a confirmed email before a job can go live.", function() {
    var d = document.querySelector(".profile-details");
    if (d) d.open = true;
    flash(d && d.closest(".app-card"));
  }], ["Post a job", "Describe the work: pick the category, skills, hours and pay.", "hire.html"], ["Read applications", "Specialists who apply show up here. Open each one and reply for free.", function() {
    var r = document.querySelector("[data-dash-recent]");
    flash(r && !r.hidden ? r : document.getElementById("jobs"));
  }], ["Interview", "Book a time that suits you and the Philippines, and score each candidate fairly.", "toolkit.html#hr/interviews"], ["Offer and onboard", "Send the offer, mark them hired and follow the first-30-days checklist.", "toolkit.html#hr/onboarding"]];
  var box = el("details", { className: "tk-hr-howto dash-howto" }, [el("summary", {}, [el("strong", { text: T("New to hiring? How this works") })]), el("ol", { className: "tk-hr-howsteps" }, STEPS.map(function(s) {
    var inner = [el("strong", { text: T(s[0]) }), el("span", { className: "small muted", text: T(s[1]) }), el("span", { className: "tk-hr-stepgo", text: T(typeof s[2] === "string" ? "Open →" : "Show me →") })];
    var node;
    if (typeof s[2] === "string") node = el("a", { className: "tk-hr-stepbtn", href: s[2] }, inner);
    else {
      node = el("button", { type: "button", className: "tk-hr-stepbtn" }, inner);
      node.addEventListener("click", s[2]);
    }
    return el("li", {}, [node]);
  })), el("p", { className: "small muted", text: T("Press a step to go there. Reading applications and replying to applicants is always free.") })]);
  anchor.parentNode.insertBefore(box, anchor);
  function openBalance() {
    var d = document.getElementById("balance-card");
    if (d) {
      d.open = true;
      d.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  document.addEventListener("click", function(e) {
    var l = e.target.closest && e.target.closest('a[href="#balance"]');
    if (l) setTimeout(openBalance, 0);
  });
})();
