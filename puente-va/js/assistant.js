(function() {
  "use strict";
  var page = document.body && document.body.getAttribute("data-page");
  if (page === "admin" || !window.fetch) return;
  var lang = window.PVLang && window.PVLang.lang || "en";
  var T = { en: { open: "Chat with Trazo, the Puente VA assistant", title: "Trazo", sub: "Your Puente VA assistant", close: "Close", reset: "New chat", placeholder: "Ask a question…", send: "Send", hello: "Hi, I'm Trazo! I'm here to help you get around Puente VA, whether you're finding construction or design work, building your profile, posting a job or sorting out payments. What can I help you with?", nudge: { jobs: "Hi, I'm Trazo! Want tips to find jobs that match your skills?", hire: "Hi, I'm Trazo! Need help writing a job post that gets good applicants?", register: "Hi, I'm Trazo! Questions about setting up your company profile?", profile: "Hi, I'm Trazo! Want tips to make your profile stand out?", talent: "Hi, I'm Trazo! Want help finding the right specialist?", dashboard: "Hi, I'm Trazo! Questions about sponsoring or adding funds?", messages: "Hi, I'm Trazo! Need help with hiring or reviews?", signup: "Hi, I'm Trazo! Not sure which account to create? Ask me.", "default": "Hi, I'm Trazo! Need a hand with Puente VA?" }, dismiss: "Dismiss", hide: "Hide Trazo", greet: "Hi! How can I help?", back: "Bring back Trazo", note: "AI answers can be wrong. Never share passwords or card numbers here.", thinking: "Thinking…", error: "Sorry, something went wrong. Please try again.", chips: { guest: ["How do I find a job?", "How do I hire a specialist?", "What does it cost?"], worker: ["How do I get my profile seen?", "How do I apply to jobs?", "How do I get ID verified?"], employer: ["How do I post a job?", "How does sponsoring work?", "How do I add funds?"] } }, es: { open: "Chatea con Trazo, el asistente de Puente VA", title: "Trazo", sub: "Tu asistente de Puente VA", close: "Cerrar", reset: "Nuevo chat", placeholder: "Escribe tu pregunta…", send: "Enviar", hello: "¡Hola, soy Trazo! Estoy aquí para ayudarte a moverte por Puente VA: buscar empleos de construcción o diseño, crear tu perfil, publicar un empleo o resolver dudas de pagos. ¿En qué te ayudo?", nudge: { jobs: "¡Hola, soy Trazo! ¿Quieres consejos para encontrar empleos que coincidan con tus habilidades?", hire: "¡Hola, soy Trazo! ¿Te ayudo a escribir un anuncio que atraiga buenos candidatos?", register: "¡Hola, soy Trazo! ¿Dudas sobre el perfil de tu empresa?", profile: "¡Hola, soy Trazo! ¿Quieres consejos para que tu perfil destaque?", talent: "¡Hola, soy Trazo! ¿Te ayudo a encontrar al especialista ideal?", dashboard: "¡Hola, soy Trazo! ¿Dudas sobre el patrocinio o cómo agregar fondos?", messages: "¡Hola, soy Trazo! ¿Necesitas ayuda para contratar o dejar una reseña?", signup: "¡Hola, soy Trazo! ¿No sabes qué cuenta crear? Pregúntame.", "default": "¡Hola, soy Trazo! ¿Te echo una mano con Puente VA?" }, dismiss: "Cerrar", hide: "Ocultar a Trazo", greet: "Abrir el chat con Trazo", back: "Volver a mostrar a Trazo", note: "Las respuestas de la IA pueden tener errores. Nunca compartas contraseñas ni números de tarjeta aquí.", thinking: "Pensando…", error: "Lo sentimos, algo salió mal. Inténtalo de nuevo.", chips: { guest: ["¿Cómo encuentro empleo?", "¿Cómo contrato a un especialista?", "¿Cuánto cuesta?"], worker: ["¿Cómo hago que vean mi perfil?", "¿Cómo envío una solicitud?", "¿Cómo verifico mi identidad?"], employer: ["¿Cómo publico un empleo?", "¿Cómo funciona el patrocinio?", "¿Cómo agrego fondos?"] } } }[lang === "es" ? "es" : "en"];
  var ES_ERRORS = { slow_down: "Has hecho muchas preguntas en esta hora. Inténtalo un poco más tarde o visita la página de Ayuda.", busy: "El asistente está descansando por hoy. La página de Ayuda y support@puenteva.com siguen disponibles." };
  var KEY = "pv_assist";
  var state = load();
  var role = null, busy = false;
  function load() {
    try {
      var s = JSON.parse(sessionStorage.getItem(KEY));
      if (s && Array.isArray(s.messages)) return s;
    } catch (e) {
    }
    return { open: false, messages: [] };
  }
  function save() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ open: state.open, messages: state.messages.slice(-30) }));
    } catch (e) {
    }
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function(c) {
      if (c) n.appendChild(c);
    });
    return n;
  }
  var FACE = '<img src="img/trazo/trazo-face.svg" alt="" width="56" height="56">';
  var ICON_X = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>';
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function format(text) {
    var h = esc(text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, ""));
    h = h.replace(/\[([^\]]{1,80})\]\((\/[\w\/.\-?=&#]*)\)/g, function(_, label, href) {
      return '<a href="' + href + '">' + label + "</a>";
    });
    h = h.replace(/(^|[\s(])(\/(?:[\w-]+\/)*[\w-]+\.html(?:\?[\w=&-]+)?)/g, '$1<a href="$2">$2</a>');
    h = h.replace(/support@puenteva\.com/g, '<a href="mailto:support@puenteva.com">support@puenteva.com</a>');
    return h.replace(/\n/g, "<br>");
  }
  var launch = el("button", { type: "button", class: "pva-launch", "aria-label": T.open, title: T.open, "aria-expanded": "false", "aria-controls": "pva-panel", html: FACE });
  var log = el("div", { class: "pva-log", "aria-live": "polite" });
  var chips = el("div", { class: "pva-chips" });
  var input = el("textarea", { class: "pva-input", rows: "1", placeholder: T.placeholder, "aria-label": T.placeholder, maxlength: "800" });
  var sendBtn = el("button", { type: "submit", class: "pva-send", "aria-label": T.send, title: T.send, html: ICON_SEND });
  var form = el("form", { class: "pva-form" }, [input, sendBtn]);
  var resetBtn = el("button", { type: "button", class: "pva-reset", text: T.reset });
  var closeBtn = el("button", { type: "button", class: "pva-close", "aria-label": T.close, title: T.close, html: ICON_X });
  var panel = el("section", { id: "pva-panel", class: "pva-panel", role: "dialog", "aria-label": T.title, hidden: "" }, [el("header", { class: "pva-head" }, [el("span", { class: "pva-avatar", html: FACE }), el("div", { class: "pva-titles" }, [el("strong", { text: T.title }), el("span", { text: T.sub })]), resetBtn, closeBtn]), log, chips, form, el("p", { class: "pva-note", text: T.note })]);
  var hideBtn = el("button", { type: "button", class: "pva-hide", "aria-label": T.hide, title: T.hide, html: ICON_X });
  var backTab = el("button", { type: "button", class: "pva-back", "aria-label": T.back, title: T.back, hidden: "" }, [el("span", { class: "pva-back-face", html: FACE }), el("span", { class: "pva-back-text", text: "Trazo" })]);
  var root = el("div", { class: "pva", "data-no-translate": "" }, [panel, launch, hideBtn, backTab]);
  document.body.appendChild(root);
  function bubble(m) {
    var b = el("div", { class: "pva-msg pva-" + (m.role === "user" ? "me" : "bot") + (m.error ? " pva-err" : "") });
    if (m.role === "user") {
      b.textContent = m.content;
      return b;
    }
    b.innerHTML = format(m.content);
    return el("div", { class: "pva-row" }, [el("span", { class: "pva-mini", html: FACE }), b]);
  }
  function render() {
    log.innerHTML = "";
    if (!state.messages.length) log.appendChild(el("img", { class: "pva-hero", src: window.PVBASE + "img/trazo/trazo.svg", alt: "", width: "120", height: "135" }));
    log.appendChild(bubble({ role: "assistant", content: T.hello }));
    state.messages.forEach(function(m) {
      log.appendChild(bubble(m));
    });
    renderChips();
    log.scrollTop = log.scrollHeight;
  }
  function renderChips() {
    chips.innerHTML = "";
    if (state.messages.length) {
      chips.hidden = true;
      return;
    }
    chips.hidden = false;
    (T.chips[role] || T.chips.guest).forEach(function(q) {
      var c = el("button", { type: "button", class: "pva-chip", text: q });
      c.addEventListener("click", function() {
        ask(q);
      });
      chips.appendChild(c);
    });
  }
  function whoAmI() {
    if (role !== null) return;
    role = "guest";
    fetch("/api/me", { credentials: "same-origin" }).then(function(r) {
      return r.ok ? r.json() : null;
    }).then(function(me) {
      var r = me && me.user && me.user.role;
      role = r === "employer" || r === "worker" ? r : "guest";
      renderChips();
    }).catch(function() {
    });
  }
  function fit() {
    var vv = window.visualViewport, st = root.style;
    if (!vv || !state.open || window.innerWidth > 640) {
      st.removeProperty("--pva-vh");
      st.removeProperty("--pva-top");
      return;
    }
    var bottom = vv.offsetTop + vv.height, tb = document.querySelector(".pv-tabbar");
    if (tb && tb.getClientRects().length) {
      var t = tb.getBoundingClientRect().top;
      if (t > 0) bottom = Math.min(bottom, t);
    }
    st.setProperty("--pva-vh", Math.max(240, bottom - vv.offsetTop) + "px");
    st.setProperty("--pva-top", vv.offsetTop + "px");
    log.scrollTop = log.scrollHeight;
  }
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", fit);
    visualViewport.addEventListener("scroll", fit);
  }
  function setOpen(open, focus) {
    state.open = open;
    save();
    panel.hidden = !open;
    root.classList.toggle("is-open", open);
    document.body.classList.toggle("pva-open", open);
    launch.setAttribute("aria-expanded", String(open));
    fit();
    if (open) {
      whoAmI();
      render();
      if (focus) input.focus();
    } else if (focus) launch.focus();
  }
  function ask(text) {
    text = String(text || "").trim();
    if (!text || busy) return;
    busy = true;
    sendBtn.disabled = true;
    state.messages.push({ role: "user", content: text });
    save();
    input.value = "";
    autosize();
    render();
    var wait = el("div", { class: "pva-row" }, [el("span", { class: "pva-mini", html: FACE }), el("div", { class: "pva-msg pva-bot pva-typing", "aria-label": T.thinking, html: "<i></i><i></i><i></i>" })]);
    log.appendChild(wait);
    log.scrollTop = log.scrollHeight;
    var history = state.messages.filter(function(m) {
      return !m.error;
    }).slice(-8).map(function(m) {
      return { role: m.role, content: m.content };
    });
    fetch("/api/assistant", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history, lang, page: location.pathname + location.search }) }).then(function(r) {
      return r.json().catch(function() {
        return {};
      }).then(function(data) {
        if (!r.ok || !data.reply) throw new Error((lang === "es" ? ES_ERRORS[data.error] : data.message) || T.error);
        state.messages.push({ role: "assistant", content: data.reply });
      });
    }).catch(function(err) {
      state.messages.push({ role: "assistant", content: err && err.message || T.error, error: true });
    }).then(function() {
      busy = false;
      sendBtn.disabled = false;
      save();
      render();
      if (!window.matchMedia("(pointer: coarse)").matches) input.focus();
    });
  }
  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }
  launch.addEventListener("click", function() {
    setOpen(!state.open, true);
  });
  closeBtn.addEventListener("click", function() {
    setOpen(false, true);
  });
  resetBtn.addEventListener("click", function() {
    state.messages = [];
    save();
    render();
    input.focus();
  });
  form.addEventListener("submit", function(e) {
    e.preventDefault();
    ask(input.value);
  });
  input.addEventListener("input", autosize);
  input.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      ask(input.value);
    }
  });
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape" && state.open) setOpen(false, true);
  });
  log.addEventListener("click", function(e) {
    var a = e.target.closest && e.target.closest("a[href^='/']");
    if (a && window.matchMedia("(max-width: 640px)").matches) {
      state.open = false;
      save();
    }
  });
  var NUDGE_KEY = "pv_assist_nudged";
  var nudge = null;
  function hideNudge() {
    if (nudge) {
      nudge.remove();
      nudge = null;
    }
  }
  function showNudge() {
    if (state.open || state.messages.length) return;
    try {
      if (sessionStorage.getItem(NUDGE_KEY)) return;
      sessionStorage.setItem(NUDGE_KEY, "1");
    } catch (e) {
      return;
    }
    var text = T.nudge[page] || T.nudge["default"];
    var say = el("button", { type: "button", class: "pva-nudge-text", text });
    var x = el("button", { type: "button", class: "pva-nudge-x", "aria-label": T.dismiss, title: T.dismiss, html: ICON_X });
    nudge = el("div", { class: "pva-nudge", role: "status" }, [say, x]);
    root.appendChild(nudge);
    place();
    say.addEventListener("click", function() {
      hideNudge();
      setOpen(true, true);
    });
    x.addEventListener("click", hideNudge);
    setTimeout(hideNudge, isPhone() ? 4e3 : 12e3);
  }
  launch.addEventListener("click", function() {
    hideNudge();
    hideGreet();
  });
  var greet = null;
  function isPhone() {
    try {
      return window.matchMedia("(max-width: 768px)").matches;
    } catch (e) {
      return false;
    }
  }
  function hideGreet() {
    if (greet) {
      greet.remove();
      greet = null;
    }
  }
  function showGreet() {
    if (greet || nudge || state.open || hidden()) return;
    greet = el("button", { type: "button", class: "pva-greet", lang: "es", title: T.greet, "aria-label": "¡Hola! ¿En qué le puedo ayudar? " + T.open, text: "¡Hola! ¿En qué le puedo ayudar?" });
    greet.addEventListener("click", function() {
      hideGreet();
      setOpen(true, true);
    });
    root.appendChild(greet);
    place();
    if (isPhone()) setTimeout(hideGreet, 4e3);
  }
  function isField(t) {
    return !!(t && t.closest && t.closest("input, select, textarea, [contenteditable='true']") && !root.contains(t));
  }
  document.addEventListener("focusin", function(e) {
    if (isPhone() && isField(e.target)) root.classList.add("is-typing");
  });
  document.addEventListener("focusout", function() {
    setTimeout(function() {
      if (!isField(document.activeElement)) root.classList.remove("is-typing");
    }, 150);
  });
  var HIDE_KEY = "pv_assist_hidden";
  function hidden() {
    try {
      return localStorage.getItem(HIDE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }
  function setHidden(h) {
    try {
      if (h) localStorage.setItem(HIDE_KEY, "1");
      else localStorage.removeItem(HIDE_KEY);
    } catch (e) {
    }
    root.classList.toggle("is-hidden", h);
    backTab.hidden = !h;
    if (h) {
      hideNudge();
      hideGreet();
      if (state.open) setOpen(false, false);
      backTab.focus();
    }
  }
  hideBtn.addEventListener("click", function() {
    setHidden(true);
  });
  backTab.addEventListener("click", function() {
    setHidden(false);
    setOpen(true, true);
  });
  var baseHide = hideNudge;
  hideNudge = function() {
    var had = !!nudge;
    baseHide();
    if (had && !state.open) setTimeout(showGreet, 400);
  };
  var POS_KEY = "pv_assist_pos", pos = null, drag = null, justDragged = false;
  try {
    pos = JSON.parse(localStorage.getItem(POS_KEY));
    if (!pos || pos.side !== "left" && pos.side !== "right" || typeof pos.y !== "number") pos = null;
  } catch (e) {
    pos = null;
  }
  var EDGE = 14;
  function size() {
    return launch.offsetWidth || 56;
  }
  function span() {
    var tb = document.querySelector(".pv-tabbar"), bottom = innerHeight;
    if (tb && tb.getClientRects().length) {
      var t = tb.getBoundingClientRect().top;
      if (t > 0) bottom = t;
    }
    var min = 72, max = Math.max(min, bottom - size() - 8);
    return { min, max };
  }
  function clear(n, props) {
    props.forEach(function(p) {
      n.style.removeProperty(p);
    });
  }
  function place() {
    var items = [hideBtn];
    if (!pos) {
      clear(launch, ["top", "left", "right", "bottom"]);
      items.forEach(function(n) {
        clear(n, ["top", "left", "right", "bottom"]);
      });
      if (greet) {
        clear(greet, ["top", "left", "right", "bottom"]);
        greet.classList.remove("is-left");
      }
      if (nudge) clear(nudge, ["top", "left", "right", "bottom"]);
      return;
    }
    var sp = span(), y = Math.round(sp.min + Math.min(1, Math.max(0, pos.y)) * (sp.max - sp.min)), sz = size(), left = pos.side === "left";
    launch.style.top = y + "px";
    launch.style.bottom = "auto";
    launch.style[left ? "left" : "right"] = EDGE + "px";
    launch.style[left ? "right" : "left"] = "auto";
    hideBtn.style.top = y - 8 + "px";
    hideBtn.style.bottom = "auto";
    hideBtn.style[left ? "left" : "right"] = EDGE + (left ? sz - 14 : -4) + "px";
    hideBtn.style[left ? "right" : "left"] = "auto";
    if (greet) {
      greet.classList.toggle("is-left", left);
      greet.style.top = y + sz / 2 - 16 + "px";
      greet.style.bottom = "auto";
      greet.style[left ? "left" : "right"] = EDGE + sz + 12 + "px";
      greet.style[left ? "right" : "left"] = "auto";
    }
    if (nudge) {
      var h = nudge.offsetHeight || 60, ny = y - h - 10;
      if (ny < 8) ny = y + sz + 10;
      nudge.style.top = ny + "px";
      nudge.style.bottom = "auto";
      nudge.style[left ? "left" : "right"] = EDGE + "px";
      nudge.style[left ? "right" : "left"] = "auto";
    }
  }
  launch.addEventListener("pointerdown", function(e) {
    if (e.button && e.button !== 0) return;
    var r = launch.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
  });
  launch.addEventListener("pointermove", function(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 8) return;
      drag.moved = true;
      try {
        launch.setPointerCapture(e.pointerId);
      } catch (x) {
      }
      root.classList.add("is-dragging");
      hideNudge();
      hideGreet();
      hideBtn.style.visibility = "hidden";
    }
    var sz = size();
    launch.style.transition = "none";
    launch.style.left = Math.min(innerWidth - sz, Math.max(0, e.clientX - drag.ox)) + "px";
    launch.style.right = "auto";
    launch.style.top = Math.min(innerHeight - sz, Math.max(0, e.clientY - drag.oy)) + "px";
    launch.style.bottom = "auto";
    e.preventDefault();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.moved) return;
    justDragged = true;
    setTimeout(function() {
      justDragged = false;
    }, 60);
    var r = launch.getBoundingClientRect(), sp = span();
    pos = { side: r.left + r.width / 2 < innerWidth / 2 ? "left" : "right", y: sp.max > sp.min ? (Math.min(sp.max, Math.max(sp.min, r.top)) - sp.min) / (sp.max - sp.min) : 0 };
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(pos));
    } catch (x) {
    }
    launch.style.transition = "top .2s ease, left .2s ease, right .2s ease";
    root.classList.remove("is-dragging");
    hideBtn.style.visibility = "";
    place();
    setTimeout(function() {
      launch.style.transition = "";
    }, 260);
  }
  launch.addEventListener("pointerup", endDrag);
  launch.addEventListener("pointercancel", endDrag);
  launch.addEventListener("click", function(e) {
    if (justDragged) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);
  addEventListener("resize", place);
  if (window.visualViewport) visualViewport.addEventListener("resize", place);
  setTimeout(place, 0);
  if (hidden()) setHidden(true);
  else if (state.open) setOpen(true, false);
  else setTimeout(function() {
    showNudge();
    showGreet();
  }, 2500);
})();
