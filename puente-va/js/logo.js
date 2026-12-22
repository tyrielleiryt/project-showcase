(function() {
  "use strict";
  var OUT = 320;
  var PAD = 0.1;
  var t = function(s) {
    return window.PVLang ? window.PVLang.t(s) : s;
  };
  function initials(name) {
    var w = String(name || "").trim().split(/\s+/).filter(Boolean);
    return ((w[0] || "?")[0] + (w[1] ? w[1][0] : "")).toUpperCase();
  }
  function setup(field) {
    if (field.getAttribute("data-logo-ready")) return;
    field.setAttribute("data-logo-ready", "1");
    var input = field.querySelector("[data-logo-input]");
    var preview = field.querySelector("[data-logo-preview]");
    var data = field.querySelector("[data-logo-data]");
    var error = field.querySelector("[data-logo-error]");
    var form = field.closest("form");
    function showError(msg) {
      if (error) {
        error.textContent = msg ? t(msg) : "";
        error.classList.toggle("is-visible", !!msg);
      }
      field.classList.toggle("has-error", !!msg);
    }
    function show(src) {
      preview.innerHTML = "";
      if (src) {
        var img = document.createElement("img");
        img.src = src;
        img.alt = "";
        preview.appendChild(img);
        preview.classList.add("has-logo");
      } else {
        var nameField = form && (form.elements.company_name || form.elements.business_name);
        preview.textContent = initials(nameField && nameField.value);
        preview.classList.remove("has-logo");
      }
    }
    show(field.getAttribute("data-current") || "");
    var pick = field.querySelector(".logo-pick-btn");
    if (pick) pick.addEventListener("keydown", function(e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        input.click();
      }
    });
    input.addEventListener("change", function() {
      var file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      if (!/^image\/(png|jpe?g|webp|svg\+xml|gif)$/.test(file.type)) {
        showError("Choose a PNG, JPG, WebP or SVG image.");
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        showError("That file is over 8 MB. Choose a smaller one.");
        return;
      }
      var reader = new FileReader();
      reader.onload = function() {
        var img = new Image();
        img.onload = function() {
          var w = img.naturalWidth || OUT, h = img.naturalHeight || OUT;
          var c = document.createElement("canvas");
          c.width = OUT;
          c.height = OUT;
          var g = c.getContext("2d");
          g.fillStyle = "#fff";
          g.fillRect(0, 0, OUT, OUT);
          var box = OUT * (1 - 2 * PAD), s = Math.min(box / w, box / h);
          var dw = w * s, dh = h * s;
          g.imageSmoothingQuality = "high";
          g.drawImage(img, (OUT - dw) / 2, (OUT - dh) / 2, dw, dh);
          var url = c.toDataURL("image/jpeg", 0.9);
          data.value = url;
          show(url);
          showError("");
          field.dispatchEvent(new CustomEvent("pv-logo-change", { bubbles: true }));
        };
        img.onerror = function() {
          showError("That image couldn't be read. Try another file.");
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    var nf = form && (form.elements.company_name || form.elements.business_name);
    if (nf) nf.addEventListener("input", function() {
      if (!data.value && !field.getAttribute("data-current")) show("");
    });
    if (form && field.hasAttribute("data-required")) {
      form.addEventListener("submit", function(e) {
        if (data.value || field.getAttribute("data-current")) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        showError("Add your company logo. It shows on your job posts.");
        var b = field.querySelector(".logo-pick-btn");
        if (b) b.focus();
        field.scrollIntoView({ behavior: "smooth", block: "center" });
      }, true);
    }
    field.pvLogoSaved = function(url) {
      data.value = "";
      if (url) field.setAttribute("data-current", url);
      show(url || field.getAttribute("data-current") || "");
    };
  }
  window.PVLogo = { init: function(root) {
    (root || document).querySelectorAll("[data-logo-field]").forEach(setup);
  }, initials };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function() {
    window.PVLogo.init();
  });
  else window.PVLogo.init();
})();
