(function() {
  "use strict";
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function() {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    nav.addEventListener("click", function(e) {
      if (e.target.tagName === "A") {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        toggle.focus();
      }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".nav-drop"), function(drop) {
    var btn = drop.querySelector(".nav-drop-btn");
    if (!btn) return;
    function set(open) {
      btn.setAttribute("aria-expanded", String(open));
      drop.classList.toggle("is-open", open);
    }
    btn.addEventListener("click", function(e) {
      e.stopPropagation();
      set(btn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("click", function(e) {
      if (!drop.contains(e.target)) set(false);
    });
    drop.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        e.stopPropagation();
        set(false);
        btn.focus();
      }
    });
    drop.addEventListener("focusout", function(e) {
      if (!drop.contains(e.relatedTarget) && window.innerWidth > 1260) set(false);
    });
  });
  var accountLink = document.querySelector("[data-account-link]");
  if (accountLink && window.fetch) {
    fetch("/api/me", { credentials: "same-origin" }).then(function(res) {
      return res.ok ? res.json() : null;
    }).then(function(me) {
      if (!me || !me.user) return;
      var to = { admin: ["admin.html", "Admin"], worker: ["profile.html", "My profile"] }[me.user.role] || ["dashboard.html", "My dashboard"];
      accountLink.href = to[0];
      accountLink.textContent = to[1];
      var signupLink = document.querySelector("[data-signup-link]");
      if (signupLink && signupLink.parentNode) signupLink.parentNode.hidden = true;
      var homeCta = document.querySelector(".home-cta");
      if (homeCta) homeCta.href = to[0];
      var drop = document.querySelector(".nav-drop");
      if (drop && (me.user.role === "worker" || me.user.role === "admin") && !document.querySelector("[data-site-toolkit]")) {
        var tli = document.createElement("li");
        tli.className = "nav-text";
        var ta = document.createElement("a");
        ta.href = "toolkit.html";
        ta.setAttribute("data-site-toolkit", "");
        ta.textContent = window.PVLang ? window.PVLang.t("Toolkit") : "Toolkit";
        tli.appendChild(ta);
        drop.parentNode.insertBefore(tli, drop.nextSibling);
      }
      var dmenu = drop && drop.querySelector(".nav-drop-menu");
      if (dmenu && (me.user.role === "worker" || me.user.role === "admin") && !dmenu.querySelector("[data-site-library]")) {
        var lli = document.createElement("li"), la = document.createElement("a");
        la.href = "toolkit.html#library";
        la.setAttribute("data-site-library", "");
        la.textContent = window.PVLang ? window.PVLang.t("Library") : "Library";
        lli.appendChild(la);
        dmenu.appendChild(lli);
      }
      var li = accountLink.closest("li");
      if (li && !document.querySelector("[data-site-logout]")) {
        var out = document.createElement("li");
        out.className = "nav-text";
        var a = document.createElement("a");
        a.href = "index.html";
        a.setAttribute("data-site-logout", "");
        a.textContent = window.PVLang ? window.PVLang.t("Log out") : "Log out";
        a.addEventListener("click", function(e) {
          e.preventDefault();
          fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: "{}" }).catch(function() {
          }).then(function() {
            location.href = "index.html";
          });
        });
        out.appendChild(a);
        li.parentNode.insertBefore(out, li.nextSibling);
      }
    }).catch(function() {
    });
  }
  var year = document.getElementById("year");
  if (year) year.textContent = (/* @__PURE__ */ new Date()).getFullYear();
  var forms = document.querySelectorAll("form[data-form]");
  forms.forEach(setupForm);
  function setupForm(form) {
    var formKey = form.getAttribute("data-form");
    var config = window.SITE_CONFIG && window.SITE_CONFIG.forms[formKey] || {};
    var endpoint = (config.endpoint || "").trim();
    var isPreview = endpoint === "";
    var previewNotice = document.querySelector("[data-preview-notice]");
    if (previewNotice) previewNotice.hidden = !isPreview;
    setupConditionals(form);
    setupProgress(form);
    setupJobPreview(form);
    setupDirectionCheck(form);
    var prefilled = !isPreview && config.prefillFrom ? prefill(form, config.prefillFrom) : Promise.resolve();
    prefilled.then(function() {
      restoreDraft(form, formKey);
    });
    keepDraft(form, formKey);
    if (!isPreview && config.requireEmployerProfile) gateEmployer(form, config);
    if (!isPreview && config.requireWorker) gateWorker(form);
    form.addEventListener("input", onChange);
    form.addEventListener("change", onChange);
    function onChange(e) {
      var field = fieldFor(e.target);
      if (field && field.getAttribute("data-touched") === "true") validateField(field);
      var summary = form.querySelector("[data-error-summary]");
      if (summary && !summary.hidden) renderErrorSummary(form, currentInvalid(form), true);
    }
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      var invalid = validateForm(form);
      renderErrorSummary(form, invalid);
      if (invalid.length) return;
      var data = collect(form);
      var button = form.querySelector('[type="submit"]');
      var errorBox = form.querySelector("[data-submit-error]");
      if (errorBox) errorBox.hidden = true;
      if (isPreview) {
        showSuccess(form, data, true);
        return;
      }
      button.disabled = true;
      var label = button.textContent;
      button.textContent = "Sending…";
      fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", "X-PV-TZ": (function() {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        } catch (e2) {
          return "";
        }
      })() }, body: JSON.stringify(Object.assign({ _form: formKey }, data)) }).then(function(res) {
        if (res.status === 401 && config.signInToSave) {
          try {
            sessionStorage.setItem("pv_pending_" + formKey, JSON.stringify(data));
          } catch (e2) {
          }
          location.href = "login.html?next=" + (config.signInNext || "dashboard.html") + (config.signInRole ? "&role=" + config.signInRole : "");
          return;
        }
        if (!res.ok) {
          return res.json().catch(function() {
            return {};
          }).then(function(body) {
            var err = new Error(body.message || "Status " + res.status);
            err.serverMessage = body.message;
            throw err;
          });
        }
        clearDraft(formKey);
        if (window.PuenteHubSpot) window.PuenteHubSpot.fromNative(formKey, data);
        if (config.successRedirect) {
          location.href = config.successRedirect;
          return;
        }
        return res.json().catch(function() {
          return {};
        }).then(function(body) {
          showSuccess(form, data, false);
          showJobStatus(body);
        });
      }).catch(function(err) {
        if (errorBox) {
          if (!errorBox.getAttribute("data-default")) errorBox.setAttribute("data-default", errorBox.textContent.trim());
          errorBox.textContent = err && err.serverMessage || errorBox.getAttribute("data-default");
          errorBox.hidden = false;
          errorBox.focus();
        }
      }).finally(function() {
        button.disabled = false;
        button.textContent = label;
      });
    });
  }
  function gateEmployer(form, config) {
    form.hidden = true;
    var here = location.pathname.split("/").pop() || "index.html";
    if (!/\.html$/.test(here)) here += ".html";
    fetch("/api/me", { credentials: "same-origin" }).then(function(res) {
      if (res.status === 401) {
        location.replace("login.html?next=" + here);
        throw new Error("redirect");
      }
      if (!res.ok) throw new Error("Status " + res.status);
      return res.json();
    }).then(function(me) {
      if (me.user.role !== "employer") {
        location.replace(me.user.role === "worker" ? "profile.html" : "admin.html");
        return;
      }
      if (!me.employer) {
        location.replace("register.html");
        return;
      }
      form.querySelectorAll("[data-from-profile]").forEach(function(input) {
        var v = me.employer[input.getAttribute("data-from-profile")];
        if (input.getAttribute("data-from-profile") === "target_markets") {
          try {
            v = JSON.parse(v || "[]").join(", ");
          } catch (e) {
            v = "";
          }
        }
        input.value = v || "";
      });
      var welcome = document.querySelector("[data-welcome-notice]");
      if (welcome && /[?&]welcome=1/.test(location.search)) welcome.hidden = false;
      form.hidden = false;
      form.dispatchEvent(new Event("change"));
    }).catch(function(err) {
      if (err.message !== "redirect") form.hidden = false;
    });
  }
  function gateWorker(form) {
    form.hidden = true;
    fetch("/api/me", { credentials: "same-origin" }).then(function(res) {
      if (res.status === 401) {
        location.replace("signup.html?as=specialist");
        throw new Error("redirect");
      }
      if (!res.ok) throw new Error("Status " + res.status);
      return res.json();
    }).then(function(me) {
      if (me.user.role !== "worker") {
        location.replace(me.user.role === "admin" ? "admin.html" : "dashboard.html");
        return;
      }
      form.hidden = false;
    }).catch(function(err) {
      if (err.message !== "redirect") form.hidden = false;
    });
  }
  function prefill(form, url) {
    return fetch(url, { credentials: "same-origin" }).then(function(res) {
      return res.ok ? res.json() : null;
    }).then(function(data) {
      var values = data && data.form;
      if (!values) return;
      Object.keys(values).forEach(function(name) {
        if (/^(consent|dpa_processing|dpa_automated|dpa_display)$/.test(name)) return;
        var value = values[name];
        if (value === null || value === void 0) return;
        var list = Array.isArray(value) ? value.map(String) : [String(value)];
        form.querySelectorAll('[name="' + name + '"]').forEach(function(el) {
          if (el.type === "checkbox" || el.type === "radio") el.checked = list.indexOf(el.value) !== -1;
          else if (!Array.isArray(value)) el.value = value;
        });
      });
      form.dispatchEvent(new Event("change", { bubbles: true }));
      var submit = form.querySelector('[type="submit"]');
      if (submit && form.getAttribute("data-update-label")) submit.textContent = form.getAttribute("data-update-label");
      var note = document.querySelector("[data-prefill-note]");
      if (note) note.hidden = false;
    }).catch(function() {
    });
  }
  var DRAFT_DAYS = 30;
  var SKIP_DRAFT = /^(consent|dpa_processing|dpa_automated|dpa_display|cf-turnstile-response|_.*)$/;
  function draftKey(formKey) {
    return "pv_draft_" + formKey;
  }
  function draftable(el) {
    return el.name && !SKIP_DRAFT.test(el.name) && !el.disabled && !/^(password|file|hidden|submit|button)$/.test(el.type) && el.getAttribute("data-no-draft") === null;
  }
  function keepDraft(form, formKey) {
    var timer = null;
    function save() {
      var values = {};
      Array.prototype.forEach.call(form.elements, function(el) {
        if (!draftable(el)) return;
        if (el.type === "checkbox" || el.type === "radio") {
          if (!(el.name in values)) values[el.name] = [];
          if (el.checked) values[el.name].push(el.value);
        } else if (el.tagName === "SELECT" && el.multiple) {
          values[el.name] = Array.prototype.filter.call(el.options, function(o) {
            return o.selected;
          }).map(function(o) {
            return o.value;
          });
        } else {
          values[el.name] = el.value;
        }
      });
      try {
        localStorage.setItem(draftKey(formKey), JSON.stringify({ at: Date.now(), v: values }));
      } catch (e) {
      }
    }
    function later() {
      clearTimeout(timer);
      timer = setTimeout(save, 400);
    }
    form.addEventListener("input", function(e) {
      if (e.isTrusted) later();
    });
    form.addEventListener("change", function(e) {
      if (e.isTrusted) later();
    });
    window.addEventListener("pagehide", function() {
      if (timer) {
        clearTimeout(timer);
        save();
      }
    });
  }
  function restoreDraft(form, formKey) {
    var draft = null;
    try {
      draft = JSON.parse(localStorage.getItem(draftKey(formKey)) || "null");
    } catch (e) {
      draft = null;
    }
    if (!draft || !draft.v || Date.now() - (draft.at || 0) > DRAFT_DAYS * 864e5) return;
    var restored = 0;
    for (var pass = 0; pass < 2; pass++) {
      Object.keys(draft.v).forEach(function(name) {
        if (SKIP_DRAFT.test(name)) return;
        var value = draft.v[name];
        var list = Array.isArray(value) ? value.map(String) : [String(value)];
        form.querySelectorAll('[name="' + name + '"]').forEach(function(el) {
          if (!draftable(el)) return;
          if (el.type === "checkbox" || el.type === "radio") {
            if (el.checked !== (list.indexOf(el.value) !== -1)) {
              el.checked = !el.checked;
              restored++;
            }
          } else if (el.tagName === "SELECT" && el.multiple) {
            Array.prototype.forEach.call(el.options, function(o) {
              o.selected = list.indexOf(o.value) !== -1;
            });
          } else if (!Array.isArray(value) && el.value !== value) {
            el.value = value;
            restored++;
          }
        });
      });
      form.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (!restored || form.querySelector("[data-draft-note]")) return;
    var note = document.createElement("p");
    note.className = "draft-note";
    note.setAttribute("data-draft-note", "");
    note.setAttribute("role", "status");
    note.textContent = "We kept the answers you typed last time. Check them, then continue.";
    form.insertBefore(note, form.firstChild);
  }
  function clearDraft(formKey) {
    try {
      localStorage.removeItem(draftKey(formKey));
      localStorage.removeItem(draftKey(formKey) + "_place");
    } catch (e) {
    }
  }
  function setupConditionals(form) {
    var blocks = form.querySelectorAll("[data-show-when]");
    if (!blocks.length) return;
    function update() {
      blocks.forEach(function(block) {
        var rule = block.getAttribute("data-show-when").split("=");
        var name = rule[0];
        var values = rule[1].split("|");
        var selected = Array.prototype.map.call(form.querySelectorAll('[name="' + name + '"]'), function(el) {
          if (el.type === "checkbox" || el.type === "radio") return el.checked ? el.value : null;
          return el.value;
        });
        var show = selected.some(function(v) {
          return v && values.indexOf(v) !== -1;
        });
        block.hidden = !show;
        block.querySelectorAll("input, select, textarea").forEach(function(el) {
          el.disabled = !show;
        });
      });
    }
    form.addEventListener("change", update);
    update();
  }
  function setupProgress(form) {
    var list = document.querySelector("[data-progress]");
    var sections = form.querySelectorAll("fieldset[data-progress-label]");
    if (!list || !sections.length) return;
    var items = [];
    sections.forEach(function(section) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + section.id;
      a.textContent = section.getAttribute("data-progress-label");
      var state = document.createElement("span");
      state.className = "progress-state";
      a.appendChild(state);
      a.addEventListener("click", function(e) {
        e.preventDefault();
        section.scrollIntoView({ block: "start" });
        var first = section.querySelector("input:not([type=hidden]):not(:disabled), select, textarea");
        if (first) first.focus({ preventScroll: true });
      });
      li.appendChild(a);
      list.appendChild(li);
      items.push({ section, li, link: a, state });
    });
    var pending = false;
    function refresh() {
      pending = false;
      items.forEach(function(item) {
        var done = true;
        item.section.querySelectorAll("[data-field]").forEach(function(field) {
          if (field.closest("[hidden]")) return;
          if (messageFor(field)) done = false;
        });
        item.li.classList.toggle("is-done", done);
        item.state.textContent = done ? " (done)" : "";
      });
    }
    function schedule() {
      if (pending) return;
      pending = true;
      window.setTimeout(refresh, 50);
    }
    form.addEventListener("input", schedule);
    form.addEventListener("change", schedule);
    refresh();
    if ("IntersectionObserver" in window) {
      var visible = /* @__PURE__ */ new Map();
      var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          visible.set(entry.target, entry.isIntersecting);
        });
        var current = null;
        items.forEach(function(item) {
          if (!current && visible.get(item.section)) current = item;
        });
        items.forEach(function(item) {
          var on = item === current;
          item.li.classList.toggle("is-current", on);
          if (on) item.link.setAttribute("aria-current", "step");
          else item.link.removeAttribute("aria-current");
        });
      }, { rootMargin: "-90px 0px -55% 0px" });
      items.forEach(function(item) {
        observer.observe(item.section);
      });
    }
  }
  function displayValue(form, name) {
    var els = form.querySelectorAll('[name="' + name + '"]');
    if (!els.length) return "";
    var first = els[0];
    if (first.type === "radio" || first.type === "checkbox") {
      return Array.prototype.filter.call(els, function(el) {
        return el.checked && !el.disabled;
      }).map(function(el) {
        return el.value;
      }).join(", ");
    }
    return first.disabled ? "" : first.value.trim();
  }
  function setupJobPreview(form) {
    var card = document.querySelector("[data-job-preview]");
    if (!card) return;
    var slots = card.querySelectorAll("[data-preview]");
    function render() {
      slots.forEach(function(slot) {
        var name = slot.getAttribute("data-preview");
        var value = displayValue(form, name);
        if (name === "weekly_hours" && value === "Other") value = displayValue(form, "hours_other");
        if (name === "_pay") {
          var period = displayValue(form, "pay_period");
          var amount = displayValue(form, "pay_amount").replace(/^(US)?\$\s*/i, "");
          value = period === "To be discussed" ? amount ? "" : "To be discussed" : amount ? "US$" + amount + " " + period : "";
          if (period === "To be discussed") value = "To be discussed";
        }
        if (name === "weekly_hours") value = value.replace("-", "–");
        var empty = !value;
        if (empty) {
          slot.textContent = slot.getAttribute("data-empty") || "";
        } else {
          slot.textContent = (slot.getAttribute("data-prefix") || "") + value + (slot.getAttribute("data-suffix") || "");
        }
        slot.classList.toggle("is-empty", empty);
        if (slot.hasAttribute("data-hide-empty")) slot.hidden = empty;
      });
    }
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    render();
  }
  function setupDirectionCheck(form) {
    var field = form.querySelector("[data-check-direction]");
    if (!field) return;
    var warning = field.querySelector("[data-direction-warning]");
    var lang = { "Spanish": "Spanish", "English": "English", "Spanish-speaking": "Spanish", "English-speaking": "English" };
    function check() {
      var team = lang[displayValue(form, "business_language") || displayValue(form, "_business_language")];
      var customers = lang[displayValue(form, "customer_language") || displayValue(form, "_customer_language")];
      var direction = displayValue(form, "translation_direction");
      var text = "";
      if (direction && team && customers) {
        if (team === customers) {
          text = "Your team and your customers both use " + team + ". Check whether translation or interpretation is really needed for this role.";
        } else if (direction !== "Both directions") {
          text = "Your team works in " + team + " and your customers in " + customers + ". Many roles like this need both directions: " + customers + " to " + team + " for incoming messages, and " + team + " to " + customers + " for replies.";
        }
      }
      warning.textContent = text;
      warning.hidden = !text;
    }
    form.addEventListener("change", check);
    check();
  }
  function fieldFor(el) {
    return el && el.closest ? el.closest("[data-field]") : null;
  }
  function validateForm(form) {
    var invalid = [];
    form.querySelectorAll("[data-field]").forEach(function(field) {
      if (field.closest("[hidden]")) return;
      field.setAttribute("data-touched", "true");
      if (!validateField(field)) invalid.push(field);
    });
    return invalid;
  }
  function messageFor(field) {
    var message = "";
    var group = field.querySelector(".choice-group");
    if (group) {
      var inputs = group.querySelectorAll("input:not(:disabled)");
      var checked = Array.prototype.filter.call(inputs, function(i) {
        return i.checked;
      });
      var min = parseInt(field.getAttribute("data-min") || (field.hasAttribute("data-required") ? "1" : "0"), 10);
      var max = parseInt(field.getAttribute("data-max") || "0", 10);
      if (checked.length < min) {
        message = field.getAttribute("data-error") || "Please choose at least one option.";
      } else if (max && checked.length > max) {
        message = "Choose up to " + max + ".";
      }
    } else {
      var input = field.querySelector("input, select, textarea");
      if (!input || input.disabled) return "";
      var value = input.value.trim();
      if (input.required && !value) {
        message = field.getAttribute("data-error") || "This field is required.";
      } else if (value && input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        message = "Enter an email address like name@example.com.";
      } else if (value && input.type === "url" && !/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}/i.test(value)) {
        message = "Enter a web address like example.com or https://example.com.";
      } else if (value && input.type === "tel" && value.replace(/\D/g, "").length < 7) {
        message = "Enter a phone number with country code, e.g. +34 600 000 000.";
      } else if (value && input.type === "number") {
        var n = Number(value);
        var lo = input.min !== "" ? Number(input.min) : -Infinity;
        var hi = input.max !== "" ? Number(input.max) : Infinity;
        if (isNaN(n) || n < lo || n > hi) message = "Enter a number between " + input.min + " and " + input.max + ".";
      } else if (value && input.minLength > 0 && value.length < input.minLength) {
        message = "Please write at least " + input.minLength + " characters (currently " + value.length + ").";
      }
    }
    return message;
  }
  function validateField(field) {
    var message = messageFor(field);
    var target = field.querySelector(".choice-group") || field.querySelector("input, select, textarea");
    if (target && !target.disabled) setInvalid(target, message);
    var error = field.querySelector(".field-error");
    if (error) {
      error.textContent = message;
      error.classList.toggle("is-visible", !!message);
    }
    return !message;
  }
  function setInvalid(el, message) {
    if (message) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  }
  function currentInvalid(form) {
    return Array.prototype.filter.call(form.querySelectorAll("[data-field]"), function(field) {
      return !field.closest("[hidden]") && !!messageFor(field);
    });
  }
  function renderErrorSummary(form, invalid, quiet) {
    var summary = form.querySelector("[data-error-summary]");
    if (!summary) return;
    if (!invalid.length) {
      summary.hidden = true;
      return;
    }
    var list = summary.querySelector("ul");
    list.innerHTML = "";
    invalid.forEach(function(field) {
      var target = field.querySelector("input:not(:disabled), select, textarea");
      var labelEl = field.querySelector("label, .group-label");
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + (target ? target.id : "");
      a.textContent = labelEl ? labelEl.firstChild.textContent.trim() : "A field";
      a.addEventListener("click", function(e) {
        e.preventDefault();
        if (target) {
          target.focus();
          target.scrollIntoView({ block: "center" });
        }
      });
      li.appendChild(a);
      list.appendChild(li);
    });
    summary.hidden = false;
    if (!quiet) summary.focus();
  }
  function collect(form) {
    var data = {};
    new FormData(form).forEach(function(value, key) {
      value = typeof value === "string" ? value.trim() : value;
      if (value === "") return;
      if (key in data) {
        if (!Array.isArray(data[key])) data[key] = [data[key]];
        data[key].push(value);
      } else {
        data[key] = value;
      }
    });
    return data;
  }
  function showSuccess(form, data, isPreview) {
    var success = document.querySelector("[data-success]");
    if (!success) return;
    success.classList.toggle("is-preview", isPreview);
    success.setAttribute("aria-labelledby", isPreview ? "preview-title" : "success-title");
    success.querySelectorAll("[data-when-preview]").forEach(function(el) {
      el.hidden = !isPreview;
    });
    success.querySelectorAll("[data-when-sent]").forEach(function(el) {
      el.hidden = isPreview;
    });
    var email = window.SITE_CONFIG && window.SITE_CONFIG.contactEmail;
    success.querySelectorAll("[data-contact-email]").forEach(function(el) {
      el.hidden = !email;
      var link = el.querySelector("a");
      if (link && email) {
        link.href = "mailto:" + email;
        link.textContent = email;
      }
    });
    var dl = success.querySelector("[data-summary]");
    if (dl) {
      dl.innerHTML = "";
      Object.keys(data).forEach(function(key) {
        if (key.charAt(0) === "_" || key === "consent") return;
        var dt = document.createElement("dt");
        dt.textContent = labelForName(form, key);
        var dd = document.createElement("dd");
        dd.textContent = Array.isArray(data[key]) ? data[key].join(", ") : data[key] === "yes" ? "Yes" : data[key];
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
    }
    var previewCopy = success.querySelector("[data-job-preview-copy]");
    var previewCard = document.querySelector("[data-job-preview]");
    if (previewCopy && previewCard) {
      previewCopy.innerHTML = previewCard.innerHTML;
      previewCopy.removeAttribute("aria-live");
    }
    form.hidden = true;
    var intro = document.querySelector("[data-form-intro]");
    if (intro) intro.hidden = true;
    success.hidden = false;
    success.focus();
    success.scrollIntoView({ block: "start" });
  }
  function showJobStatus(body) {
    var title = document.querySelector("[data-success-title]");
    if (!title || !body || !body.job) return;
    var live = body.job.status === "active";
    title.textContent = live ? "Your job is live" : "Your job post is saved as a draft";
    var lead = document.querySelector("[data-success-lead]");
    if (lead) lead.textContent = live ? "Specialists can see it on the job board now and apply with their profile." : "It isn't published yet. Publish it from your dashboard when you're ready.";
    var notice = document.querySelector("[data-success-notice]");
    if (notice) {
      notice.textContent = body.notice || "";
      notice.hidden = !body.notice;
    }
  }
  function labelForName(form, name) {
    var input = form.querySelector('[name="' + name + '"]');
    var field = fieldFor(input);
    var label = field && field.querySelector("label, .group-label");
    if (field && field.getAttribute("data-summary-label")) return field.getAttribute("data-summary-label");
    return label ? label.firstChild.textContent.trim() : name;
  }
  document.querySelectorAll("[data-edit-answers]").forEach(function(btn) {
    btn.addEventListener("click", function() {
      var form = document.querySelector("form[data-form]");
      var success = document.querySelector("[data-success]");
      var intro = document.querySelector("[data-form-intro]");
      success.hidden = true;
      if (intro) intro.hidden = false;
      form.hidden = false;
      var first = form.querySelector("input, select, textarea");
      if (first) first.focus();
    });
  });
})();
