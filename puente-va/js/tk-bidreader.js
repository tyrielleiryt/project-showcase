(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var ACCEPT = ".pdf,.docx,.xlsx,.xls,.txt,.csv,.jpg,.jpeg,.png,.webp,application/pdf,image/*";
  var LABELS = { "project.name": "Project name", "project.client": "Client", "project.address": "Address", to: "Bid goes to (owner / GC)", contact: "Contact", due: "Bid due date", dueTime: "Due time", prebid: "Pre-bid meeting", rfiDue: "Questions (RFIs) due", method: "Contract type", bond: "Bond", scope: "Scope summary" };
  function kb(n) {
    return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
  }
  function icon(type) {
    return /pdf/.test(type) ? "📕" : /image/.test(type) ? "🖼" : /sheet|excel|csv/.test(type) ? "📊" : "📄";
  }
  function url(id, fid) {
    return "/api/toolkit/estimate/" + encodeURIComponent(id) + "/files" + (fid ? "/" + fid : "");
  }
  function suggestions(d, r) {
    var b = d.bid || {}, p = d.project || {}, out = [];
    ["name", "client", "address"].forEach(function(k) {
      var v = r.project && r.project[k];
      if (v && v !== p[k]) out.push({ key: "project." + k, val: v, cur: p[k] || "", set: function() {
        p[k] = v;
      } });
    });
    ["to", "contact", "due", "dueTime", "prebid", "rfiDue", "method", "bond", "scope"].forEach(function(k) {
      var v = r.bid && r.bid[k];
      if (v && v !== b[k]) out.push({ key: k, val: v, cur: b[k] || "", set: function() {
        b[k] = v;
      } });
    });
    (r.docTypes || []).forEach(function(name) {
      var it = (b.docs || []).filter(function(x) {
        return x.item === name;
      })[0];
      if (it && !it.done) out.push({ key: "doc", label: T("Documents received") + ": " + T(name), val: "✓ " + (r.docNote || T("received")), cur: "", set: function() {
        it.done = true;
        if (r.docNote && !it.note) it.note = r.docNote;
      } });
    });
    if (r.risks && r.risks.length) {
      var add = r.risks.filter(function(x) {
        return (b.risks || "").indexOf(x) === -1;
      });
      if (add.length) out.push({ key: "risks", label: T("Main risks"), val: add.join("; "), cur: b.risks || "", set: function() {
        b.risks = (b.risks ? b.risks + "; " : "") + add.join("; ");
      } });
    }
    return out;
  }
  var OPEN = {};
  TK.bidReader = function(body, d, on, id) {
    if (!id) return;
    var box = h("section", { className: "tk-card br-card" });
    body.appendChild(box);
    var state = { files: [], reads: null, on: true, busy: false, open: OPEN };
    function redrawPage() {
      TK.go(location.hash);
    }
    function load() {
      TK.api(url(id)).then(function(r) {
        state.files = r.files;
        state.reads = r.reads;
        state.on = r.on;
        state.maxMb = r.maxMb;
        draw();
      }, function(e) {
        TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
      });
    }
    function upload(file) {
      if (!file) return;
      if (file.size > (state.maxMb || 20) * 1048576) {
        TK.toast(T("Files can be up to 20 MB."), "error");
        return;
      }
      state.busy = file.name;
      draw();
      fetch(url(id), { method: "POST", credentials: "same-origin", headers: { "content-type": file.type || "application/octet-stream", "x-file-name": encodeURIComponent(file.name) }, body: file }).then(function(res) {
        return res.json().then(function(j) {
          if (!res.ok) throw new Error(j.error && j.error.message || j.message || T("Upload failed."));
          return j;
        });
      }).then(function(j) {
        state.busy = false;
        state.files.unshift(j.file);
        if (state.reads && j.readsLeft !== void 0) state.reads.left = j.readsLeft;
        state.open[j.file.id] = true;
        if (j.warning) TK.toast(j.warning, "error");
        else if (j.file.status === "read") TK.toast(T("Read. Check the suggestions and apply the ones you want."), "ok");
        draw();
      }, function(e) {
        state.busy = false;
        draw();
        TK.toast(e.message, "error");
      });
    }
    function reread(f, btn) {
      btn.disabled = true;
      TK.api(url(id, f.id) + "/read", { method: "POST", body: {} }).then(function(j) {
        Object.assign(f, j.file);
        if (state.reads && j.readsLeft !== void 0) state.reads.left = j.readsLeft;
        state.open[f.id] = true;
        if (j.warning) TK.toast(j.warning, "error");
        draw();
      }, function(e) {
        btn.disabled = false;
        TK.toast(e.message, "error");
      });
    }
    function del(f) {
      if (!window.confirm(T("Delete this file?") + " " + f.name)) return;
      TK.api(url(id, f.id), { method: "DELETE" }).then(function() {
        state.files.splice(state.files.indexOf(f), 1);
        draw();
      }, function(e) {
        TK.toast(e.message, "error");
      });
    }
    function fileRow(f) {
      var r = f.result, sug = r ? suggestions(d, r) : [];
      var head = h("div", { className: "br-file" }, [h("span", { className: "br-ic", "aria-hidden": "true", text: icon(f.type) }), h("div", { className: "br-meta" }, [h("a", { href: url(id, f.id), target: "_blank", rel: "noopener", "data-no-translate": "", text: f.name }), h("div", { className: "small muted" }, [kb(f.size) + " · " + new Date(f.at).toLocaleDateString() + " · ", f.status === "read" ? h("span", { className: "br-ok", text: r.docTypes && r.docTypes.length ? r.docTypes.map(T).join(", ") : T("Read") }) : f.status === "no_text" ? h("span", { className: "br-warn", text: T("No text found (scanned?). Try a clearer PDF or a photo of the page.") }) : f.status === "failed" ? h("span", { className: "br-warn", text: T("The AI couldn't read it. Try again.") }) : h("span", { className: "br-warn", text: T("Saved, not read yet") })])]), r && sug.length ? h("button", { type: "button", className: "btn btn-secondary btn-sm", text: (state.open[f.id] ? "▾ " : "▸ ") + sug.length + " " + T(sug.length === 1 ? "suggestion" : "suggestions"), onclick: function() {
        state.open[f.id] = !state.open[f.id];
        draw();
      } }) : null, f.status !== "read" ? (function() {
        var b = TK.btn("↻ " + T("Read again"), function() {
          reread(f, b);
        });
        return b;
      })() : null, h("button", { type: "button", className: "tk-x", "aria-label": T("Delete"), text: "×", onclick: function() {
        del(f);
      } })]);
      var kids = [head];
      if (r && state.open[f.id]) {
        if (r.summary) kids.push(h("p", { className: "br-sum", "data-no-translate": "", text: r.summary }));
        if (sug.length) {
          var applyAll = TK.btn("✓ " + T("Apply all"), function() {
            sug.forEach(function(s) {
              s.set();
            });
            on();
            TK.toast(T("Applied to the estimate."), "ok");
            redrawPage();
          }, "btn btn-primary btn-sm");
          kids.push(h("div", { className: "br-sugs" }, sug.map(function(s) {
            return h("div", { className: "br-sug" }, [h("span", { className: "br-k", text: s.label || T(LABELS[s.key] || s.key) }), h("span", { className: "br-v", "data-no-translate": "", text: s.val }), s.cur ? h("span", { className: "br-cur small muted" }, [T("now:") + " ", h("span", { "data-no-translate": "", text: s.cur })]) : h("span"), TK.btn(T("Apply"), function() {
              s.set();
              on();
              redrawPage();
            })]);
          }).concat([h("div", { className: "tk-add-row" }, [applyAll])])));
        } else kids.push(h("p", { className: "small muted", text: T("Everything it found is already in the estimate.") }));
      }
      return h("div", { className: "br-item" }, kids);
    }
    function draw() {
      TK.clear(box);
      var input = h("input", { type: "file", accept: ACCEPT, hidden: true });
      input.addEventListener("change", function() {
        upload(input.files[0]);
        input.value = "";
      });
      var drop = h("div", { className: "br-drop" + (state.busy ? " is-busy" : ""), role: "button", tabindex: "0" }, state.busy ? [h("span", { className: "br-spin", "aria-hidden": "true" }), h("strong", { text: T("Reading") + " " }), h("span", { "data-no-translate": "", text: state.busy }), h("span", { className: "small muted", text: " · " + T("this can take up to a minute") })] : [h("strong", { text: "⇪ " + T("Drop a bid document here or choose a file") }), h("span", { className: "small muted", text: T("PDF, Word, Excel, text or a photo · up to 20 MB") })]);
      drop.addEventListener("click", function() {
        if (!state.busy) input.click();
      });
      drop.addEventListener("keydown", function(e) {
        if ((e.key === "Enter" || e.key === " ") && !state.busy) {
          e.preventDefault();
          input.click();
        }
      });
      drop.addEventListener("dragover", function(e) {
        e.preventDefault();
        drop.classList.add("is-over");
      });
      drop.addEventListener("dragleave", function() {
        drop.classList.remove("is-over");
      });
      drop.addEventListener("drop", function(e) {
        e.preventDefault();
        drop.classList.remove("is-over");
        if (!state.busy && e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]);
      });
      box.appendChild(h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: "✨ " + T("Read bid documents with AI") }), h("div", { className: "tk-card-actions" }, [state.reads ? h("span", { className: "small muted", text: state.reads.left + " / " + state.reads.limit + " " + T("AI reads left today") }) : null])]));
      if (!state.on) {
        box.appendChild(h("p", { className: "small muted", text: T("Uploading files isn't available yet.") }));
        return;
      }
      box.appendChild(TK.about("Upload the bid invitation, instructions to bidders, specs, an addendum or the drawings' cover sheet. The AI reads it and suggests the bid details (due date and time, owner/GC, pre-bid meeting, bond, contract type, scope), ticks the documents received and lists the risks. Nothing changes until you press Apply, so check each one: the AI can miss or misread things. Files stay with the estimate; drawings' quantities still go in Takeoff."));
      if (!d.locked) box.appendChild(h("div", {}, [drop, input]));
      if (state.files.length) box.appendChild(h("div", { className: "br-list" }, state.files.map(fileRow)));
    }
    draw();
    load();
  };
})();
