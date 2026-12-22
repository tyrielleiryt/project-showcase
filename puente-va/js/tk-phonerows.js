(function() {
  var TK = window.TK, h = TK.h, T = TK.T || function(x) {
    return x;
  };
  var mq = window.matchMedia ? window.matchMedia("(max-width: 700px)") : { matches: false };
  function val(x) {
    return typeof x === "function" ? x() : x;
  }
  function sheet(row, o) {
    var dlg = h("dialog", { className: "tkx-dlg boq-dlg" }), dirty = false;
    function close() {
      try {
        dlg.close();
      } catch (e) {
      }
      dlg.remove();
      if (dirty && o.rerender) o.rerender();
    }
    var sibs = Array.prototype.filter.call(row.parentNode.querySelectorAll("tr.boq-row"), function(r) {
      return !r.hidden;
    }), at = sibs.indexOf(row);
    function go(n) {
      var t = sibs[at + n];
      if (t && t._open) {
        close();
        t._open();
      }
    }
    function mirror(f) {
      var orig = f.el, ctl;
      if (orig.type === "checkbox") {
        ctl = h("input", { type: "checkbox", checked: orig.checked ? "checked" : null, "aria-label": f.label });
        ctl.addEventListener("change", function() {
          dirty = true;
          orig.checked = ctl.checked;
          orig.dispatchEvent(new Event("change", { bubbles: true }));
          setTimeout(paint, 30);
        });
        return ctl;
      }
      if (orig.tagName === "SELECT") {
        ctl = h("select", { className: "tkx-dlg-in", "aria-label": f.label }, Array.prototype.map.call(orig.options, function(x) {
          return h("option", { value: x.value, text: x.textContent });
        }));
        ctl.value = orig.value;
        ctl.addEventListener("change", function() {
          dirty = true;
          orig.value = ctl.value;
          orig.dispatchEvent(new Event("change", { bubbles: true }));
        });
      } else {
        ctl = h("input", { type: orig.type === "number" ? "number" : "text", value: orig.value, inputmode: orig.getAttribute("inputmode") || null, placeholder: orig.placeholder || "", "aria-label": f.label, className: "tkx-dlg-in" });
        ctl.addEventListener("input", function() {
          dirty = true;
          orig.value = ctl.value;
          orig.dispatchEvent(new Event("input", { bubbles: true }));
          setTimeout(paint, 30);
        });
      }
      if (orig.disabled) ctl.disabled = true;
      return ctl;
    }
    dlg.appendChild(h("span", { className: "boq-dlg-grab", "aria-hidden": "true" }));
    dlg.appendChild(h("div", { className: "tkx-dlg-h" }, [h("b", { "data-no-translate": "", text: o.title || T("Line") }), h("button", { type: "button", className: "boq-dlg-nav", "aria-label": T("Previous line"), text: "‹", disabled: at <= 0 ? "disabled" : null, onclick: function() {
      go(-1);
    } }), h("button", { type: "button", className: "boq-dlg-nav", "aria-label": T("Next line"), text: "›", disabled: at < 0 || at >= sibs.length - 1 ? "disabled" : null, onclick: function() {
      go(1);
    } }), h("button", { type: "button", className: "tkx-dlg-x", "aria-label": T("Close"), text: "✕", onclick: close })]));
    var totB = h("b", { text: val(o.total) }), totS = h("small", { text: val(o.totalSub) || "" }), roBoxes = [];
    function paint() {
      totB.textContent = val(o.total);
      totS.textContent = val(o.totalSub) || "";
      roBoxes.forEach(function(x) {
        x.box.textContent = val(x.f.ro) || "—";
      });
    }
    if (o.total !== void 0) dlg.appendChild(h("div", { className: "boq-dlg-total" }, [h("span", { text: o.totalLabel || T("Total") }), h("div", {}, [totB, totS])]));
    var g = h("div", { className: "boq-dlg-grid" });
    (o.fields || []).forEach(function(f) {
      if (!f || !f.el && f.ro === void 0) return;
      var isCk = f.el && f.el.type === "checkbox";
      var cls = "tkx-dlg-f" + (f.wide ? " is-wide" : "") + (isCk ? " is-check" : "");
      var roB = f.el ? null : h("b", { text: val(f.ro) || "—" });
      var box = f.el ? mirror(f) : h("div", { className: "tkx-dlg-ro boq-ro", title: T("Worked out for you") }, [roB]);
      if (roB) roBoxes.push({ f, box: roB });
      var node = h("label", { className: cls }, isCk ? [box, h("span", { text: f.label })] : [h("span", { text: f.label }), box]);
      if (f.span) node.style.gridColumn = "span " + f.span;
      g.appendChild(node);
    });
    dlg.appendChild(g);
    if (o.help) dlg.appendChild(h("p", { className: "tkx-dlg-note", text: o.help }));
    dlg.appendChild(h("div", { className: "tkx-dlg-acts" }, [o.remove ? h("button", { type: "button", className: "btn tkx-dlg-del", text: o.removeLabel || T("Remove"), onclick: function() {
      dirty = false;
      close();
      o.remove.click();
    } }) : null, h("button", { type: "button", className: "btn btn-primary tkx-dlg-done", text: T("Done"), onclick: close })]));
    dlg.addEventListener("click", function(e) {
      if (e.target === dlg) close();
    });
    dlg.addEventListener("cancel", function(e) {
      e.preventDefault();
      close();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  TK.phoneRow = function(row, o) {
    var chips = h("div", { className: "boq-chips" }, (o.chips || []).filter(function(x) {
      return x && x[1] !== "" && x[1] !== null && x[1] !== void 0;
    }).map(function(x) {
      return h("span", { className: "boq-chip" }, [h("small", { text: x[0] }), h("b", { "data-no-translate": "", text: String(x[1]) })]);
    }));
    if (o.note) chips.appendChild(h("span", { className: "boq-note", text: o.note }));
    row.classList.add("boq-row");
    row.appendChild(h("td", { className: "boq-sum", colspan: "12", role: "button", tabindex: "0" }, [h("div", { className: "boq-sl" }, [h("div", { className: "boq-top" }, [h("b", { className: "boq-sn", "data-no-translate": "", text: o.title || T("Untitled") }), o.total !== void 0 ? h("span", { className: "boq-st", text: val(o.total) }) : null, o.readonly ? null : h("span", { className: "boq-sc", "aria-hidden": "true", text: "›" })]), chips])]));
    if (o.readonly) {
      row.querySelector(".boq-sum").style.cursor = "default";
      return row;
    }
    row._open = function() {
      sheet(row, o);
    };
    row.addEventListener("click", function(e) {
      if (mq.matches && e.target.closest(".boq-sum")) row._open();
    });
    row.addEventListener("keydown", function(e) {
      if ((e.key === "Enter" || e.key === " ") && mq.matches && e.target.classList.contains("boq-sum")) {
        e.preventDefault();
        row._open();
      }
    });
    return row;
  };
})();
