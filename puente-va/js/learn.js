(function() {
  "use strict";
  var spanish = window.PVLang && window.PVLang.lang === "es";
  function t(s) {
    return window.PVLang ? window.PVLang.t(s) : s;
  }
  function $(sel) {
    return document.querySelector(sel);
  }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (attrs[k] == null) return;
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function(c) {
      if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function getJson(url) {
    return fetch(url, { credentials: "same-origin" }).then(function(r) {
      return r.json().then(function(d) {
        if (!r.ok) throw new Error(d.message || "Something went wrong. Please try again.");
        return d;
      });
    });
  }
  var mePromise = null;
  function getMe() {
    if (!mePromise) mePromise = fetch("/api/me", { credentials: "same-origin" }).then(function(r) {
      return r.ok ? r.json() : null;
    }).then(function(d) {
      return d && d.user ? d.user : null;
    }).catch(function() {
      return null;
    });
    return mePromise;
  }
  function memberGate(next, preview) {
    var back = encodeURIComponent(next || "career.html");
    return el("section", { className: "member-gate" + (preview ? " is-preview" : "") }, [el("span", { className: "member-gate-icon", "aria-hidden": "true" }, [icon("star", 26)]), el("h2", { text: t(preview ? "Keep reading for free" : "Log in to view Learning Resources") }), el("p", { text: t(preview ? "You've read the first half. Create your free account to read the rest of this lesson and every Learning Resource: construction, design and Spanish." : "Learning Resources are free for Puente VA members. Specialists get guides on construction, design and Spanish. Clients get hiring guides and plain-English software explainers.") }), el("div", { className: "member-gate-actions" }, [el("a", { className: "btn btn-primary", href: "signup.html?as=specialist&next=" + encodeURIComponent((next || "career.html").split("?")[0]), text: t("Sign up free") }), el("a", { className: "btn btn-secondary", href: "login.html?next=" + encodeURIComponent((next || "career.html").split("?")[0]), text: t("Log in") })])]);
  }
  function fmtDate(iso) {
    return iso ? new Date(iso).toLocaleDateString(spanish ? "es" : "en", { year: "numeric", month: "long", day: "numeric" }) : "";
  }
  function pick(a, field, useEs) {
    var esField = a[field + "Es"];
    return useEs && esField ? esField : a[field];
  }
  var ICONS = { book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5", list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01", hardhat: "M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19", chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z", text: "M3 20 8 4h1.5l5 16M5 14h8M15 20l3-8 3 8M16.2 17h3.6", mail: "M3 6h18v12H3zM3 7l9 6 9-6", sound: "M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13", bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z", news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4", coins: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1.1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5", trend: "M3 17l6-6 4 4 8-8M15 7h6v6", star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z", speaker: "M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7", cards: "M4 7h12v12H4zM8 3h12v12", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1", share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4" };
  var TOPICS = { "Course": ["#1d5c5a", "star"], "Reading practice": ["#1f5c5a", "book"], "Conversations": ["#2f6f9a", "chat"], "Construction vocabulary": ["#b8532e", "hardhat"], "Job-site phrases": ["#1d5c5a", "chat"], "Grammar": ["#6a4c93", "text"], "Emails & messages": ["#2c6a9e", "mail"], "Pronunciation": ["#a23b6b", "sound"], "Culture & tips": ["#a8771f", "bulb"], "Industry news": ["#144443", "news"], "Workforce & training": ["#b8532e", "hardhat"], "Projects & companies": ["#2c5f8a", "cards"], "Pay & rates": ["#1f6f43", "coins"], "Hiring trends": ["#2c6a9e", "trend"], "Career tips": ["#a8771f", "bulb"], "Puente VA updates": ["#1d5c5a", "star"], "Language skills": ["#6a4c93", "chat"], "Construction skills": ["#b8532e", "hardhat"], "Design & creative": ["#a23b6b", "star"], "Software & tools": ["#2c6a9e", "cards"], "Resumes & profiles": ["#1d5c5a", "text"], "Interviews": ["#2c6a9e", "chat"], "Working with US clients": ["#1f6f43", "mail"], "Remote work habits": ["#a8771f", "bulb"], "General Construction": ["#1d5c5a", "hardhat"], "Concreting": ["#5f6b6d", "cards"], "Roofing": ["#93401f", "star"], "Tiling": ["#2c6a9e", "cards"], "Home Construction": ["#a8771f", "hardhat"], "Slope Protection": ["#1f6f43", "trend"], "Reading Plans": ["#2c5f8a", "text"], "Knowledge Base": ["#144443", "bulb"], "Advertise Like a Pro": ["#b8532e", "trend"], "Graphic Design Software": ["#a23b6b", "cards"], "Free Alternatives": ["#1f6f43", "star"], "Construction Software": ["#6a4c93", "cards"], "Estimating & takeoffs": ["#b8532e", "coins"], "Project admin": ["#1d5c5a", "cards"], "Materials & trades": ["#93401f", "hardhat"], "Plans & drawings": ["#2c6a9e", "text"], "Safety": ["#b42318", "star"], "Design basics": ["#a23b6b", "bulb"], "Tools & software": ["#2c6a9e", "cards"], "Branding": ["#6a4c93", "star"], "Portfolio": ["#a8771f", "cards"], "Other": ["#4a5759", "star"] };
  function topicStyle(topic) {
    return TOPICS[topic] || TOPICS.Other;
  }
  function icon(name, size) {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", size || 16);
    svg.setAttribute("height", size || 16);
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(NS, "path");
    path.setAttribute("d", ICONS[name] || ICONS.star);
    svg.appendChild(path);
    return svg;
  }
  function topicBadge(topic) {
    return el("span", { className: "topic-badge", style: "--topic:" + topicStyle(topic)[0] }, [icon(topicStyle(topic)[1], 14), t(topic)]);
  }
  var TOPIC_ART = { house: ["Home Construction", "Roofing", "Tiling", "Concreting", "Slope Protection", "Materials & trades"], plan: ["Reading Plans", "Plans & drawings"], software: ["Construction Software", "Software & tools", "Tools & software", "Graphic Design Software"], book: ["Knowledge Base", "Reading practice", "Language skills"], design: ["Design basics", "Design & creative", "Branding", "Portfolio", "Free Alternatives"], ads: ["Advertise Like a Pro"], news: ["Industry news", "Hiring trends", "Puente VA updates", "Projects & companies"], pay: ["Pay & rates"], career: ["Career tips", "Resumes & profiles", "Interviews", "Remote work habits", "Working with US clients"], chat: ["Conversations", "Job-site phrases", "Grammar", "Emails & messages", "Pronunciation", "Culture & tips"], hire: ["Who to Hire"], estimating: ["Estimating & takeoffs"], admin: ["Project admin"], safety: ["Safety"] };
  function topicArt(topic) {
    for (var k in TOPIC_ART) if (TOPIC_ART[k].indexOf(topic) >= 0) return k;
    return "general";
  }
  var SITE_COVERS = { "immigration-enforcement-construction-labor-shortage": "jpg", "spanish-builders-race-for-us-highways": "jpg", "osha-safety-training-in-a-language-crews-understand": "jpg", "spanish-taught-trade-training-grows": "svg", "latino-owned-construction-firms-surge": "svg", "how-a-us-construction-project-runs": "jpg", "concrete-basics-mix-pour-cure": "jpg", "roofing-basics-squares-pitch-parts": "jpg", "tiling-basics-tile-thinset-grout": "jpg", "how-a-house-is-built-in-the-us": "jpg", "slope-protection-basics-erosion-riprap-walls": "jpg", "reading-plans-sheets-and-title-block": "jpg", "reading-plans-scale-and-measuring": "jpg", "reading-plans-lines-symbols-abbreviations": "jpg", "planswift-basics-for-estimators": "jpg", "bluebeam-revu-basics": "jpg", "primavera-p6-basics-for-schedulers": "jpg", "procore-basics-for-project-coordinators": "jpg", "xactimate-basics-for-restoration-estimators": "jpg", "ad-design-that-sells": "jpg", "ad-sizes-cheat-sheet-meta-google": "jpg", "bilingual-ads-for-the-hispanic-market": "jpg", "canva-basics-for-clients": "jpg", "photoshop-basics-for-designers": "jpg", "illustrator-basics-for-logos-and-print": "jpg", "figma-basics-for-web-and-app-design": "jpg", "free-alternatives-to-photoshop-and-illustrator": "jpg", "free-tools-for-video-layout-and-ui": "jpg", "free-fonts-photos-and-icons-legally": "jpg", "bom-bill-of-materials-explained": "jpg", "boq-bill-of-quantities-explained": "jpg", "bim-building-information-modeling-explained": "jpg", "rfi-request-for-information-how-to-write": "jpg", "common-engineering-terms-construction": "jpg", "s-curve-explained-construction-progress": "jpg", "primavera-p6-step-by-step-schedule": "jpg", "which-remote-role-does-your-business-need": "jpg", "hiring-a-remote-construction-estimator": "jpg", "hiring-a-project-coordinator-or-admin": "jpg", "hiring-a-graphic-or-social-media-designer": "jpg", "onboarding-a-remote-specialist-first-30-days": "jpg", "takeoff-software-your-estimator-needs": "jpg", "project-management-software-for-contractors": "jpg", "scheduling-software-primavera-or-ms-project": "jpg", "canva-or-adobe-for-your-business": "jpg", "how-to-brief-a-designer": "jpg" };
  function cover(a, cls) {
    if (a.cover) return el("div", { className: "cover " + (cls || "") }, [el("img", { src: a.cover, alt: "", loading: "lazy", decoding: "async" })]);
    if (isLesson(a)) return el("div", { className: "cover " + (cls || "") }, [el("img", { src: window.PVBASE + "img/course/" + a.slug + ".svg", alt: "", loading: "lazy", decoding: "async" })]);
    if (SITE_COVERS[a.slug]) return el("div", { className: "cover " + (cls || "") }, [el("img", { src: window.PVBASE + "img/news/" + a.slug + "." + SITE_COVERS[a.slug], alt: "", loading: "lazy", decoding: "async" })]);
    return el("div", { className: "cover " + (cls || ""), "aria-hidden": "true" }, [el("img", { src: window.PVBASE + "img/topics/" + topicArt(a.topic) + ".svg", alt: "", loading: "lazy", decoding: "async" })]);
  }
  function readTime(a) {
    return t(a.readMinutes + " min read");
  }
  function inline(text) {
    var out = [], re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, last = 0, m;
    while (m = re.exec(text)) {
      if (m.index > last) out.push(text.slice(last, m.index));
      if (m[1]) out.push(el("strong", { text: m[1] }));
      else if (m[2]) out.push(el("em", { text: m[2] }));
      else out.push(el("a", { href: m[4], rel: "noopener", target: "_blank", text: m[3] }));
      last = re.lastIndex;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }
  function videoEmbed(line) {
    if (/\s/.test(line)) return null;
    var u;
    try {
      u = new URL(line);
    } catch (e) {
      return null;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    var host = u.hostname.replace(/^(www\.|m\.)/, "");
    var id = null, vertical = false, m;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else if (m = u.pathname.match(/^\/(embed|shorts|live)\/([^/]+)/)) {
        id = m[2];
        vertical = m[1] === "shorts";
      }
    }
    if (id && /^[\w-]{6,20}$/.test(id)) {
      var start = parseInt(String(u.searchParams.get("t") || u.searchParams.get("start") || "").replace(/s$/, ""), 10);
      return { src: "https://www.youtube-nocookie.com/embed/" + id + "?rel=0" + (start > 0 ? "&start=" + start : ""), vertical };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      m = u.pathname.match(/^\/(?:video\/)?(\d{5,12})(?:\/([0-9a-f]{6,20}))?/);
      if (m) {
        var h = m[2] || u.searchParams.get("h");
        return { src: "https://player.vimeo.com/video/" + m[1] + "?dnt=1" + (h && /^[0-9a-f]+$/.test(h) ? "&h=" + h : ""), vertical: false };
      }
    }
    return null;
  }
  var canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  function speak(text, lang) {
    if (!canSpeak) return;
    var u = new SpeechSynthesisUtterance(String(text).replace(/\s*\/\s*/g, ", ").replace(/[*_]/g, ""));
    u.lang = lang;
    u.rate = 0.9;
    var voices = window.speechSynthesis.getVoices();
    var exact = voices.filter(function(v) {
      return v.lang === lang;
    })[0];
    var close = voices.filter(function(v) {
      return v.lang.slice(0, 2) === lang.slice(0, 2);
    })[0];
    if (exact || close) u.voice = exact || close;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }
  if (canSpeak) window.speechSynthesis.getVoices();
  function listenButton(getText, lang, label) {
    var b = el("button", { type: "button", className: "listen-btn", "aria-label": label, title: label }, [icon("speaker", 16)]);
    b.addEventListener("click", function() {
      speak(typeof getText === "function" ? getText() : getText, lang);
    });
    return b;
  }
  function columnLang(header) {
    var h = header.toLowerCase();
    if (/^(english|ingl[eé]s)/.test(h)) return "en-US";
    if (/^(spanish|espa[nñ]ol)/.test(h)) return "es-MX";
    return null;
  }
  function openFlashcards(pairs, labels, L) {
    var order = pairs.map(function(_, i) {
      return i;
    });
    var at = 0, flipped = false;
    var dlg = el("dialog", { className: "flashcards", "aria-label": L("Flashcards") });
    var counter = el("span", { className: "small muted" });
    var face = el("span", { className: "flashcard-lang" });
    var word = el("span", { className: "flashcard-word" });
    var card2 = el("button", { type: "button", className: "flashcard" }, [face, word, el("span", { className: "flashcard-hint small", text: L("Tap to flip") })]);
    function draw() {
      var p = pairs[order[at]];
      face.textContent = flipped ? labels[1] : labels[0];
      word.textContent = flipped ? p[1] : p[0];
      card2.classList.toggle("is-flipped", flipped);
      counter.textContent = at + 1 + " / " + pairs.length;
    }
    function go(step) {
      at = (at + step + pairs.length) % pairs.length;
      flipped = false;
      draw();
    }
    card2.addEventListener("click", function() {
      flipped = !flipped;
      draw();
    });
    var prev = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: L("Previous") });
    var next = el("button", { type: "button", className: "btn btn-primary btn-sm", text: L("Next") });
    var shuffle = el("button", { type: "button", className: "btn-link", text: L("Shuffle") });
    prev.addEventListener("click", function() {
      go(-1);
    });
    next.addEventListener("click", function() {
      go(1);
    });
    shuffle.addEventListener("click", function() {
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var x = order[i];
        order[i] = order[j];
        order[j] = x;
      }
      at = 0;
      flipped = false;
      draw();
    });
    var close = el("button", { type: "button", className: "flashcards-close", "aria-label": L("Close") }, ["×"]);
    close.addEventListener("click", function() {
      dlg.close();
    });
    var controls = el("div", { className: "flashcards-controls" }, [prev, next]);
    if (canSpeak) {
      var say = el("button", { type: "button", className: "listen-btn", "aria-label": L("Listen"), title: L("Listen") }, [icon("speaker", 18)]);
      say.addEventListener("click", function() {
        speak(word.textContent, flipped ? labels[3] : labels[2]);
      });
      controls.insertBefore(say, next);
    }
    dlg.appendChild(el("div", { className: "flashcards-head" }, [el("strong", { text: L("Flashcards") }), counter, shuffle, close]));
    dlg.appendChild(card2);
    dlg.appendChild(controls);
    dlg.addEventListener("keydown", function(e) {
      if (e.key === "ArrowRight") {
        go(1);
        e.preventDefault();
      }
      if (e.key === "ArrowLeft") {
        go(-1);
        e.preventDefault();
      }
    });
    dlg.addEventListener("close", function() {
      dlg.remove();
    });
    dlg.addEventListener("click", function(e) {
      if (e.target === dlg) dlg.close();
    });
    document.body.appendChild(dlg);
    draw();
    dlg.showModal();
    card2.focus();
  }
  var IMAGE_RE = /^\s*!\[([^\]]{0,200})\]\((\/img\/[\w\/.-]+\.(?:svg|png|jpe?g|webp))\)\s*$/i;
  function imageBlock(lines) {
    var m = lines[0].match(IMAGE_RE);
    var fig = el("figure", { className: "article-figure" }, [el("img", { src: m[2], alt: m[1], loading: "lazy", decoding: "async" })]);
    if (lines.length > 1) fig.appendChild(el("figcaption", {}, inline(lines.slice(1).join(" ").trim())));
    return fig;
  }
  function allLines(lines, re) {
    return lines.every(function(l) {
      return re.test(l);
    });
  }
  function statBlock(lines) {
    return el("div", { className: "stat-row" }, lines.map(function(l) {
      var s = l.replace(/^\s*!!\s*/, ""), i = s.indexOf("|");
      var value = i >= 0 ? s.slice(0, i).trim() : s.trim();
      var label = i >= 0 ? s.slice(i + 1).trim() : "";
      return el("div", { className: "stat-card" }, [el("strong", { className: "stat-value", text: value }), label ? el("span", { className: "stat-label" }, inline(label)) : null]);
    }));
  }
  function quizBlock(lines, L, number) {
    var question = lines[0].replace(/^\s*\?\?\s*/, "");
    var options = lines.slice(1).map(function(l) {
      var text = l.replace(/^\s*-\s+/, "").trim();
      var right = /\s\*$/.test(text);
      return { text: right ? text.replace(/\s\*$/, "") : text, right };
    });
    var answer = options.filter(function(o) {
      return o.right;
    })[0];
    var feedback = el("p", { className: "quiz-feedback", role: "status" });
    var box = el("div", { className: "quiz-card" }, [el("span", { className: "quiz-label" }, [icon("star", 14), L("Question") + " " + number]), el("p", { className: "quiz-question" }, inline(question))]);
    var list = el("div", { className: "quiz-options" });
    options.forEach(function(o) {
      var b = el("button", { type: "button", className: "quiz-option" }, inline(o.text));
      b.addEventListener("click", function() {
        Array.prototype.forEach.call(list.children, function(x) {
          x.disabled = true;
        });
        b.classList.add(o.right ? "is-right" : "is-wrong");
        if (!o.right && answer) list.children[options.indexOf(answer)].classList.add("is-right");
        feedback.textContent = "";
        feedback.className = "quiz-feedback " + (o.right ? "is-right" : "is-wrong");
        feedback.appendChild(el("strong", { text: o.right ? L("Correct!") : L("Not quite.") }));
        if (!o.right && answer) {
          feedback.appendChild(document.createTextNode(" " + L("The answer is:") + " "));
          feedback.appendChild(el("span", {}, inline(answer.text)));
        }
        var again = el("button", { type: "button", className: "btn-link", text: L("Try again") });
        again.addEventListener("click", function() {
          Array.prototype.forEach.call(list.children, function(x) {
            x.disabled = false;
            x.classList.remove("is-right", "is-wrong");
          });
          feedback.textContent = "";
          feedback.className = "quiz-feedback";
        });
        if (!o.right) {
          feedback.appendChild(document.createTextNode(" "));
          feedback.appendChild(again);
        }
      });
      list.appendChild(b);
    });
    box.appendChild(list);
    box.appendChild(feedback);
    return box;
  }
  function tableBlock(lines, L) {
    var rows = lines.filter(function(l) {
      return !/^\s*\|?\s*:?-{2,}/.test(l);
    }).map(function(l) {
      var line = /^\s*\|/.test(l) ? l.replace(/^\s*\|/, "").replace(/\|\s*$/, "") : l;
      return line.split("|").map(function(c) {
        return c.trim();
      });
    });
    var head = rows.shift();
    rows.forEach(function(r) {
      while (r.length < head.length) r.push("");
    });
    var langs = head.map(columnLang);
    var tbody = el("tbody", {}, rows.map(function(r) {
      return el("tr", {}, r.map(function(c, i) {
        var td = el("td", {}, inline(c));
        if (canSpeak && langs[i] && c) {
          var cell = el("span", { className: "cell-say" }, [el("span", {}, inline(c))]);
          td = el("td", {}, [cell]);
          cell.appendChild(listenButton(c, langs[i], L("Listen") + ": " + c.replace(/[*_]/g, "")));
        }
        return td;
      }));
    }));
    var wrap = el("div", { className: "article-table-wrap" }, [el("table", { className: "article-table" }, [el("thead", {}, [el("tr", {}, head.map(function(c) {
      return el("th", { scope: "col" }, inline(c));
    }))]), tbody])]);
    var en = langs.indexOf("en-US"), es = langs.indexOf("es-MX");
    if (en >= 0 && es >= 0 && rows.length >= 3 && typeof HTMLDialogElement === "function") {
      var pairs = rows.filter(function(r) {
        return r[en] && r[es];
      }).map(function(r) {
        return [r[en].replace(/[*_]/g, ""), r[es].replace(/[*_]/g, "")];
      });
      var btn = el("button", { type: "button", className: "btn btn-secondary btn-sm flashcards-open" }, [icon("cards", 16), L("Practise with flashcards")]);
      btn.addEventListener("click", function() {
        openFlashcards(pairs, [head[en], head[es], "en-US", "es-MX"], L);
      });
      return el("div", { className: "table-block" }, [wrap, btn]);
    }
    return wrap;
  }
  function render(body, lang) {
    var dict = window.PV_ES || {};
    function L(s) {
      return lang === "es" && dict[s] ? dict[s] : s;
    }
    var frag = document.createDocumentFragment();
    var blocks = String(body || "").replace(/\r/g, "").split(/\n\s*\n/);
    var first = true;
    var quizzes = 0;
    blocks.forEach(function(block) {
      var lines = block.split("\n").filter(function(l) {
        return l.trim();
      });
      if (!lines.length) return;
      var top = lines[0].trim();
      if (/^###\s/.test(top)) {
        frag.appendChild(el("h3", {}, inline(top.replace(/^###\s+/, ""))));
        lines.shift();
        first = false;
      } else if (/^##\s/.test(top)) {
        frag.appendChild(el("h2", {}, inline(top.replace(/^##\s+/, ""))));
        lines.shift();
        first = false;
      }
      if (!lines.length) return;
      var node;
      var video = videoEmbed(lines[0].trim());
      if (IMAGE_RE.test(lines[0])) {
        node = imageBlock(lines);
      } else if (video) {
        node = el("figure", { className: "article-video" + (video.vertical ? " is-vertical" : "") }, [el("div", { className: "article-video-frame" }, [el("iframe", { src: video.src, title: L("Video"), loading: "lazy", allow: "encrypted-media; picture-in-picture; fullscreen", allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin" })])]);
        if (lines.length > 1) node.appendChild(el("figcaption", {}, inline(lines.slice(1).join(" ").trim())));
      } else if (allLines(lines, /^\s*!!/)) {
        node = statBlock(lines);
      } else if (allLines(lines, /^\s*=>/)) {
        node = el("aside", { className: "takeaways" }, [el("p", { className: "takeaways-title" }, [icon("bulb", 18), L("Key takeaways")]), el("ul", {}, lines.map(function(l) {
          return el("li", {}, inline(l.replace(/^\s*=>\s*/, "")));
        }))]);
      } else if (allLines(lines, /^\s*""/)) {
        node = el("blockquote", { className: "pull-quote" }, [el("p", {}, inline(lines.map(function(l) {
          return l.replace(/^\s*""\s*/, "");
        }).join(" ")))]);
      } else if (/^\s*\?\?\s/.test(lines[0]) && lines.length > 2 && allLines(lines.slice(1), /^\s*-\s+/)) {
        node = quizBlock(lines, L, ++quizzes);
      } else if (allLines(lines, /^\s*[-*]\s+/)) {
        node = el("ul", {}, lines.map(function(l) {
          return el("li", {}, inline(l.replace(/^\s*[-*]\s+/, "")));
        }));
      } else if (allLines(lines, /^\s*\d+[.)]\s+/)) {
        node = el("ol", {}, lines.map(function(l) {
          return el("li", {}, inline(l.replace(/^\s*\d+[.)]\s+/, "")));
        }));
      } else if (allLines(lines, /^\s*>/)) {
        node = el("aside", { className: "article-tip" }, inline(lines.map(function(l) {
          return l.replace(/^\s*>\s?/, "");
        }).join(" ")));
      } else if (lines.length > 1 && allLines(lines, /\|/)) {
        node = tableBlock(lines, L);
      } else {
        node = el("p", { className: first ? "article-lede" : null });
        lines.forEach(function(l, i) {
          if (i) node.appendChild(el("br"));
          inline(l.trim()).forEach(function(n) {
            node.appendChild(typeof n === "string" ? document.createTextNode(n) : n);
          });
        });
      }
      frag.appendChild(node);
      first = false;
    });
    return frag;
  }
  window.PVArticle = { render };
  function card(a, featured) {
    var href = (a.level ? "read.html?a=" : "article.html?a=") + encodeURIComponent(a.slug);
    var title = pick(a, "title", spanish), summary = pick(a, "summary", spanish);
    return el("li", { className: "article-card" + (featured ? " is-featured" : ""), style: "--topic:" + topicStyle(a.topic)[0] }, [cover(a, "article-card-cover"), el("div", { className: "article-card-body" }, [a.topic ? topicBadge(a.topic) : null, a.level ? levelBadge(a.level) : null, el(featured ? "h2" : "h3", { className: "article-card-title" }, [el("a", { href, text: title })]), summary ? el("p", { className: "article-card-summary", text: summary }) : null, el("p", { className: "article-card-meta" }, [fmtDate(a.publishedAt), el("span", { "aria-hidden": "true", text: " · " }), readTime(a)]), featured ? el("span", { className: "article-card-more", "aria-hidden": "true", text: t("Read article") + " →" }) : null])]);
  }
  var CAREER = ["construction", "design", "spanish"];
  var LIBS = { career: { title: "Learning Resources", eyebrow: "Free guides", page: "career.html", intro: "Free guides on construction basics, graphic design and Spanish learning." }, clients: { title: "Learning Resources", eyebrow: "For clients", page: "career.html", intro: "Who to hire for your business, and the construction and design software your team will use." }, news: { title: "News", page: "news.html", intro: "Construction news from across the US about Spanish-speaking workers, Spanish and Latin American companies, and the American contractors they work with." }, construction: { title: "Construction Basics", eyebrow: "Learning Resources", page: "career.html?c=construction", intro: "General construction, concreting, roofing, tiling, home construction, slope protection, reading plans and the software contractors use: the basics US contractors expect from day one." }, design: { title: "Graphic Designing", eyebrow: "Learning Resources", page: "career.html?c=design", intro: "Advertise like a pro, the design software clients expect, and free alternatives that do the same job." }, spanish: { title: "Spanish Learning", eyebrow: "Learning Resources", page: "career.html?c=spanish", intro: "Read short Spanish texts about construction and office work, from beginner to advanced. Tap any word to see what it means, or listen to it read aloud." } };
  function libraryOf(section) {
    return LIBS[section] ? section : "news";
  }
  function fold(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function initLibrary(lib) {
    var params = new URLSearchParams(location.search);
    if (lib !== "career") return buildLibrary(lib, params);
    var c = params.get("c");
    if (c === "general" || c === "news") {
      location.replace("news.html");
      return;
    }
    getMe().then(function(me) {
      if (!me) {
        buildLibrary(CAREER.indexOf(c) >= 0 ? c : "career", params);
        return;
      }
      var clientView = me.role === "employer" || me.role === "admin" && params.get("view") === "clients";
      if (clientView) {
        var tabs = $("[data-lib-tabs]");
        if (tabs) tabs.hidden = true;
        document.body.classList.add("is-client-library");
        return buildLibrary("clients", params);
      }
      buildLibrary(CAREER.indexOf(c) >= 0 ? c : "career", params);
      if (me.role === "admin") {
        var tabsNav = $("[data-lib-tabs]");
        if (tabsNav) tabsNav.appendChild(el("a", { href: "career.html?view=clients", text: t("Client view") }));
      }
    });
  }
  function showLibraryGate(next) {
    ["[data-lib-tabs]", ".lib-search", "[data-showcase]", "[data-list-heading]", "[data-topics]", "[data-articles]", "[data-articles-empty]"].forEach(function(sel) {
      var n = $(sel);
      if (n) n.hidden = true;
    });
    var head = $(".learn-head");
    if (head) head.parentNode.insertBefore(memberGate(/^[a-z-]+\.html(\?[\w=&%-]*)?$/.test(next) ? next : "career.html"), head.nextSibling);
  }
  function buildLibrary(lib, params) {
    var info = LIBS[lib];
    var sections = lib === "career" ? CAREER : [lib];
    var isCareer = lib === "career" || lib === "clients" || CAREER.indexOf(lib) >= 0;
    if (isCareer) {
      $("[data-lib-title]").textContent = t(info.title);
      $("[data-lib-eyebrow]").textContent = t(info.eyebrow);
      $("[data-lib-intro]").textContent = t(info.intro);
      document.title = t(info.title) + " — Puente VA";
      Array.prototype.forEach.call(document.querySelectorAll("[data-lib-tab]"), function(a) {
        if (a.getAttribute("data-lib-tab") === lib) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
      var menuLink = document.querySelector('.nav-drop-menu a[href="' + info.page + '"]');
      if (menuLink) menuLink.setAttribute("aria-current", "page");
    }
    if (lib === "spanish") {
      initSpanishLibrary();
      return;
    }
    var list = $("[data-articles]");
    var filters = $("[data-topics]");
    var search = $("[data-lib-search]");
    var showcase = $("[data-showcase]");
    var showcaseList = $("[data-showcase-list]");
    var heading = $("[data-list-heading]");
    var count = $("[data-lib-count]");
    var state = { topic: params.get("topic") || "", q: params.get("q") || "", articles: [] };
    if (state.q) search.value = state.q;
    var hub = null;
    if (lib === "career") {
      var HUB = [["construction", "Construction Basics", "Plans, concrete, roofing, software and the basics US contractors expect."], ["design", "Graphic Designing", "Advertise like a pro, design software and free alternatives."], ["spanish", "Spanish Learning", "Short Spanish texts about construction and office work, with a course."]];
      hub = el("div", { className: "lib-hub" }, HUB.map(function(h2) {
        return el("a", { className: "lib-hub-card", href: "career.html?c=" + h2[0] }, [el("img", { className: "lib-hub-img", src: window.PVBASE + "img/libs/" + h2[0] + ".svg", alt: "", width: "400", height: "300" }), el("span", { className: "lib-hub-body" }, [el("strong", { text: t(h2[1]) }), el("span", { className: "lib-hub-text", text: t(h2[2]) }), el("span", { className: "lib-hub-count", "data-hub-count": h2[0] })])]);
      }));
      var tabsNav = $("[data-lib-tabs]");
      if (tabsNav && tabsNav.parentNode) tabsNav.parentNode.insertBefore(hub, tabsNav.nextSibling);
    }
    if (lib === "clients") {
      var CHUB = [["Who to Hire", "hire", "Which remote role fits your business, and what to ask before you hire."], ["Construction Software", "software", "The estimating, takeoff and project tools your specialist will use."], ["Graphic Design Software", "design", "The design tools your team expects, and what each one is for."]];
      hub = el("div", { className: "lib-hub" }, CHUB.map(function(h2) {
        var b = el("button", { type: "button", className: "lib-hub-card", "data-hub-topic": h2[0] }, [el("img", { className: "lib-hub-img", src: window.PVBASE + "img/topics/" + h2[1] + ".svg", alt: "", width: "400", height: "300" }), el("span", { className: "lib-hub-body" }, [el("strong", { text: t(h2[0]) }), el("span", { className: "lib-hub-text", text: t(h2[2]) }), el("span", { className: "lib-hub-count", "data-hub-count": h2[0] })])]);
        b.addEventListener("click", function() {
          state.topic = h2[0];
          draw();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        return b;
      }));
      var tabsNav2 = $("[data-lib-tabs]");
      var anchor = tabsNav2 || search.closest(".lib-search") || search.parentNode;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(hub, anchor.nextSibling);
    }
    getJson("/api/articles?section=" + sections.join(",")).then(function(res) {
      res.articles = res.articles.filter(function(a) {
        return !isLesson(a);
      });
      state.articles = res.articles;
      if (hub && lib === "clients") Array.prototype.forEach.call(hub.querySelectorAll("[data-hub-topic]"), function(b) {
        var tp = b.getAttribute("data-hub-topic"), n = res.articles.filter(function(a) {
          return a.topic === tp;
        }).length, sp = b.querySelector("[data-hub-count]");
        if (sp && n) sp.textContent = n + " " + t(n === 1 ? "guide" : "guides");
      });
      if (hub && lib === "career") ["construction", "design", "spanish"].forEach(function(k) {
        var n = res.articles.filter(function(a) {
          return a.section === k;
        }).length, sp = hub.querySelector('[data-hub-count="' + k + '"]');
        if (sp && n) sp.textContent = n + " " + t(n === 1 ? "guide" : "guides");
      });
      state.articles.forEach(function(a) {
        a._hay = fold([a.title, a.titleEs, a.summary, a.summaryEs, a.topic, t(a.topic)].join(" "));
      });
      var used = res.topics.filter(function(tp) {
        return res.articles.some(function(a) {
          return a.topic === tp;
        });
      });
      filters.hidden = used.length < 2;
      [""].concat(used).forEach(function(tp) {
        var b = el("button", { type: "button", className: "filter-pill", "data-topic": tp }, tp ? [el("span", { className: "filter-dot", style: "--topic:" + topicStyle(tp)[0] }), t(tp)] : [t("All topics")]);
        b.addEventListener("click", function() {
          state.topic = tp;
          draw();
        });
        filters.appendChild(b);
      });
      draw();
    }).catch(function(err) {
      list.innerHTML = "";
      list.appendChild(el("p", { className: "muted", text: err.message }));
    });
    var timer = null;
    search.addEventListener("input", function() {
      clearTimeout(timer);
      timer = setTimeout(function() {
        state.q = search.value;
        draw();
      }, 150);
    });
    function matches(a) {
      var words = fold(state.q).split(/\s+/).filter(Boolean);
      return words.every(function(w) {
        return a._hay.indexOf(w) >= 0;
      });
    }
    function draw() {
      Array.prototype.forEach.call(filters.querySelectorAll("[data-topic]"), function(b) {
        var on = b.getAttribute("data-topic") === state.topic;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      var searching = !!state.q.trim();
      var filtered = searching || !!state.topic;
      if (hub) hub.hidden = filtered;
      var featured = state.articles.filter(function(a) {
        return a.featured;
      });
      var showShowcase = false;
      showcase.hidden = !showShowcase;
      showcaseList.innerHTML = "";
      featured.slice(0, 3).forEach(function(a, i) {
        showcaseList.appendChild(card(a, i === 0 && featured.length !== 2));
      });
      var items = state.articles.filter(function(a) {
        return (!state.topic || a.topic === state.topic) && (!searching || matches(a)) && !(showShowcase && a.featured && featured.indexOf(a) < 3);
      });
      heading.textContent = filtered ? t("Results") : showShowcase ? t("More articles") : t("All articles");
      heading.hidden = !filtered && showShowcase && !items.length;
      count.textContent = searching ? items.length === 1 ? t("1 article") : t(items.length + " articles") : "";
      list.innerHTML = "";
      var empty = $("[data-articles-empty]");
      empty.hidden = items.length > 0 || showShowcase && !filtered;
      $("[data-empty-text]").textContent = searching ? t("No articles match your search. Try another word.") : t("New articles are coming soon.");
      items.forEach(function(a) {
        list.appendChild(card(a, false));
      });
    }
  }
  var CTA = { clients: { title: "Ready to hire a bilingual specialist?", text: "Post a job for free, or browse assessed English–Spanish specialists in construction and design.", primary: ["Post a job", "hire.html"], secondary: ["Browse specialists", "talent.html"] }, career: { title: "Put your English and Spanish to work", text: "Create a free specialist profile, take the language assessment and apply to remote jobs from US contractors and agencies.", primary: ["Create your free profile", "signup.html?as=specialist"], secondary: ["Browse remote jobs", "jobs.html"] }, news: { title: "Ready for your next bilingual role?", text: "Browse remote jobs in construction, design and advertising, or create a free profile so clients can find you.", primary: ["Browse remote jobs", "jobs.html"], secondary: ["Create your free profile", "signup.html?as=specialist"] } };
  function shareBlock(a, title) {
    var url = window.PVBASE + "article?a=" + encodeURIComponent(a.slug);
    var links = [["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url)], ["LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)], ["WhatsApp", "https://wa.me/?text=" + encodeURIComponent(title + " " + url)]];
    var row = el("div", { className: "share-row" }, [el("span", { className: "share-label" }, [icon("share", 16), t("Share this article")])]);
    var capShare = /PuenteVA-App/.test(navigator.userAgent || "") && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    if (capShare) {
      var nativeApp = el("button", { type: "button", className: "share-btn" }, [t("Share…")]);
      nativeApp.addEventListener("click", function() {
        capShare.share({ title, url, dialogTitle: title }).catch(function() {
        });
      });
      row.appendChild(nativeApp);
    } else if (navigator.share) {
      var native = el("button", { type: "button", className: "share-btn" }, [t("Share…")]);
      native.addEventListener("click", function() {
        navigator.share({ title, url }).catch(function() {
        });
      });
      row.appendChild(native);
    }
    links.forEach(function(l) {
      row.appendChild(el("a", { className: "share-btn", href: l[1], target: "_blank", rel: "noopener", text: l[0] }));
    });
    var copyText = el("span", { text: t("Copy link") });
    var copy = el("button", { type: "button", className: "share-btn" }, [icon("link", 15), copyText]);
    copy.addEventListener("click", function() {
      var done = function() {
        copyText.textContent = t("Link copied");
        setTimeout(function() {
          copyText.textContent = t("Copy link");
        }, 2e3);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function() {
      });
    });
    row.appendChild(copy);
    return row;
  }
  function ctaBlock(section) {
    var c = CTA[section === "news" ? "news" : section === "clients" ? "clients" : "career"];
    return el("aside", { className: "article-cta" }, [el("h2", { text: t(c.title) }), el("p", { text: t(c.text) }), el("div", { className: "article-cta-actions" }, [el("a", { className: "btn btn-primary", href: c.primary[1], text: t(c.primary[0]) }), el("a", { className: "btn btn-secondary", href: c.secondary[1], text: t(c.secondary[0]) })])]);
  }
  function relatedBlock(a) {
    var box = el("section", { className: "related", hidden: "" }, [el("h2", { text: t("Related articles") })]);
    if (isLesson(a)) return box;
    getJson("/api/articles?section=" + (a.section || "news")).then(function(res) {
      var others = res.articles.filter(function(x) {
        return x.slug !== a.slug && !isLesson(x);
      });
      others.sort(function(x, y) {
        return (y.topic === a.topic) - (x.topic === a.topic);
      });
      others = others.slice(0, 3);
      if (!others.length) return;
      box.appendChild(el("ul", { className: "article-list is-related" }, others.map(function(x) {
        return card(x, false);
      })));
      box.hidden = false;
    }).catch(function() {
    });
    return box;
  }
  function initArticle() {
    var slug = new URLSearchParams(location.search).get("a") || "";
    var box = $("[data-article]");
    if (!/^[a-z0-9-]+$/.test(slug)) {
      location.replace("career.html");
      return;
    }
    getJson("/api/articles/" + slug).then(function(res) {
      var a = res.article;
      var lib = LIBS[libraryOf(a.section)];
      var back = $(".article-back a");
      if (back) {
        back.href = lib.page;
        back.textContent = "← " + t(lib.title);
      }
      Array.prototype.forEach.call(document.querySelectorAll(".site-nav a[aria-current]"), function(n) {
        n.removeAttribute("aria-current");
      });
      var navLink = $('.site-nav a[href="' + lib.page + '"]');
      if (navLink) navLink.setAttribute("aria-current", "page");
      var drop = $(".nav-drop");
      if (drop) drop.classList.toggle("is-current", CAREER.indexOf(a.section) >= 0);
      var lesson = isLesson(a);
      var hasEs = !lesson && !!(a.titleEs || a.bodyEs);
      var useEs = spanish && hasEs;
      var extras = el("div", { className: "article-extras" });
      var related = relatedBlock(a);
      draw();
      function draw() {
        box.innerHTML = "";
        var title = lesson ? a.titleEs || a.title : pick(a, "title", useEs);
        document.title = title + " — Puente VA";
        var sub = lesson ? a.title : pick(a, "summary", useEs);
        var s = topicStyle(a.topic);
        var band = el("div", { className: "article-band" }, [a.topic ? el("span", { className: "article-band-topic" }, [icon(s[1], 16), t(a.topic)]) : null, el("h1", lesson ? { text: title, lang: "es", "data-no-translate": "" } : { text: title }), sub ? el("p", { className: "article-band-summary", lang: useEs && a.summaryEs && !lesson ? "es" : "en", "data-no-translate": "", text: sub }) : null, el("p", { className: "article-band-meta" }, [a.status === "draft" ? el("span", { className: "status-pill status-pill-draft", text: t("Draft preview") }) : null, el("span", { text: fmtDate(a.publishedAt || a.updatedAt) }), el("span", { text: readTime(a) }), el("span", { text: t("By the Puente VA team") })])]);
        if (hasEs) {
          var group = el("div", { className: "article-lang", role: "group", "aria-label": t("Read in") }, [el("span", { className: "small", text: t("Read in:") })]);
          [[false, "English", "en"], [true, "Español", "es"]].forEach(function(o) {
            var b = el("button", { type: "button", className: "filter-pill", lang: o[2], "aria-pressed": String(useEs === o[0]), "data-no-translate": "", text: o[1] });
            if (useEs === o[0]) b.classList.add("is-active");
            b.addEventListener("click", function() {
              useEs = o[0];
              draw();
            });
            group.appendChild(b);
          });
          band.appendChild(group);
        }
        box.appendChild(el("header", { className: "article-hero", style: "--topic:" + s[0] }, [cover(a, "article-hero-cover"), band]));
        var bodyLang = useEs && a.bodyEs ? "es" : "en";
        if (a.section === "spanish" && a.bodyEs) {
          box.appendChild(el("aside", { className: "rd-promo" }, [el("div", {}, [el("strong", { text: t("Read it interactively") }), el("p", { className: "small", text: t("Tap any Spanish word to see what it means, get explanations, and listen to it read aloud.") })]), el("a", { className: "btn btn-primary btn-sm", href: "read.html?a=" + encodeURIComponent(a.slug), text: t("Open the reader") })]));
        }
        var body = el("div", { className: "article-body", lang: bodyLang, "data-no-translate": "" });
        body.appendChild(render(useEs && a.bodyEs ? a.bodyEs : a.body, bodyLang));
        box.appendChild(body);
        if (a.locked) {
          body.classList.add("is-preview");
          box.appendChild(memberGate("article.html?a=" + encodeURIComponent(a.slug), true));
          return;
        }
        extras.innerHTML = "";
        extras.appendChild(shareBlock(a, title));
        extras.appendChild(ctaBlock(a.section));
        box.appendChild(extras);
        box.appendChild(related);
        if (isLesson(a)) lessonNav(a, box);
      }
    }).catch(function(err) {
      box.innerHTML = "";
      box.appendChild(el("h1", { text: t("Article not found") }));
      box.appendChild(el("p", { className: "muted", text: err.message }));
      box.appendChild(el("p", {}, [el("a", { href: "career.html", text: t("See all articles") })]));
    });
  }
  var WORD_RE = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:['’-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*/g;
  function postJson(url, body) {
    return fetch(url, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(function(r) {
      return r.json().then(function(d) {
        if (!r.ok) throw new Error(d.message || "Something went wrong. Please try again.");
        return d;
      });
    });
  }
  var LEVELS = { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper intermediate", C1: "Advanced" };
  function levelBadge(level) {
    return level ? el("span", { className: "level-badge level-" + level.toLowerCase(), title: t(LEVELS[level] || "") }, [level + " · " + t(LEVELS[level] || "")]) : null;
  }
  function wrapWords(root) {
    var sentences = [""], sid = 0, lastBlock = null;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function(n) {
      return n.parentNode.closest("a, button, .rd-skip") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    } });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function(node) {
      var block = node.parentNode.closest("p, li, h1, h2, h3, td, th, blockquote, aside, figcaption") || root;
      if (block !== lastBlock && sentences[sid].trim()) {
        sid++;
        sentences[sid] = "";
      }
      lastBlock = block;
      var text = node.nodeValue, frag = document.createDocumentFragment(), at = 0, m;
      WORD_RE.lastIndex = 0;
      while (m = WORD_RE.exec(text)) {
        if (m.index > at) gap(text.slice(at, m.index));
        var span = el("span", { className: "rw", "data-s": String(sid), text: m[0] });
        frag.appendChild(span);
        sentences[sid] += m[0];
        at = m.index + m[0].length;
      }
      if (at < text.length) gap(text.slice(at));
      node.parentNode.replaceChild(frag, node);
      function gap(g) {
        frag.appendChild(document.createTextNode(g));
        sentences[sid] += g;
        if (/[.!?…]["»”)]*\s*$/.test(g) || /[.!?…]["»”)]*\s+\S/.test(g)) {
          sid++;
          sentences[sid] = "";
        }
      }
    });
    return sentences.map(function(x) {
      return x.replace(/\s+/g, " ").trim();
    });
  }
  function spanishVoice() {
    if (!("speechSynthesis" in window)) return null;
    var vs = speechSynthesis.getVoices().filter(function(v) {
      return /^es/i.test(v.lang);
    });
    var pref = ["es-MX", "es-US", "es-419", "es-ES"];
    for (var i = 0; i < pref.length; i++) {
      var hit = vs.filter(function(v) {
        return v.lang.replace("_", "-") === pref[i];
      })[0];
      if (hit) return hit;
    }
    return vs[0] || null;
  }
  function initReader() {
    var slug = new URLSearchParams(location.search).get("a") || "";
    var box = $("[data-reader]");
    if (!/^[a-z0-9-]+$/.test(slug)) {
      location.replace("career.html?c=spanish");
      return;
    }
    getJson("/api/articles/" + slug).then(function(res) {
      var a = res.article;
      if (a.locked) {
        box.innerHTML = "";
        box.appendChild(memberGate("read.html?a=" + encodeURIComponent(slug)));
        return;
      }
      if (!a.bodyEs) {
        location.replace("article.html?a=" + encodeURIComponent(slug));
        return;
      }
      document.title = (a.titleEs || a.title) + " — Puente VA";
      box.innerHTML = "";
      var progress = el("div", { className: "rd-progress", "aria-hidden": "true" }, [el("span")]);
      var play = el("button", { type: "button", className: "btn btn-primary btn-sm rd-play" }, [t("Read aloud")]);
      var slow = el("button", { type: "button", className: "filter-pill rd-speed", "aria-pressed": "false" }, [t("Slower")]);
      var tools = el("div", { className: "rd-tools" }, [play, slow, el("span", { className: "small muted rd-hint" }, [t("Tap any word. Select several words to translate a phrase.")])]);
      var head = el("header", { className: "rd-head" }, [el("p", { className: "rd-meta" }, [levelBadge(a.level), a.topic ? el("span", { className: "small muted" }, [t(a.topic)]) : null]), el("h1", { className: "rd-title", lang: "es", "data-no-translate": "", text: a.titleEs || a.title }), a.titleEs ? el("p", { className: "rd-title-en muted", text: a.title }) : null]);
      var text = el("div", { className: "rd-text article-body", lang: "es", "data-no-translate": "" });
      text.appendChild(render(a.bodyEs, "es"));
      var english = el("details", { className: "rd-english" }, [el("summary", {}, [t("Show the English version")]), el("div", { className: "article-body", lang: "en", "data-no-translate": "" }, [render(a.body, "en")])]);
      var pop = el("div", { className: "rd-pop", role: "dialog", "aria-live": "polite", hidden: "" });
      var sheet = el("aside", { className: "rd-sheet", "aria-live": "polite", hidden: "" });
      var chip = el("button", { type: "button", className: "rd-chip", hidden: "" }, [t("Translate selection")]);
      box.appendChild(progress);
      box.appendChild(head);
      box.appendChild(tools);
      box.appendChild(text);
      box.appendChild(english);
      document.body.appendChild(pop);
      document.body.appendChild(sheet);
      document.body.appendChild(chip);
      function stickTools() {
        var h = document.querySelector(".site-header");
        tools.style.top = (h && getComputedStyle(h).position === "sticky" ? h.offsetHeight : 0) + "px";
      }
      stickTools();
      window.addEventListener("resize", stickTools);
      var sentences = wrapWords(text);
      var words = text.querySelectorAll(".rw");
      var current = null;
      function placeAbove(rect) {
        pop.hidden = false;
        var w = pop.offsetWidth, x = rect.left + rect.width / 2 - w / 2;
        x = Math.max(8, Math.min(x, document.documentElement.clientWidth - w - 8));
        var y = rect.top + window.scrollY - pop.offsetHeight - 10;
        if (y < window.scrollY + 8) y = rect.bottom + window.scrollY + 10;
        pop.style.left = x + "px";
        pop.style.top = y + "px";
      }
      function closePop() {
        pop.hidden = true;
        if (current) current.classList.remove("is-current");
        current = null;
      }
      function showLookup(rect, label, kind, textToLook, sentence) {
        pop.innerHTML = "";
        var out = el("p", { className: "rd-pop-tr" }, [el("span", { className: "muted", text: "…" })]);
        var say = el("button", { type: "button", className: "rd-icon-btn", "aria-label": t("Listen") }, ["🔊"]);
        say.addEventListener("click", function() {
          speakText(textToLook);
        });
        var row = el("div", { className: "rd-pop-actions" }, [say]);
        if (kind === "word") {
          var ex = el("button", { type: "button", className: "btn-link small" }, [t("Explain")]);
          ex.addEventListener("click", function() {
            explain(textToLook, sentence);
          });
          var se = el("button", { type: "button", className: "btn-link small" }, [t("Whole sentence")]);
          se.addEventListener("click", function() {
            translateSentence(sentence);
          });
          row.appendChild(ex);
          row.appendChild(se);
        }
        pop.appendChild(el("p", { className: "rd-pop-word", lang: "es", "data-no-translate": "", text: label }));
        pop.appendChild(out);
        pop.appendChild(row);
        placeAbove(rect);
        postJson("/api/read/lookup", { text: textToLook, sentence, kind }).then(function(r) {
          out.innerHTML = "";
          out.appendChild(el("span", { lang: "en", "data-no-translate": "", text: r.translation }));
          placeAbove(rect);
        }).catch(function(err) {
          out.innerHTML = "";
          out.appendChild(el("span", { className: "rd-err", text: err.message }));
        });
      }
      text.addEventListener("click", function(e) {
        var w = e.target.closest(".rw");
        if (!w) return;
        var sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim().indexOf(" ") > 0) return;
        stopReading();
        if (current) current.classList.remove("is-current");
        current = w;
        w.classList.add("is-current");
        var word = w.textContent;
        Array.prototype.forEach.call(words, function(x) {
          if (x.textContent.toLowerCase() === word.toLowerCase()) x.classList.add("is-looked");
        });
        showLookup(w.getBoundingClientRect(), word, "word", word, sentences[+w.getAttribute("data-s")] || word);
      });
      document.addEventListener("click", function(e) {
        if (!pop.hidden && !pop.contains(e.target) && !e.target.closest(".rw") && e.target !== chip) closePop();
      });
      document.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
          closePop();
          closeSheet();
        }
      });
      function checkSelection() {
        var sel = window.getSelection();
        var txt = sel && !sel.isCollapsed ? sel.toString().replace(/\s+/g, " ").trim() : "";
        if (!txt || txt.indexOf(" ") < 0 || txt.length > 300 || !text.contains(sel.anchorNode)) {
          chip.hidden = true;
          return;
        }
        var rect = sel.getRangeAt(0).getBoundingClientRect();
        chip.hidden = false;
        chip.style.left = Math.max(8, Math.min(rect.left + rect.width / 2 - chip.offsetWidth / 2, document.documentElement.clientWidth - chip.offsetWidth - 8)) + "px";
        chip.style.top = rect.bottom + window.scrollY + 8 + "px";
        chip.onclick = function() {
          chip.hidden = true;
          var first = sel.anchorNode && sel.anchorNode.parentNode && sel.anchorNode.parentNode.closest && sel.anchorNode.parentNode.closest(".rw");
          showLookup(rect, txt, "phrase", txt, first ? sentences[+first.getAttribute("data-s")] : txt);
          sel.removeAllRanges();
        };
      }
      document.addEventListener("selectionchange", function() {
        clearTimeout(checkSelection._t);
        checkSelection._t = setTimeout(checkSelection, 250);
      });
      function openSheet(title, nodes) {
        sheet.innerHTML = "";
        var close = el("button", { type: "button", className: "dialog-close rd-sheet-close", "aria-label": t("Close") }, ["×"]);
        close.addEventListener("click", closeSheet);
        sheet.appendChild(close);
        sheet.appendChild(el("p", { className: "rd-sheet-title", lang: "es", "data-no-translate": "", text: title }));
        nodes.forEach(function(n) {
          if (n) sheet.appendChild(n);
        });
        sheet.hidden = false;
        document.body.classList.add("has-rd-sheet");
      }
      function closeSheet() {
        sheet.hidden = true;
        document.body.classList.remove("has-rd-sheet");
      }
      function loading() {
        return el("p", { className: "muted", text: t("Thinking…") });
      }
      function explain(word, sentence) {
        closePop();
        openSheet(word, [loading()]);
        postJson("/api/read/explain", { word, sentence }).then(function(r) {
          var rows = [[t("Meaning here"), r.meaning, "en"], [t("Base form"), r.base, "es"], [t("Type"), [r.type, r.form].filter(Boolean).join(" · "), "en"]].filter(function(x) {
            return x[1];
          });
          openSheet(word, [el("dl", { className: "rd-explain" }, [].concat.apply([], rows.map(function(x) {
            return [el("dt", { text: x[0] }), el("dd", { lang: x[2], "data-no-translate": "", text: x[1] })];
          }))), r.note ? el("p", { className: "rd-note", lang: "en", "data-no-translate": "", text: r.note }) : null, r.example_es ? el("div", { className: "rd-example" }, [el("p", { className: "small muted", text: t("Example") }), el("p", { lang: "es", "data-no-translate": "" }, [r.example_es, " ", (function() {
            var b = el("button", { type: "button", className: "rd-icon-btn", "aria-label": t("Listen") }, ["🔊"]);
            b.addEventListener("click", function() {
              speakText(r.example_es);
            });
            return b;
          })()]), el("p", { className: "muted", lang: "en", "data-no-translate": "", text: r.example_en })]) : null, el("p", { className: "small muted rd-ai-note", text: t("Explanations are written by AI and can occasionally be wrong.") })]);
        }).catch(function(err) {
          openSheet(word, [el("p", { className: "rd-err", text: err.message })]);
        });
      }
      function translateSentence(sentence) {
        closePop();
        openSheet(sentence, [loading()]);
        postJson("/api/read/lookup", { text: sentence, kind: "sentence" }).then(function(r) {
          var say = el("button", { type: "button", className: "btn btn-secondary btn-sm" }, ["🔊 ", t("Listen")]);
          say.addEventListener("click", function() {
            speakText(sentence);
          });
          openSheet(sentence, [el("p", { className: "rd-sentence-en", lang: "en", "data-no-translate": "", text: r.translation }), say]);
        }).catch(function(err) {
          openSheet(sentence, [el("p", { className: "rd-err", text: err.message })]);
        });
      }
      var reading = false, idx = 0, rate = 1;
      function speakText(s) {
        var v = spanishVoice();
        if (!("speechSynthesis" in window)) return;
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(s);
        u.lang = v ? v.lang : "es-MX";
        if (v) u.voice = v;
        u.rate = rate;
        speechSynthesis.speak(u);
      }
      function mark(i) {
        Array.prototype.forEach.call(text.querySelectorAll(".rw.is-speaking"), function(x) {
          x.classList.remove("is-speaking");
        });
        var spans = text.querySelectorAll('.rw[data-s="' + i + '"]');
        Array.prototype.forEach.call(spans, function(x) {
          x.classList.add("is-speaking");
        });
        if (spans[0]) {
          var r = spans[0].getBoundingClientRect();
          if (r.top < 80 || r.bottom > window.innerHeight - 120) window.scrollTo({ top: window.scrollY + r.top - window.innerHeight / 3, behavior: "smooth" });
        }
      }
      function next() {
        while (idx < sentences.length && !sentences[idx]) idx++;
        if (!reading || idx >= sentences.length) {
          stopReading(idx >= sentences.length);
          return;
        }
        mark(idx);
        var v = spanishVoice();
        var u = new SpeechSynthesisUtterance(sentences[idx]);
        u.lang = v ? v.lang : "es-MX";
        if (v) u.voice = v;
        u.rate = rate;
        u.onend = function() {
          if (reading) {
            idx++;
            next();
          }
        };
        u.onerror = function() {
          stopReading();
        };
        speechSynthesis.speak(u);
      }
      function stopReading(finished) {
        if (!reading && !finished) return;
        reading = false;
        if ("speechSynthesis" in window) speechSynthesis.cancel();
        play.textContent = t(finished ? "Read again" : "Continue reading");
        if (finished) {
          idx = 0;
          mark(-1);
        }
      }
      play.addEventListener("click", function() {
        if (!("speechSynthesis" in window)) {
          play.disabled = true;
          return;
        }
        if (reading) {
          stopReading();
          return;
        }
        closePop();
        reading = true;
        play.textContent = t("Pause");
        speechSynthesis.cancel();
        next();
      });
      slow.addEventListener("click", function() {
        rate = rate === 1 ? 0.75 : 1;
        slow.setAttribute("aria-pressed", String(rate !== 1));
        slow.classList.toggle("is-active", rate !== 1);
        if (reading) {
          speechSynthesis.cancel();
          next();
        }
      });
      if (!("speechSynthesis" in window)) {
        play.hidden = true;
        slow.hidden = true;
      }
      function onScroll() {
        var r = text.getBoundingClientRect();
        var done = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height + window.innerHeight * 0.3)));
        progress.firstChild.style.width = Math.round(done * 100) + "%";
        saveProgress(slug, done >= 0.97 ? 100 : Math.round(done * 100));
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      window.addEventListener("pagehide", function() {
        if ("speechSynthesis" in window) speechSynthesis.cancel();
      });
    }).catch(function(err) {
      box.innerHTML = "";
      box.appendChild(el("h1", { text: t("Text not found") }));
      box.appendChild(el("p", { className: "muted", text: err.message }));
      box.appendChild(el("p", {}, [el("a", { href: "career.html?c=spanish", text: t("See all Spanish lessons") })]));
    });
  }
  var PROGRESS_KEY = "pv_read_progress", LATER_KEY = "pv_read_later";
  function store(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key) || "") || fallback;
    } catch (e) {
      return fallback;
    }
  }
  function keep(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
    }
  }
  function saveProgress(slug, pct) {
    var p = store(PROGRESS_KEY, {});
    if ((p[slug] || 0) >= pct) return;
    p[slug] = pct;
    keep(PROGRESS_KEY, p);
  }
  var TYPE_TILES = { story: ["Story", "#1f5c5a", "book"], dialogue: ["Conversation", "#2f6f9a", "chat"], vocab: ["Vocabulary", "#b8532e", "list"], phrases: ["Phrases", "#8a5a12", "chat"], emails: ["Emails", "#3f5a1c", "mail"], lesson: ["Lesson", "#4a5759", "list"] };
  function typeOf(a) {
    if (a.topic === "Reading practice") return "story";
    if (a.topic === "Conversations") return "dialogue";
    if (a.topic === "Construction vocabulary") return "vocab";
    if (a.topic === "Job-site phrases" || a.topic === "Pronunciation") return "phrases";
    if (a.topic === "Emails & messages") return "emails";
    return "lesson";
  }
  var LEVEL_ORDER = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };
  var COURSE_KEY = "pv_course_done";
  var COURSE_STEPS = { 1: { title: "Step 1 · First steps at work", level: "Beginner (A1)", intro: "Greet clients, introduce your team, talk about schedules, orders and project updates." }, 2: { title: "Step 2 · Verbs for work", level: "Elementary (A2)", intro: "Report what happened, how things used to work, what's done and when it will be ready." }, 3: { title: "Step 3 · Professional communication", level: "Intermediate (B1)", intro: "Emails, calls, design feedback, complaints and payments, the way professionals handle them." } };
  function isLesson(a) {
    return a.topic === "Course" && /^curso-\d-\d\d-/.test(a.slug);
  }
  function lessonInfo(a) {
    var m = a.slug.match(/^curso-(\d)-(\d\d)-/);
    return { step: +m[1], n: +m[2] };
  }
  function courseLessons(list) {
    return list.filter(isLesson).sort(function(x, y) {
      return x.slug < y.slug ? -1 : 1;
    });
  }
  function doneSet() {
    var d = store(COURSE_KEY, []);
    return Array.isArray(d) ? d : [];
  }
  function setDone(slug, on) {
    var d = doneSet().filter(function(x) {
      return x !== slug;
    });
    if (on) d.push(slug);
    keep(COURSE_KEY, d);
  }
  function courseBlock(lessons) {
    var done = doneSet();
    var finished = lessons.filter(function(a) {
      return done.indexOf(a.slug) >= 0;
    }).length;
    var next = lessons.filter(function(a) {
      return done.indexOf(a.slug) < 0;
    })[0];
    var pct = lessons.length ? Math.round(finished / lessons.length * 100) : 0;
    var head = el("div", { className: "course-head" }, [el("div", { className: "course-head-text" }, [el("p", { className: "eyebrow" }, [t("Free course")]), el("h2", {}, [t("Spanish for work")]), el("p", {}, [t("20 short lessons for remote work with Spanish-speaking clients: vocabulary with audio, real work dialogues, clear grammar and a quick test in every lesson.")]), el("div", { className: "course-progress" }, [el("span", { className: "course-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct), "aria-label": t("Course progress") }, [el("span", { style: "width:" + pct + "%" })]), el("span", { className: "small" }, [finished + " / " + lessons.length + " " + t("lessons done")])])]), next ? el("a", { className: "btn btn-primary", href: "article.html?a=" + encodeURIComponent(next.slug) }, [t(finished ? "Continue: lesson" : "Start lesson") + " " + lessonInfo(next).n + (lessonInfo(next).step > 1 ? " · " + t("Step") + " " + lessonInfo(next).step : "")]) : el("p", { className: "course-all-done" }, ["✓ " + t("You finished the whole course. ¡Felicidades!")])]);
    var box = el("section", { className: "course", "aria-label": t("Spanish for work course") }, [head]);
    [1, 2, 3].forEach(function(step) {
      var ls = lessons.filter(function(a) {
        return lessonInfo(a).step === step;
      });
      if (!ls.length) return;
      var meta = COURSE_STEPS[step];
      var stepDone = ls.filter(function(a) {
        return done.indexOf(a.slug) >= 0;
      }).length;
      var det = el("details", { className: "course-step" }, [el("summary", {}, [el("span", { className: "course-step-title" }, [t(meta.title)]), el("span", { className: "course-step-meta small" }, [t(meta.level) + " · " + ls.length + " " + t("lessons") + " · " + stepDone + " " + t("done")])]), el("p", { className: "small muted course-step-intro" }, [t(meta.intro)]), el("ol", { className: "course-lessons" }, ls.map(function(a) {
        var isDone = done.indexOf(a.slug) >= 0;
        return el("li", { className: "course-lesson" + (isDone ? " is-done" : "") + (next && next.slug === a.slug ? " is-next" : "") }, [el("a", { href: "article.html?a=" + encodeURIComponent(a.slug) }, [el("span", { className: "course-num", "aria-hidden": "true" }, [isDone ? "✓" : String(lessonInfo(a).n)]), el("span", { className: "course-lesson-body" }, [el("span", { className: "course-lesson-title" }, [el("span", { className: "visually-hidden" }, [t("Lesson") + " " + lessonInfo(a).n + ": "]), el("span", { lang: "es", "data-no-translate": "" }, [a.titleEs || a.title]), el("span", { className: "course-lesson-en" }, [" " + a.title])]), el("span", { className: "course-goals small" }, [t("You'll learn to:") + " " + String(a.summary || "").split("; ").join(" · ")]), isDone ? el("span", { className: "visually-hidden" }, [" (" + t("done") + ")"]) : null])])]);
      }))]);
      if (next && lessonInfo(next).step === step || !next && step === 1) det.open = true;
      box.appendChild(det);
    });
    return box;
  }
  function lessonNav(a, box) {
    getJson("/api/articles?section=spanish").then(function(res) {
      var lessons = courseLessons(res.articles);
      var i = lessons.map(function(x) {
        return x.slug;
      }).indexOf(a.slug);
      if (i < 0) return;
      var info = lessonInfo(a), inStep = lessons.filter(function(x) {
        return lessonInfo(x).step === info.step;
      }).length;
      var band = box.querySelector(".article-band");
      if (band) band.insertBefore(el("p", { className: "course-where" }, [el("a", { href: "career.html?c=spanish" }, [t("Spanish for work")]), " · " + t(COURSE_STEPS[info.step].title.split(" · ")[0]) + " · " + t("Lesson") + " " + info.n + " " + t("of") + " " + inStep]), band.firstChild);
      var prev = lessons[i - 1], next = lessons[i + 1];
      var doneBtn = el("button", { type: "button", className: "btn btn-secondary course-done-btn" });
      function paint() {
        var on = doneSet().indexOf(a.slug) >= 0;
        doneBtn.textContent = on ? "✓ " + t("Lesson done") : t("Mark lesson as done");
        doneBtn.setAttribute("aria-pressed", String(on));
        doneBtn.classList.toggle("is-on", on);
      }
      doneBtn.addEventListener("click", function() {
        setDone(a.slug, doneSet().indexOf(a.slug) < 0);
        paint();
      });
      paint();
      var nextLink = next ? el("a", { className: "btn btn-primary", href: "article.html?a=" + encodeURIComponent(next.slug) }, [t("Next lesson") + " →"]) : null;
      if (nextLink) nextLink.addEventListener("click", function() {
        setDone(a.slug, true);
      });
      var nav = el("nav", { className: "course-nav", "aria-label": t("Course lessons") }, [doneBtn, el("div", { className: "course-nav-links" }, [prev ? el("a", { className: "btn-link", href: "article.html?a=" + encodeURIComponent(prev.slug) }, ["← " + t("Previous lesson")]) : null, el("a", { className: "btn-link", href: "career.html?c=spanish" }, [t("All lessons")]), nextLink])]);
      var body = box.querySelector(".article-body");
      if (body) body.parentNode.insertBefore(nav, body.nextSibling);
    }).catch(function() {
    });
  }
  function initSpanishLibrary() {
    ["[data-showcase]", "[data-list-heading]", "[data-topics]", "[data-articles]", "[data-articles-empty]", ".lib-search"].forEach(function(s) {
      var n = $(s);
      if (n) n.hidden = true;
    });
    var tabs = $("[data-lib-tabs]");
    var root = el("section", { className: "sl", "aria-label": t("Spanish reading library") });
    tabs.parentNode.insertBefore(root, tabs.nextSibling);
    var params = new URLSearchParams(location.search);
    var state = { q: "", sort: "new", level: params.get("level") || "", type: "", length: "", later: false, hideDone: false, texts: [] };
    var search = el("input", { type: "search", placeholder: t("Search texts by title"), autocomplete: "off", "aria-label": t("Search texts by title") });
    var sort = el("select", { "aria-label": t("Sort") }, [["new", "Newest"], ["easy", "Easiest first"], ["hard", "Hardest first"], ["short", "Shortest first"]].map(function(o) {
      return el("option", { value: o[0] }, [t(o[1])]);
    }));
    var filterBtn = el("button", { type: "button", className: "filter-pill sl-filter-btn", "aria-expanded": "false" }, [t("Filters")]);
    var panel = el("div", { className: "sl-panel", hidden: "" });
    var count = el("p", { className: "small muted sl-count", "aria-live": "polite" });
    var cont = el("section", { className: "sl-continue", hidden: "" }, [el("h2", { className: "lib-heading" }, [t("Continue reading")]), el("ul", { className: "sl-list" })]);
    var list = el("ul", { className: "sl-list" });
    var empty = el("p", { className: "muted sl-empty", hidden: "" }, [t("No texts match. Try another level or clear the filters.")]);
    root.appendChild(el("div", { className: "sl-bar" }, [el("label", { className: "lib-search-box sl-search" }, [search]), sort, filterBtn]));
    root.appendChild(panel);
    root.appendChild(cont);
    root.appendChild(el("div", { className: "sl-head" }, [el("h2", { className: "lib-heading" }, [t("All texts")]), count]));
    root.appendChild(list);
    root.appendChild(empty);
    function chips(label, key, options) {
      var row2 = el("div", { className: "sl-chips", role: "group", "aria-label": t(label) }, [el("span", { className: "sl-chips-label small" }, [t(label)])]);
      options.forEach(function(o) {
        var b = el("button", { type: "button", className: "filter-pill", "data-k": key, "data-v": o[0] }, [o[1]]);
        b.addEventListener("click", function() {
          state[key] = o[0];
          draw();
        });
        row2.appendChild(b);
      });
      return row2;
    }
    panel.appendChild(chips("Level", "level", [["", t("All")]].concat(["A1", "A2", "B1", "B2", "C1"].map(function(l) {
      return [l, l + " " + t(LEVELS[l])];
    }))));
    panel.appendChild(chips("Type", "type", [["", t("All")], ["dialogue", t("Conversations")], ["story", t("Stories")], ["lesson", t("Lessons")]]));
    panel.appendChild(chips("Length", "length", [["", t("Any")], ["short", t("Short (under 250 words)")], ["medium", t("Medium (250–600)")], ["long", t("Long (600+)")]]));
    var toggles = el("div", { className: "sl-chips" });
    [["later", "Read later only"], ["hideDone", "Hide finished"]].forEach(function(o) {
      var b = el("button", { type: "button", className: "filter-pill", "data-toggle": o[0] }, [t(o[1])]);
      b.addEventListener("click", function() {
        state[o[0]] = !state[o[0]];
        draw();
      });
      toggles.appendChild(b);
    });
    panel.appendChild(toggles);
    var clear = el("button", { type: "button", className: "btn-link small" }, [t("Clear filters")]);
    clear.addEventListener("click", function() {
      state.level = state.type = state.length = "";
      state.later = state.hideDone = false;
      state.q = "";
      search.value = "";
      draw();
    });
    panel.appendChild(clear);
    filterBtn.addEventListener("click", function() {
      panel.hidden = !panel.hidden;
      filterBtn.setAttribute("aria-expanded", String(!panel.hidden));
      filterBtn.classList.toggle("is-active", !panel.hidden);
    });
    if (state.level) {
      panel.hidden = false;
      filterBtn.setAttribute("aria-expanded", "true");
    }
    var timer;
    search.addEventListener("input", function() {
      clearTimeout(timer);
      timer = setTimeout(function() {
        state.q = search.value;
        draw();
      }, 150);
    });
    sort.addEventListener("change", function() {
      state.sort = sort.value;
      draw();
    });
    getJson("/api/articles?section=spanish").then(function(res) {
      var lessons = courseLessons(res.articles);
      if (lessons.length) root.parentNode.insertBefore(courseBlock(lessons), root);
      state.texts = res.articles.filter(function(a) {
        return !isLesson(a) && (a.wordsEs > 0 || a.level);
      });
      state.texts.forEach(function(a) {
        a._hay = fold([a.title, a.titleEs, a.summary, a.summaryEs].join(" "));
        a._type = typeOf(a);
      });
      draw();
    }).catch(function(err) {
      list.innerHTML = "";
      list.appendChild(el("li", { className: "muted", text: err.message }));
    });
    function row(a, progress, later) {
      var tile = TYPE_TILES[a._type];
      var href = (a.wordsEs ? "read.html?a=" : "article.html?a=") + encodeURIComponent(a.slug);
      var mins = Math.max(1, Math.round((a.wordsEs || 0) / 120));
      var meta = [a.level ? a.level + " · " + t(LEVELS[a.level]) : null, a.wordsEs ? a.wordsEs + " " + t("words") : null, mins + " " + t("min")].filter(Boolean).join(" · ");
      var mark = el("button", { type: "button", className: "sl-later" + (later ? " is-on" : ""), "aria-pressed": String(!!later), "aria-label": t(later ? "Remove from Read later" : "Read later") }, [el("span", { "aria-hidden": "true" }, [later ? "★" : "☆"]), el("span", { className: "sl-later-text" }, [t(later ? "Saved" : "Read later")])]);
      mark.addEventListener("click", function(e) {
        e.preventDefault();
        var l = store(LATER_KEY, []);
        var i = l.indexOf(a.slug);
        if (i >= 0) l.splice(i, 1);
        else l.unshift(a.slug);
        keep(LATER_KEY, l.slice(0, 200));
        draw();
      });
      return el("li", { className: "sl-row" }, [el("a", { className: "sl-link", href }, [el("span", { className: "sl-tile", style: "--tile:" + tile[1], "aria-hidden": "true" }, [icon(tile[2], 22), el("span", {}, [t(tile[0])])]), el("span", { className: "sl-body" }, [el("span", { className: "sl-title", lang: a.titleEs ? "es" : "en", "data-no-translate": "" }, [a.titleEs || a.title]), a.titleEs ? el("span", { className: "sl-sub small muted" }, [a.title]) : null, el("span", { className: "sl-meta small" }, [meta]), progress >= 100 ? el("span", { className: "sl-done small" }, ["✓ " + t("Finished")]) : el("span", { className: "sl-bar-track", "aria-label": progress ? t("Read") + " " + progress + "%" : null }, [el("span", { style: "width:" + (progress || 0) + "%" })])])]), mark]);
    }
    function draw() {
      var prog = store(PROGRESS_KEY, {}), later = store(LATER_KEY, []);
      Array.prototype.forEach.call(panel.querySelectorAll("[data-k]"), function(b) {
        var on = state[b.getAttribute("data-k")] === b.getAttribute("data-v");
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-toggle]"), function(b) {
        var on = !!state[b.getAttribute("data-toggle")];
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      var active = [state.level, state.type, state.length].filter(Boolean).length + (state.later ? 1 : 0) + (state.hideDone ? 1 : 0);
      filterBtn.textContent = t("Filters") + (active ? " (" + active + ")" : "");
      var words = fold(state.q).split(/\s+/).filter(Boolean);
      var out = state.texts.filter(function(a) {
        if (state.level && a.level !== state.level) return false;
        if (state.type === "story" && a._type !== "story") return false;
        if (state.type === "dialogue" && a._type !== "dialogue") return false;
        if (state.type === "lesson" && (a._type === "story" || a._type === "dialogue")) return false;
        var w = a.wordsEs || 0;
        if (state.length === "short" && w >= 250) return false;
        if (state.length === "medium" && (w < 250 || w > 600)) return false;
        if (state.length === "long" && w <= 600) return false;
        if (state.later && later.indexOf(a.slug) < 0) return false;
        if (state.hideDone && prog[a.slug] >= 100) return false;
        return words.every(function(x) {
          return a._hay.indexOf(x) >= 0;
        });
      });
      var lv = function(a) {
        return LEVEL_ORDER[a.level] || 2.5;
      };
      out.sort(function(x, y) {
        if (state.sort === "easy") return lv(x) - lv(y) || x.wordsEs - y.wordsEs;
        if (state.sort === "hard") return lv(y) - lv(x) || y.wordsEs - x.wordsEs;
        if (state.sort === "short") return x.wordsEs - y.wordsEs;
        return String(y.publishedAt || "").localeCompare(String(x.publishedAt || ""));
      });
      list.innerHTML = "";
      out.forEach(function(a) {
        list.appendChild(row(a, prog[a.slug] || 0, later.indexOf(a.slug) >= 0));
      });
      count.textContent = out.length === 1 ? t("1 text") : out.length + " " + t("texts");
      empty.hidden = out.length > 0;
      var started = state.texts.filter(function(a) {
        return prog[a.slug] > 3 && prog[a.slug] < 100;
      }).sort(function(x, y) {
        return prog[y.slug] - prog[x.slug];
      }).slice(0, 3);
      cont.hidden = !started.length || active > 0 || !!state.q;
      var cl = cont.querySelector(".sl-list");
      cl.innerHTML = "";
      started.forEach(function(a) {
        cl.appendChild(row(a, prog[a.slug], later.indexOf(a.slug) >= 0));
      });
    }
  }
  var page = document.body.getAttribute("data-page");
  if (page === "library") initLibrary(document.body.getAttribute("data-library"));
  if (page === "article") initArticle();
  if (page === "reader") initReader();
})();
