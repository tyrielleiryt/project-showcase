(function() {
  "use strict";
  var field = document.querySelector("[data-photo-field]");
  if (!field) return;
  var OUT = 400;
  var MIN_SIDE = 300;
  var input = field.querySelector("[data-photo-input]");
  var preview = field.querySelector("[data-photo-preview]");
  var status = field.querySelector("[data-photo-status]");
  var removeBtn = field.querySelector("[data-photo-remove]");
  var errorBox = field.querySelector("[data-photo-error]");
  var dataInput = field.querySelector("[data-photo-data]");
  var actionInput = field.querySelector("[data-photo-action]");
  var cropper = field.querySelector("[data-photo-cropper]");
  var frame = field.querySelector("[data-crop-frame]");
  var img = field.querySelector("[data-crop-img]");
  var zoom = field.querySelector("[data-crop-zoom]");
  var hasSaved = false;
  var t = function(s) {
    return window.PVLang ? window.PVLang.t(s) : s;
  };
  function setError(message) {
    errorBox.textContent = message ? t(message) : "";
    errorBox.classList.toggle("is-visible", !!message);
  }
  function setStatus(message, kind) {
    status.textContent = message;
    status.className = "small photo-status" + (kind ? " is-" + kind : "");
  }
  function showPreview(src) {
    preview.innerHTML = "";
    if (src) {
      var im = document.createElement("img");
      im.src = src;
      im.alt = "";
      preview.appendChild(im);
    } else {
      var span = document.createElement("span");
      span.textContent = "No photo yet";
      preview.appendChild(span);
    }
    preview.classList.toggle("has-photo", !!src);
    removeBtn.hidden = !src;
  }
  fetch("/api/worker/profile", { credentials: "same-origin" }).then(function(r) {
    return r.ok ? r.json() : null;
  }).then(function(res) {
    var p = res && res.photo;
    if (!p || dataInput.value) return;
    hasSaved = true;
    showPreview(p.url);
    if (p.status === "approved") setStatus("Approved. Clients can see this photo.", "ok");
    else if (p.status === "rejected") setStatus("Not approved: " + p.reason + " Please choose another photo.", "bad");
    else setStatus("Photo received. We'll check it before clients see it.", "");
  }).catch(function() {
  });
  removeBtn.addEventListener("click", function() {
    dataInput.value = "";
    actionInput.value = hasSaved ? "remove" : "";
    showPreview(null);
    setStatus(hasSaved ? "Your photo will be removed when you save your profile." : "", "");
    setError("");
  });
  var state = { w: 0, h: 0, base: 1, scale: 1, x: 0, y: 0, size: 0 };
  function clamp() {
    var s = state.size;
    state.x = Math.min(0, Math.max(s - state.w * state.scale, state.x));
    state.y = Math.min(0, Math.max(s - state.h * state.scale, state.y));
  }
  function draw() {
    clamp();
    img.style.transform = "translate(" + state.x + "px," + state.y + "px) scale(" + state.scale + ")";
  }
  function setZoom(z) {
    var s = state.size;
    var cx = (s / 2 - state.x) / state.scale;
    var cy = (s / 2 - state.y) / state.scale;
    state.scale = state.base * z;
    state.x = s / 2 - cx * state.scale;
    state.y = s / 2 - cy * state.scale;
    draw();
  }
  input.addEventListener("change", function() {
    var file = input.files && input.files[0];
    input.value = "";
    setError("");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Choose a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("That photo is too large. Choose one under 15 MB.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function() {
      img.onload = function() {
        state.w = img.naturalWidth;
        state.h = img.naturalHeight;
        if (Math.min(state.w, state.h) < MIN_SIDE) {
          setError("That photo is too small. Use one at least 400 × 400 pixels.");
          return;
        }
        cropper.hidden = false;
        state.size = frame.clientWidth;
        state.base = state.size / Math.min(state.w, state.h);
        state.scale = state.base;
        state.x = (state.size - state.w * state.scale) / 2;
        state.y = (state.size - state.h * state.scale) / 3;
        img.style.width = state.w + "px";
        img.style.height = state.h + "px";
        zoom.value = "1";
        draw();
        frame.focus();
      };
      img.src = reader.result;
    };
    reader.onerror = function() {
      setError("That photo couldn't be read. Try another one.");
    };
    reader.readAsDataURL(file);
  });
  zoom.addEventListener("input", function() {
    setZoom(Number(zoom.value));
  });
  var drag = null;
  frame.addEventListener("pointerdown", function(e) {
    drag = { id: e.pointerId, x: e.clientX - state.x, y: e.clientY - state.y };
    frame.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  frame.addEventListener("pointermove", function(e) {
    if (!drag || drag.id !== e.pointerId) return;
    state.x = e.clientX - drag.x;
    state.y = e.clientY - drag.y;
    draw();
  });
  function endDrag() {
    drag = null;
  }
  frame.addEventListener("pointerup", endDrag);
  frame.addEventListener("pointercancel", endDrag);
  frame.addEventListener("keydown", function(e) {
    var step = e.shiftKey ? 20 : 6;
    var moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (!moves[e.key]) return;
    state.x += moves[e.key][0];
    state.y += moves[e.key][1];
    draw();
    e.preventDefault();
  });
  field.querySelector("[data-crop-cancel]").addEventListener("click", function() {
    cropper.hidden = true;
  });
  field.querySelector("[data-crop-use]").addEventListener("click", function() {
    var canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = OUT;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, OUT, OUT);
    var side = state.size / state.scale;
    ctx.drawImage(img, -state.x / state.scale, -state.y / state.scale, side, side, 0, 0, OUT, OUT);
    var url = canvas.toDataURL("image/jpeg", 0.86);
    if (url.length > 25e4) url = canvas.toDataURL("image/jpeg", 0.72);
    dataInput.value = url;
    actionInput.value = "";
    cropper.hidden = true;
    showPreview(url);
    setStatus("New photo ready. It's uploaded when you save your profile, then we check it before clients see it.", "");
  });
})();
