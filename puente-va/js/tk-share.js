(function() {
  "use strict";
  var TK = window.TK;
  if (!TK) return;
  var h = TK.h, T = TK.T;
  var STATUS = { sent: ["Sent", ""], viewed: ["Opened", "is-viewed"], approved: ["Approved", "is-ok"], changes: ["Changes requested", "is-warn"] };
  function absolute(url) {
    try {
      return new URL(url, location.href.replace(/toolkit(\.html)?.*$/, "")).href;
    } catch (e) {
      return url;
    }
  }
  TK.shareForApproval = function(o) {
    if (document.querySelector(".tk-share-dlg")) return;
    var dlg = h("dialog", { className: "x61-dlg tk-share-dlg" }), body = h("div"), listEl = h("div", { className: "tk-share-list" });
    function close() {
      try {
        dlg.close();
      } catch (e) {
      }
      dlg.remove();
    }
    dlg.appendChild(h("div", { className: "x61-dh" }, [h("b", { text: T("Send for client approval") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x61-x", text: "✕", "aria-label": T("Close"), onclick: close })]));
    dlg.appendChild(h("p", { className: "small muted", text: T("Your client opens a private link, reads this exactly as it is now, and approves it or asks for changes. No account needed.") }));
    dlg.appendChild(body);
    dlg.appendChild(listEl);
    var sel = h("select", { className: "tk-share-sel", "aria-label": T("Also show it on this client's dashboard") }, [h("option", { value: "", text: T("Just give me the link") })]);
    var email = h("input", { type: "email", className: "tk-share-email", placeholder: T("Client email (optional)"), "aria-label": T("Client email (optional)"), autocomplete: "off" });
    var msg = h("p", { className: "field-error", role: "alert" });
    var make = h("button", { type: "button", className: "btn btn-primary", text: T("Create link") });
    body.appendChild(h("label", { className: "tk-share-f" }, [h("span", { text: T("Also show it on this client's dashboard") }), sel]));
    body.appendChild(h("label", { className: "tk-share-f" }, [h("span", { text: T("Client email (optional)") }), email]));
    body.appendChild(msg);
    body.appendChild(h("div", { className: "x61-acts" }, [make]));
    TK.api("/api/share/hirers").then(function(r) {
      (r.clients || []).forEach(function(c) {
        sel.appendChild(h("option", { value: c.id, "data-no-translate": "", text: c.name }));
      });
    }, function() {
    });
    function share(url, to) {
      var text = T("Please review and approve") + ": " + (o.title || "") + "\n" + url;
      return h("div", { className: "tk-share-out" }, [h("input", { type: "text", readonly: "", value: url, className: "tk-share-url", "aria-label": T("Review link") }), h("div", { className: "tk-share-btns" }, [h("button", { type: "button", className: "btn btn-secondary btn-sm", text: T("Copy link"), onclick: function() {
        TK.copyText(url);
      } }), h("a", { className: "btn btn-secondary btn-sm", href: "mailto:" + encodeURIComponent(to || "") + "?subject=" + encodeURIComponent(o.title || T("For your approval")) + "&body=" + encodeURIComponent(text), text: T("Email") }), h("a", { className: "btn btn-secondary btn-sm", href: "https://wa.me/?text=" + encodeURIComponent(text), target: "_blank", rel: "noopener", text: "WhatsApp" }), navigator.share ? h("button", { type: "button", className: "btn btn-secondary btn-sm", text: T("Share…"), onclick: function() {
        navigator.share({ title: o.title || "", text, url }).catch(function() {
        });
      } }) : null])]);
    }
    function refresh() {
      TK.api("/api/share/for/" + o.kind + "/" + encodeURIComponent(o.refId)).then(function(r) {
        TK.clear(listEl);
        if (!r.shares || !r.shares.length) return;
        listEl.appendChild(h("p", { className: "tk-share-h", text: T("Links you sent") }));
        r.shares.forEach(function(s) {
          var st = STATUS[s.status] || STATUS.sent, url = absolute(s.url);
          listEl.appendChild(h("div", { className: "tk-share-row" }, [h("div", {}, [h("span", { className: "tk-tag " + st[1], text: T(st[0]) }), " ", h("span", { className: "small muted", "data-no-translate": "", text: [s.client, s.decided_name ? s.decided_name : "", (s.decided_at || s.created_at || "").slice(0, 10)].filter(Boolean).join(" · ") }), s.decided_comment ? h("p", { className: "small tk-share-note", "data-no-translate": "", text: "“" + s.decided_comment + "”" }) : null]), h("div", { className: "tk-share-btns" }, [h("button", { type: "button", className: "btn btn-secondary btn-sm", text: T("Copy link"), onclick: function() {
            TK.copyText(url);
          } }), h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Turn off"), onclick: function() {
            if (!window.confirm(T("Turn this link off? Your client will no longer be able to open it."))) return;
            TK.api("/api/share/" + encodeURIComponent(s.id), { method: "DELETE" }).then(refresh, function(e) {
              TK.toast(e.message, "error");
            });
          } })])]));
        });
      }, function() {
      });
    }
    make.addEventListener("click", function() {
      msg.textContent = "";
      var html;
      try {
        html = o.getHtml();
      } catch (e) {
        html = "";
      }
      make.disabled = true;
      TK.api("/api/share", { method: "POST", body: { kind: o.kind, refId: o.refId, title: o.title, summary: o.summary || {}, html, employerId: sel.value || null, clientEmail: email.value.trim() } }).then(function(r) {
        make.disabled = false;
        TK.clear(body);
        body.appendChild(h("p", { className: "tk-share-ok", text: "✓ " + T("Link ready. Send it to your client.") }));
        body.appendChild(share(absolute(r.url), email.value.trim()));
        refresh();
      }, function(err) {
        make.disabled = false;
        msg.textContent = err.message || T("Something went wrong. Please try again.");
      });
    });
    dlg.addEventListener("click", function(e) {
      if (e.target === dlg) close();
    });
    dlg.addEventListener("cancel", function(e) {
      e.preventDefault();
      close();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
    refresh();
  };
})();
