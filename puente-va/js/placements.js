(function() {
  "use strict";
  var box = document.querySelector("[data-pl]"), loading = document.querySelector("[data-pl-loading]");
  var STATUS = { requested: "We're finding candidates", shortlisted: "Shortlist sent", due: "Fee due", paid: "Placed. Paid", replaced: "Replaced", waived: "No fee", canceled: "Canceled" };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function usd(c) {
    return "US$" + (c / 100).toFixed(c % 100 ? 2 : 0);
  }
  function day(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString(window.PVLang && window.PVLang.lang === "es" ? "es" : void 0, { month: "short", day: "numeric", year: "numeric" });
  }
  function api(path, body) {
    var init = { method: body === void 0 ? "GET" : "POST", credentials: "same-origin", headers: {} };
    if (body !== void 0) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    return fetch(path, init).then(function(r) {
      return r.json().catch(function() {
        return {};
      }).then(function(j) {
        if (r.status === 401 || r.status === 403) {
          location.href = "login.html?next=placements.html";
          throw new Error("login");
        }
        if (!r.ok) {
          var e = new Error(j.message || "Something went wrong.");
          e.data = j;
          throw e;
        }
        return j;
      });
    });
  }
  var data = null, msg = null;
  function say(text, bad) {
    msg = { text, bad: !!bad };
    draw();
  }
  function draw() {
    box.textContent = "";
    if (msg) box.appendChild(el("p", msg.bad ? "field-error" : "notice", msg.text));
    var f = data.fee;
    var price = el("div", "card");
    price.appendChild(el("h2", null, "The fee"));
    price.appendChild(el("p", null, (f.isLaunch ? "Launch price " + usd(f.launchCents) + " (" + f.launchLeft + " launch hires left), then " + usd(f.standardCents) : usd(f.standardCents)) + " once per hire. You pay only when you hire someone we introduced. If they leave in the first 30 days, we find you a replacement at no extra fee."));
    price.appendChild(el("p", "small muted", "You still hire and pay the specialist directly. The fee is charged to you, never to the specialist. Posting a job and hiring from your own applicants stays free of any placement fee."));
    box.appendChild(price);
    var form = el("form", "card");
    form.appendChild(el("h2", null, "Ask for a shortlist"));
    var role = el("input");
    role.type = "text";
    role.maxLength = 80;
    role.placeholder = "Who do you need? e.g. Bilingual project coordinator";
    var note = el("textarea");
    note.rows = 3;
    note.maxLength = 1500;
    note.placeholder = "Tasks, hours a week, who they will talk to (optional)";
    var go = el("button", "btn btn-primary", "Get my shortlist");
    go.type = "submit";
    [role, note].forEach(function(x) {
      var l = el("label");
      l.appendChild(x);
      form.appendChild(l);
    });
    form.appendChild(go);
    form.addEventListener("submit", function(ev) {
      ev.preventDefault();
      go.disabled = true;
      api("/api/employer/placements", { role: role.value, note: note.value }).then(function(r) {
        data = r;
        say("Thanks. We'll email you three candidates within 3 business days.");
      }, function(e) {
        go.disabled = false;
        if (e.message !== "login") say(e.message, true);
      });
    });
    box.appendChild(form);
    box.appendChild(el("h2", null, "Your shortlists"));
    if (!data.placements.length) box.appendChild(el("p", "muted", "Nothing yet."));
    data.placements.forEach(function(p) {
      var c = el("div", "card");
      c.appendChild(el("h3", null, (p.role || "Shortlist") + " · " + (STATUS[p.status] || p.status)));
      c.appendChild(el("p", "small muted", "Asked on " + day(p.createdAt)));
      if (p.specialist) c.appendChild(el("p", null, "Hired: " + p.specialist));
      if (p.status === "due") {
        c.appendChild(el("p", null, "Fee: " + usd(p.feeCents) + (p.launchPrice ? " (launch price)" : "") + ". Your balance: " + usd(data.balanceCents) + "."));
        var pay = el("button", "btn btn-primary", "Pay " + usd(p.feeCents));
        pay.type = "button";
        pay.addEventListener("click", function() {
          pay.disabled = true;
          api("/api/employer/placements/" + p.id + "/pay", {}).then(function(r) {
            data = r;
            say("Paid. Thank you! Your replacement guarantee runs to " + day(p.replaceUntil) + ".");
          }, function(e) {
            pay.disabled = false;
            say(e.message + (e.data && e.data.error === "funds_required" ? " Top up on your dashboard, then come back here." : ""), true);
          });
        });
        c.appendChild(pay);
      }
      if (p.status === "paid" && p.replaceUntil) c.appendChild(el("p", "small muted", "Replacement guarantee until " + day(p.replaceUntil) + ". Write to us if it doesn't work out."));
      if (p.status === "requested" || p.status === "shortlisted") {
        var who = el("input");
        who.type = "text";
        who.maxLength = 120;
        who.placeholder = "Name of the person you hired";
        var hb = el("button", "btn btn-secondary", "I hired this person");
        hb.type = "button";
        hb.addEventListener("click", function() {
          if (who.value.trim().length < 2) {
            say("Please type the name of the person you hired.", true);
            return;
          }
          hb.disabled = true;
          api("/api/employer/placements/" + p.id + "/hired", { specialist: who.value }).then(function(r) {
            data = r;
            say("Congratulations! The fee is now due below.");
          }, function(e) {
            hb.disabled = false;
            say(e.message, true);
          });
        });
        var wrap = el("div", "field");
        wrap.appendChild(who);
        wrap.appendChild(hb);
        c.appendChild(wrap);
      }
      box.appendChild(c);
    });
  }
  api("/api/employer/placements").then(function(r) {
    data = r;
    loading.hidden = true;
    draw();
  }, function(e) {
    loading.hidden = true;
    if (e.message !== "login") box.appendChild(el("p", "field-error", e.message));
  });
})();
