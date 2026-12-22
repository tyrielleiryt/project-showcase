(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var CATS = [];
  var TERMS = "Any change to the scope is done only by a written change order signed by both parties, with its price and time.\nThe owner provides access to the site, water and power during working hours.\nDelays caused by weather, owner changes or hidden conditions extend the schedule.\nLate payments may carry a service charge of 1.5% per month.\nThe contractor keeps general liability and workers' compensation insurance and provides certificates on request.\nThe contractor obtains the permits listed in the scope; the owner pays permit fees unless included above.\nThe job site is cleaned daily and at completion.";
  var LETTER = "Thank you for the opportunity to propose on {project}. We have reviewed the plans and the site, and this proposal sets out the scope, schedule and price for the work.\n\n{company} has delivered projects like this one on time and on budget. We stand behind our work with the warranty described in this proposal, and a single point of contact will keep you informed from start to finish.\n\nPlease review the proposal and let us know if you have any questions. We look forward to working with you.";
  var TEMPLATES = { general: { name: "General construction", form: true, color: "#1f5f5b", title: "PROPOSAL" }, commercial: { name: "Commercial construction", color: "#2d3a8c", title: "COMMERCIAL CONSTRUCTION PROPOSAL", art: "grid", sections: [{ k: "letter" }, { k: "scope", title: "Project scope" }, { k: "about", title: "About our company" }, { k: "table", id: "schedule", title: "Project schedule" }, { k: "table", id: "examples", title: "Project examples" }, { k: "table", id: "roles", title: "Roles and responsibilities" }, { k: "materials", title: "Material overview" }, { k: "labor", title: "Labor overview" }, { k: "estimate", title: "Estimate" }, { k: "terms", title: "Terms and conditions" }, { k: "exclusions", title: "Exclusions" }, { k: "table", id: "references", title: "References" }, { k: "accept", title: "Acceptance" }], exclusions: "Vehicle liability beyond our own fleet\nDamage caused by others\nIndemnification beyond the terms of the contract\nTesting, abatement or removal of hazardous materials\nArchitectural and engineering services\nUtility company fees and connections" }, residential: { name: "Residential construction", color: "#2e6b4f", title: "RESIDENTIAL CONSTRUCTION PROPOSAL", art: "house", sections: [{ k: "letter" }, { k: "scope", title: "Project scope" }, { k: "table", id: "selections", title: "Selections and allowances" }, { k: "table", id: "schedule", title: "Project schedule" }, { k: "about", title: "About us" }, { k: "materials", title: "Material overview" }, { k: "labor", title: "Labor overview" }, { k: "estimate", title: "Estimate" }, { k: "text", id: "warranty", title: "Warranty" }, { k: "terms", title: "Terms and conditions" }, { k: "exclusions", title: "Exclusions" }, { k: "table", id: "references", title: "References" }, { k: "accept", title: "Acceptance" }], exclusions: "Furniture, window coverings and appliances not listed\nLandscaping and fencing unless listed\nRepairs to hidden conditions found during work (priced as a change order)\nArchitectural and engineering drawings\nUtility company fees and connections" }, roofing: { name: "Roofing", color: "#a33a1f", title: "ROOFING PROPOSAL", art: "roof", sections: [{ k: "letter" }, { k: "text", id: "evaluation", title: "Roof evaluation" }, { k: "scope", title: "Scope of work" }, { k: "text", id: "specs", title: "Specifications" }, { k: "materials", title: "Product overview" }, { k: "labor", title: "Labor overview" }, { k: "estimate", title: "Estimate" }, { k: "text", id: "warranty", title: "Warranty" }, { k: "terms", title: "Terms and conditions" }, { k: "exclusions", title: "Exclusions" }, { k: "table", id: "references", title: "References" }, { k: "accept", title: "Acceptance" }], exclusions: "Replacement of rotten decking beyond the allowance (priced per sheet)\nStructural repairs to rafters or trusses\nGutter work unless listed\nInterior repairs from past leaks\nSolar panel removal and reinstallation" }, concrete: { name: "Concrete", color: "#5a6470", title: "CONCRETE PROPOSAL", art: "slab", sections: [{ k: "letter" }, { k: "text", id: "site", title: "Site conditions" }, { k: "scope", title: "Scope of work" }, { k: "text", id: "specs", title: "Concrete specifications" }, { k: "table", id: "schedule", title: "Pour schedule" }, { k: "materials", title: "Material overview" }, { k: "labor", title: "Labor overview" }, { k: "estimate", title: "Estimate" }, { k: "text", id: "warranty", title: "Warranty" }, { k: "terms", title: "Terms and conditions" }, { k: "exclusions", title: "Exclusions" }, { k: "accept", title: "Acceptance" }], exclusions: "Soil testing, compaction testing and engineering\nRock excavation or removal of buried debris\nPumping if the truck can't reach the pour (priced if needed)\nSealers, stains or decorative finishes unless listed\nCracks from settlement or loads beyond the design" }, lease: { name: "Equipment lease", color: "#b5741a", title: "EQUIPMENT LEASE PROPOSAL", art: "gear", lease: true, sections: [{ k: "letter" }, { k: "equipment", title: "Equipment and rates" }, { k: "text", id: "leaseterm", title: "Lease term, delivery and pickup" }, { k: "text", id: "operator", title: "Operation, fuel and maintenance" }, { k: "text", id: "insurance", title: "Insurance, damage and deposit" }, { k: "about", title: "About our company" }, { k: "terms", title: "Terms and conditions" }, { k: "accept", title: "Acceptance" }], exclusions: "" } };
  var TEXTS = { evaluation: "Current roof: [type, age, layers].\n- Condition of shingles or membrane: [notes]\n- Decking: [soft spots, rot]\n- Flashing, vents and penetrations: [notes]\n- Gutters and drainage: [notes]\nPhotos of the current conditions are available on request.", specs: "- Work follows the manufacturer's installation instructions and local building code\n- Daily: weather check, tarps at the end of each day, magnetic sweep for nails\n- Debris hauled away; landscaping protected", warranty: "Workmanship is warranted for [2] years from completion. Materials carry the manufacturer's warranty, registered in the owner's name. The warranty doesn't cover damage from storms, other trades or lack of maintenance.", site: "Access for trucks: [notes]\nGrade and drainage: [notes]\nExisting concrete to remove: [notes]\nUtilities marked before digging (811).", leaseterm: "Lease starts on the delivery date and ends when the equipment is picked up. Minimum rental: [1 day].\n- Delivery and pickup to the job site are included unless listed separately\n- The lessee makes the equipment available for pickup, clean and fueled", operator: "- Equipment is leased [without / with] an operator\n- The lessee supplies fuel and daily checks (fluids, grease)\n- The lessor handles scheduled maintenance and repairs from normal wear", insurance: "- The lessee keeps the equipment insured against loss and damage while on site and names the lessor as loss payee\n- Damage beyond normal wear is charged at repair cost\n- A refundable deposit of [amount] is due before delivery" };
  var TABLES = { schedule: { cols: [["item", "Milestone"], ["start", "Start date", "date"], ["end", "End date", "date"]], rows: [{ item: "Mobilization and site prep" }, { item: "Main work" }, { item: "Punch list and final cleanup" }] }, examples: { cols: [["name", "Project"], ["desc", "Description"], ["owner", "Owner"], ["time", "Duration"], ["cost", "Cost"]], rows: [{}, {}] }, roles: { cols: [["name", "Name"], ["title", "Title"], ["resp", "Responsibilities"]], rows: [{ title: "Project manager", resp: "Schedule, budget and the owner's point of contact" }, { title: "Superintendent", resp: "Daily site work, safety and quality" }] }, references: { cols: [["client", "Client"], ["contact", "Contact person"], ["phone", "Phone"]], rows: [{}, {}, {}] }, selections: { cols: [["item", "Item"], ["choice", "Selection"], ["allow", "Allowance ($)", "number"]], rows: [{ item: "Flooring" }, { item: "Cabinets and countertops" }, { item: "Plumbing fixtures" }, { item: "Light fixtures" }] }, equipment: { cols: [["item", "Equipment"], ["model", "Model / serial"], ["qty", "Qty", "number"], ["rate", "Rate ($)", "number"], ["per", "Per", ["day", "week", "month"]], ["periods", "Periods", "number"]], rows: [{ item: "Mini excavator", qty: 1, rate: 0, per: "week", periods: 1 }] } };
  var LOOK = { fonts: [["", "Arial (default)"], ["Verdana,Geneva,sans-serif", "Verdana"], ["Tahoma,Geneva,sans-serif", "Tahoma"], ["'Trebuchet MS',Helvetica,sans-serif", "Trebuchet MS"], ["Georgia,'Times New Roman',serif", "Georgia"], ["'Times New Roman',Times,serif", "Times New Roman"], ["'Palatino Linotype',Palatino,'Book Antiqua',serif", "Palatino"]], sizes: [["0.92", "Small"], ["", "Normal"], ["1.08", "Large"], ["1.16", "Extra large"]], spacing: [["1.3", "Tight"], ["", "Normal"], ["1.65", "Relaxed"]], margins: [["28px 30px", "Narrow"], ["", "Normal"], ["52px 58px", "Wide"]] };
  function tpl(pr) {
    return TEMPLATES[pr.template] || TEMPLATES.general;
  }
  function isOn(pr, key) {
    return !(pr.off && pr.off[key]);
  }
  function secKey(s) {
    return s.id || s.k;
  }
  function textOf(pr, id) {
    return pr.texts && pr.texts[id] !== void 0 ? pr.texts[id] : TEXTS[id] || "";
  }
  function rowsOf(pr, id) {
    if (!pr.tables) pr.tables = {};
    if (!pr.tables[id]) pr.tables[id] = JSON.parse(JSON.stringify(TABLES[id].rows));
    return pr.tables[id];
  }
  function addDays(iso, n) {
    var dt = /* @__PURE__ */ new Date((iso || TK.today()) + "T12:00:00");
    dt.setDate(dt.getDate() + (TK.num(n) || 0));
    return dt.toISOString().slice(0, 10);
  }
  function longDate(iso) {
    if (!iso) return "";
    var dt = /* @__PURE__ */ new Date(iso + "T12:00:00");
    return isNaN(dt) ? iso : dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }
  function lines(s) {
    return String(s || "").split("\n").map(function(x) {
      return x.trim();
    }).filter(Boolean);
  }
  function richText(s) {
    var out = [], list = null;
    String(s || "").split("\n").forEach(function(ln) {
      var t = ln.trim();
      if (/^[-•*]\s+/.test(t)) {
        if (!list) {
          list = h("ul");
          out.push(list);
        }
        list.appendChild(h("li", { text: t.replace(/^[-•*]\s+/, "") }));
        return;
      }
      list = null;
      if (t) out.push(h("p", { text: t }));
    });
    return out;
  }
  function pickImage(maxW, maxH, done) {
    var inp = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/svg+xml" });
    inp.addEventListener("change", function() {
      var f = inp.files && inp.files[0];
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) {
        TK.toast(T("That image is too big. Use one under 8 MB."), "error");
        return;
      }
      var reader = new FileReader(), img = new Image();
      reader.onload = function() {
        img.src = reader.result;
      };
      reader.onerror = function() {
        TK.toast(T("Couldn't read that image. Try a PNG or JPG."), "error");
      };
      img.onload = function() {
        var w = img.naturalWidth || maxW, hh = img.naturalHeight || maxH, s = Math.min(1, maxW / w, maxH / hh);
        var cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(w * s));
        cv.height = Math.max(1, Math.round(hh * s));
        var cx = cv.getContext("2d");
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        var out = cv.toDataURL("image/png");
        if (out.length > 9e4) {
          cx.globalCompositeOperation = "destination-over";
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, cv.width, cv.height);
          out = cv.toDataURL("image/jpeg", 0.85);
        }
        if (out.length > 16e4) {
          TK.toast(T("That image is too detailed to save. Try a simpler or smaller one."), "error");
          return;
        }
        done(out);
      };
      img.onerror = function() {
        TK.toast(T("Couldn't read that image. Try a PNG or JPG."), "error");
      };
      reader.readAsDataURL(f);
    });
    inp.click();
  }
  function art(kind, color) {
    var s = "", c = color;
    if (kind === "grid") {
      for (var i = 0; i < 8; i++) {
        var x = 20 + i * 30, top = 150 - i * 18;
        s += "<line x1='" + x + "' y1='" + top + "' x2='" + x + "' y2='300' stroke='" + c + "' stroke-opacity='" + (0.35 + i * 0.08) + "' stroke-width='2'/>";
      }
      for (var j = 0; j < 6; j++) {
        var y = 170 + j * 26;
        s += "<line x1='20' y1='" + y + "' x2='230' y2='" + y + "' stroke='" + c + "' stroke-opacity='.35' stroke-width='2'/>";
      }
    } else if (kind === "roof") {
      s = "<path d='M10 250 L130 120 L250 250' fill='none' stroke='" + c + "' stroke-width='16' stroke-linejoin='round'/><path d='M40 268 L130 170 L220 268' fill='none' stroke='" + c + "' stroke-opacity='.55' stroke-width='10' stroke-linejoin='round'/><path d='M58 214 H202 M130 128 V214 M90 214 L130 170 L170 214' fill='none' stroke='" + c + "' stroke-opacity='.8' stroke-width='6'/>";
    } else if (kind === "house") {
      s = "<path d='M30 160 L130 80 L230 160 V290 H30 Z' fill='none' stroke='" + c + "' stroke-width='6' stroke-linejoin='round'/><rect x='105' y='210' width='50' height='80' fill='none' stroke='" + c + "' stroke-width='5'/><rect x='55' y='180' width='34' height='34' fill='none' stroke='" + c + "' stroke-opacity='.6' stroke-width='4'/><rect x='171' y='180' width='34' height='34' fill='none' stroke='" + c + "' stroke-opacity='.6' stroke-width='4'/><line x1='10' y1='290' x2='250' y2='290' stroke='" + c + "' stroke-opacity='.4' stroke-width='4'/>";
    } else if (kind === "slab") {
      s = "<path d='M20 230 L120 190 L240 220 L140 262 Z' fill='" + c + "' fill-opacity='.18' stroke='" + c + "' stroke-width='4'/><path d='M20 230 V250 L140 282 V262 M140 282 L240 240 V220' fill='none' stroke='" + c + "' stroke-width='4'/><path d='M60 215 L180 245 M95 200 L215 230' stroke='" + c + "' stroke-opacity='.45' stroke-width='2'/><g fill='none' stroke='" + c + "' stroke-width='4'><rect x='90' y='70' width='80' height='60' rx='12'/><line x1='170' y1='100' x2='215' y2='150'/><line x1='100' y1='130' x2='88' y2='170'/><line x1='160' y1='130' x2='172' y2='170'/></g>";
    } else if (kind === "gear") {
      s = "<g fill='none' stroke='" + c + "' stroke-width='6' stroke-linejoin='round'><rect x='40' y='200' width='140' height='50' rx='8'/><circle cx='70' cy='262' r='16'/><circle cx='150' cy='262' r='16'/><path d='M120 200 V150 H160 L175 200'/><path d='M160 160 L215 110 L240 150'/><path d='M240 150 L250 185 L222 190 Z'/></g>";
    }
    return "<svg viewBox='0 0 260 310' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'>" + s + "</svg>";
  }
  var PP_CSS = [".pp{--pp:#1f5f5b;font-family:var(--pp-font,Arial,Helvetica,sans-serif);color:#1d2326;font-size:calc(12.5px * var(--pp-scale,1));line-height:var(--pp-lh,1.45)}", ".pp *{box-sizing:border-box}", ".pp-page{background:#fff;padding:var(--pp-pad,40px 44px);max-width:820px;margin:0 auto 16px;box-shadow:0 1px 3px rgba(0,0,0,.12);border:1px solid #e3e7e8;position:relative}", ".pp table{width:100%;border-collapse:collapse}", ".pp-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:14px;border-bottom:3px solid var(--pp)}", ".pp-logo{max-height:70px;max-width:260px;object-fit:contain}", ".pp-mono{width:58px;height:58px;border-radius:10px;background:var(--pp);color:#fff;display:grid;place-items:center;font-size:26px;font-weight:800}", ".pp-co{text-align:right;font-size:calc(11.5px * var(--pp-scale,1));color:#4a5458}", ".pp-co strong{display:block;font-size:16px;color:#1d2326;margin-bottom:2px}", ".pp-title{display:flex;justify-content:space-between;align-items:flex-end;margin:16px 0 10px}", ".pp-title h1{margin:0;font-size:26px;letter-spacing:.06em;color:var(--pp)}", ".pp-title div{text-align:right;font-size:11.5px;color:#4a5458}", ".pp-title b{color:#1d2326}", ".pp-info td,.pp-box td{border:1px solid #cfd6d8;padding:6px 8px;vertical-align:top}", ".pp-k{background:#eef2f3;font-weight:700;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:#384246;width:22%}", ".pp-two{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}", ".pp-bar{background:var(--pp);color:#fff;font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:6px 10px;margin:0}", ".pp-sec{margin-top:14px;break-inside:avoid}", ".pp-body{border:1px solid #cfd6d8;border-top:0;padding:8px 12px}", ".pp p{margin:0 0 7px}", ".pp ul{margin:2px 0 8px;padding-left:18px}", ".pp li{margin:1px 0}", ".pp-cat{font-weight:700;margin:6px 0 1px}", ".pp-price td{border:1px solid #cfd6d8;padding:6px 10px}", ".pp-price td:last-child{text-align:right;white-space:nowrap;width:32%}", ".pp-price tr.pp-total td{background:var(--pp);color:#fff;font-weight:800;font-size:15px}", ".pp-price tr.pp-sub td{font-weight:700;background:#eef2f3}", ".pp-note{font-size:calc(11px * var(--pp-scale,1));color:#4a5458;margin-top:6px}", ".pp-withdraw{margin-top:12px;padding:7px 10px;background:#eef2f3;border-left:4px solid var(--pp);font-size:calc(11.5px * var(--pp-scale,1))}", ".pp-sign{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:10px}", ".pp-sigline{border-bottom:1px solid #1d2326;height:46px;display:flex;align-items:flex-end}", ".pp-sigline img{max-height:42px;max-width:220px}", ".pp-siglbl{font-size:10.5px;color:#4a5458;margin-top:3px;display:flex;justify-content:space-between;gap:8px}", ".pp-tbl th{background:var(--pp);color:#fff;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:5px 6px;text-align:left}", ".pp-tbl td{border-bottom:1px solid #dfe5e6;padding:5px 6px;font-size:calc(11.5px * var(--pp-scale,1));vertical-align:top}", ".pp-tbl .r{text-align:right;white-space:nowrap}", ".pp-tbl tfoot td{font-weight:800;background:#eef2f3;border-bottom:0}", ".pp-grid{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;align-items:start}", ".pp-h2{margin:0 0 10px;font-size:19px;letter-spacing:.05em;color:var(--pp)}", ".pp-foot{margin-top:18px;padding-top:8px;border-top:1px solid #cfd6d8;font-size:10px;color:#6b7579;text-align:center}", ".pp-cover{min-height:980px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto;gap:10px 24px}", ".pp-cover-kicker{grid-column:1/-1;font-size:12px;font-weight:700;letter-spacing:.08em;color:#6b7579;text-transform:uppercase}", ".pp-cover-logo{align-self:start;margin-top:70px}", ".pp-cover-logo img{max-width:240px;max-height:110px;object-fit:contain}", ".pp-cover-logo .pp-mono{width:90px;height:90px;font-size:40px;border-radius:14px}", ".pp-cover-title{margin-top:60px;text-align:right;font-size:38px;line-height:1.12;font-weight:300;letter-spacing:.02em;color:#3d464a;text-transform:uppercase}", ".pp-cover-title b{display:block;font-weight:800;color:var(--pp)}", ".pp-cover-meta{align-self:end;font-size:12.5px;color:#2d3538}", ".pp-cover-meta small{display:block;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#7a8487;margin-top:16px}", ".pp-cover-meta strong{font-size:15px;text-transform:uppercase}", ".pp-cover-art{align-self:end;justify-self:end;width:260px}", ".pp-cover-band{grid-column:1/-1;height:10px;background:var(--pp);margin:0 -44px -40px}", ".pp-sh{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin:4px 0 14px}", ".pp-sh h2{margin:0;font-size:28px;line-height:1.1;font-weight:400;letter-spacing:.03em;text-transform:uppercase;color:var(--pp);text-align:right;margin-left:auto}", ".pp-sh .pp-mini-logo{max-height:34px;max-width:140px;object-fit:contain;opacity:.9}", ".pp-bsec{margin-bottom:26px;break-inside:avoid}", ".pp-facts{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:8px 0}", ".pp-facts dt{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--pp)}", ".pp-facts dd{margin:0}", ".pp-letter p{margin:0 0 10px}", ".pp-pagefoot{position:absolute;left:44px;right:44px;bottom:16px;font-size:9.5px;color:#8a9497;display:flex;justify-content:space-between}", ".pp.is-puente .pp-page:not(.pp-cover){border-top:6px solid var(--pp)}", ".pp .pv-sched h2{font:800 19px var(--pp-font,Arial,Helvetica,sans-serif);letter-spacing:.05em;text-transform:uppercase;color:var(--pp);margin:0 0 6px}", ".pp .pv-sched .pv-meta{font-size:11.5px;color:#4a5458}.pp .pv-st th{background:var(--pp);color:#fff;border-bottom:0;font-size:10px;letter-spacing:.05em;text-transform:uppercase}", ".pp.is-puente .pp-page:not(.pp-cover){padding-top:calc(var(--pp-padt,34px) + 4px)}", ".pp.is-wm .pp-page::before{content:'';position:absolute;inset:0;background:url(" + window.PVBASE + "img/ea/puente-mark.svg) center 52%/58% no-repeat;opacity:.07;pointer-events:none;z-index:0}", ".pp.is-wm .pp-page>*{position:relative;z-index:1}.pp.is-wm .pp-page>.pp-pagefoot{position:absolute}", ".pp.is-wm .pp-page::after{content:'Made with Puente VA \\00B7  puenteva.com';position:absolute;left:0;right:0;bottom:3px;text-align:center;font-size:8.5px;letter-spacing:.04em;color:#8fa09d;pointer-events:none}", ".pp-brandmark{position:absolute;top:10px;right:14px;width:22px;height:22px;opacity:.9}", "@media (max-width:640px){.pp-page{padding:20px 16px}.pp-two,.pp-sign,.pp-grid,.pp-cover{grid-template-columns:1fr}.pp-head{flex-direction:column}.pp-co{text-align:left}.pp-cover{min-height:0}.pp-cover-title{text-align:left;font-size:28px;margin-top:10px}.pp-cover-art{width:160px}.pp-cover-band{margin:0 -16px -20px}.pp-pagefoot{position:static;margin-top:10px}}"].join("\n");
  var PRINT_CSS = "@page{size:letter;margin:0}html,body{margin:0;background:#fff}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pp-page{box-shadow:none;border:0;margin:0;max-width:none;width:8.5in;min-height:11in;padding:.65in .7in .8in;break-after:page}.pp-page:last-child{break-after:auto}.pp-cover{min-height:11in}.pp-cover-band{margin:0 -.7in -.8in}.pp-pagefoot{left:.7in;right:.7in;bottom:.35in}";
  function ppStyle() {
    if (document.getElementById("pp-css")) return;
    var st = document.createElement("style");
    st.id = "pp-css";
    st.textContent = PP_CSS + (TK.schedCss || "");
    document.head.appendChild(st);
  }
  function money(n) {
    return TK.money(n);
  }
  function clientNums(d, c) {
    var net = c.selling - c.tax, k = c.direct > 0 ? net / c.direct : 0;
    var subs = d.boq.filter(function(l) {
      return l.type === "sub";
    }).map(function(l) {
      return { name: l.desc || l.cat || "Other", qty: TK.num(l.qty), unit: l.unit || "", amount: TK.num(l.qty) * TK.num(l.cost) * k };
    }).filter(function(x) {
      return x.amount;
    });
    return { k, net, mat: c.matBuy * k, lab: (c.labor + (c.staffCost || 0)) * k, subs, other: c.subs * k, tax: c.tax, total: c.selling };
  }
  function leaseNums(pr) {
    var rows = rowsOf(pr, "equipment"), sum = 0;
    rows.forEach(function(r) {
      sum += TK.num(r.qty || 1) * TK.num(r.rate) * TK.num(r.periods || 1);
    });
    var extra = TK.num(pr.leaseDelivery), sub = sum + extra, tax = sub * TK.num(pr.leaseTax) / 100;
    return { rows, equip: sum, delivery: extra, sub, tax, total: sub + tax };
  }
  function scopeList(d) {
    var scope = {};
    d.boq.forEach(function(l) {
      var a = l.type === "asm" ? d.assemblies.filter(function(x) {
        return x.id === l.asm;
      })[0] : null;
      var cat = l.type === "sub" ? l.cat || "General" : a ? a.cat : "General";
      var text = l.type === "sub" ? (l.desc || "") + (TK.num(l.qty) !== 1 || l.unit !== "LS" ? " — " + TK.fixed(l.qty) + " " + (l.unit || "") : "") : a ? a.name + " — " + TK.fixed(l.qty) + " " + a.unit : "";
      if (text) (scope[cat] || (scope[cat] = [])).push(text);
    });
    var out = [];
    CATS.concat(Object.keys(scope).filter(function(x) {
      return CATS.indexOf(x) < 0;
    })).forEach(function(k) {
      if (scope[k]) {
        out.push(h("p", { className: "pp-cat", text: k }));
        out.push(h("ul", {}, scope[k].map(function(t) {
          return h("li", { text: t });
        })));
      }
    });
    return out;
  }
  function logoEl(b, cls) {
    return b.logo ? h("img", { className: cls || "pp-logo", src: b.logo, alt: b.company || "Logo" }) : h("div", { className: "pp-mono", text: (b.company || "P").trim().charAt(0).toUpperCase() });
  }
  function signBlock(b, date) {
    return h("div", { className: "pp-sign" }, [h("div", {}, [h("div", { className: "pp-sigline" }), h("div", { className: "pp-siglbl" }, [h("span", { text: "Authorized client signature" }), h("span", { text: "Date" })]), h("div", { className: "pp-sigline", style: "height:28px" }), h("div", { className: "pp-siglbl" }, [h("span", { text: "Printed name and title" })])]), h("div", {}, [h("div", { className: "pp-sigline" }, [b.signature ? h("img", { src: b.signature, alt: "Signature" }) : null]), h("div", { className: "pp-siglbl" }, [h("span", { text: "Contractor signature" }), h("span", { text: "Date: " + longDate(date) })]), h("div", { className: "pp-sigline", style: "height:28px" }, [h("span", { text: [b.signer || b.contact, b.signerTitle].filter(Boolean).join(", ") })]), h("div", { className: "pp-siglbl" }, [h("span", { text: "Printed name and title" })])])]);
  }
  function tableEl(cols, rows, foot) {
    return h("table", { className: "pp-tbl" }, [h("thead", {}, [h("tr", {}, cols.map(function(c) {
      return h("th", { className: c[2] ? "r" : null, text: c[1] });
    }))]), h("tbody", {}, rows.length ? rows.map(function(r) {
      return h("tr", {}, r.map(function(v, i) {
        return h("td", { className: cols[i][2] ? "r" : null, text: v === void 0 || v === null ? "" : String(v) });
      }));
    }) : [h("tr", {}, [h("td", { colspan: String(cols.length), text: "—" })])]), foot ? h("tfoot", {}, [h("tr", {}, [h("td", { colspan: String(cols.length - 1), className: "r", text: foot[0] }), h("td", { className: "r", text: foot[1] })])]) : null]);
  }
  function renderForm(d, c, root) {
    var pr = d.proposal, p = d.project, b = pr.brand, o = pr.owner, m = d.markups, n = clientNums(d, c);
    var date = p.date || TK.today();
    var sec = function(title, kids) {
      return h("section", { className: "pp-sec" }, [h("p", { className: "pp-bar", text: title }), h("div", { className: "pp-body" }, kids)]);
    };
    var kv = function(rows2) {
      return h("table", { className: "pp-box" }, [h("tbody", {}, rows2.map(function(r) {
        return h("tr", {}, [h("td", { className: "pp-k", text: r[0] }), h("td", { text: r[1] || "" })]);
      }))]);
    };
    var page = h("div", { className: "pp-page" });
    page.appendChild(h("header", { className: "pp-head" }, [logoEl(b), h("div", { className: "pp-co" }, [h("strong", { text: b.company || "Your company name" }), b.address ? h("div", { text: b.address }) : null, h("div", { text: [b.phone, b.email].filter(Boolean).join(" · ") }), b.website || b.license ? h("div", { text: [b.website, b.license ? "License no. " + b.license : ""].filter(Boolean).join(" · ") }) : null])]));
    page.appendChild(h("div", { className: "pp-title" }, [h("h1", { text: "PROPOSAL" }), h("div", {}, [h("div", {}, ["No. ", h("b", { text: pr.number || "" })]), h("div", {}, ["Date: ", h("b", { text: longDate(date) })])])]));
    page.appendChild(h("table", { className: "pp-info" }, [h("tbody", {}, [h("tr", {}, [h("td", { className: "pp-k", text: "Project name" }), h("td", { colspan: "3", text: p.name || "" })]), h("tr", {}, [h("td", { className: "pp-k", text: "Job location" }), h("td", { colspan: "3", text: pr.location || p.address || "" })]), h("tr", {}, [h("td", { className: "pp-k", text: "Estimated start" }), h("td", { text: longDate(pr.start) || "To be scheduled" }), h("td", { className: "pp-k", text: "Estimated finish" }), h("td", { text: longDate(pr.finish) || "To be scheduled" })])])]));
    page.appendChild(h("div", { className: "pp-two" }, [h("div", {}, [h("p", { className: "pp-bar", text: "Owner information" }), kv([["Company", o.company || p.client], ["Contact", o.contact], ["Address", o.address || p.address], ["Phone", o.phone], ["Email", o.email]])]), h("div", {}, [h("p", { className: "pp-bar", text: "Contractor information" }), kv([["Company", b.company], ["Contact", b.contact], ["Address", b.address], ["Phone", b.phone], ["Email", b.email]])])]));
    var scopeKids = [pr.intro ? h("p", { text: pr.intro, "data-pp-edit": "intro" }) : null].concat(scopeList(d));
    if (lines(pr.inclusions).length) {
      scopeKids.push(h("p", { className: "pp-cat", text: "Also included" }));
      scopeKids.push(h("ul", { "data-pp-edit": "inclusions" }, lines(pr.inclusions).map(function(t) {
        return h("li", { text: t });
      })));
    }
    page.appendChild(sec("Scope of work", scopeKids));
    if (lines(pr.exclusions).length) page.appendChild(sec("Materials and services not included", [h("ul", { "data-pp-edit": "exclusions" }, lines(pr.exclusions).map(function(t) {
      return h("li", { text: t });
    }))]));
    var rows = [];
    if (pr.view === "category") {
      var catSum = 0;
      Object.keys(c.byCat).forEach(function(x) {
        var bb = c.byCat[x];
        catSum += bb.mat + bb.lab + bb.sub;
      });
      var kc = catSum > 0 ? n.net / catSum : 0;
      CATS.concat(Object.keys(c.byCat).filter(function(x) {
        return CATS.indexOf(x) < 0;
      })).forEach(function(x) {
        var bb = c.byCat[x];
        if (!bb) return;
        var tot = (bb.mat + bb.lab + bb.sub) * kc;
        if (tot > 0) rows.push([x, money(tot)]);
      });
    } else if (pr.view === "detailed") {
      rows.push(["Materials", money(n.mat)], ["Labor", money(n.lab)]);
      if (n.other > 0) rows.push(["Subcontracts and allowances", money(n.other)]);
    }
    if (pr.view !== "total" && n.tax > 0) rows.push(["Sales tax (" + TK.fixed(m.tax) + "% on materials)", money(n.tax)]);
    page.appendChild(sec("Price", [h("table", { className: "pp-price" }, [h("tbody", {}, rows.map(function(r) {
      return h("tr", {}, [h("td", { text: r[0] }), h("td", { text: r[1] })]);
    }).concat([h("tr", { className: "pp-total" }, [h("td", { text: "Total proposal price" }), h("td", { text: money(n.total) })])]))]), pr.view === "detailed" ? h("p", { className: "pp-note", text: "See the cost breakdown on the next page." }) : null]));
    if (pr.payment) page.appendChild(sec("Payment terms", [h("p", { text: pr.payment, "data-pp-edit": "payment" })]));
    if (lines(pr.terms).length) page.appendChild(sec("Agreement terms", [h("ul", { "data-pp-edit": "terms" }, lines(pr.terms).map(function(t) {
      return h("li", { text: t });
    }))]));
    page.appendChild(h("p", { className: "pp-withdraw" }, ["This proposal may be withdrawn if not accepted by ", h("b", { text: longDate(addDays(date, pr.validity || 30)) }), "."]));
    page.appendChild(sec("Acceptance of proposal", [h("p", { text: "The prices, specifications and conditions above are accepted. The contractor is authorized to do the work as specified, and payment will be made as outlined above." }), signBlock(b, date)]));
    root.appendChild(page);
    if (pr.view === "detailed") {
      var p2 = h("div", { className: "pp-page" }, [h("h2", { className: "pp-h2", text: "COST BREAKDOWN" })]);
      p2.appendChild(h("div", { className: "pp-grid" }, [tableEl([["q", "Qty", 1], ["u", "Unit"], ["m", "Material"], ["r", "Rate", 1], ["t", "Total", 1]], c.bom.map(function(x) {
        return [TK.fixed(x.buy, 2), x.item.unit, x.item.name, money(TK.num(x.item.price) * n.k), money(x.cost * n.k)];
      }), ["Total materials", money(n.mat)]), h("div", {}, [tableEl([["l", "Labor"], ["h", "Hours", 1], ["r", "Rate", 1], ["a", "Amount", 1]], Object.keys(c.byTrade).map(function(id) {
        var r = c.byTrade[id];
        return [r.name, TK.fixed(r.hours, 1), money(r.rate * n.k), money(r.cost * n.k)];
      }), ["Total labor", money(n.lab)]), h("div", { style: "height:12px" }), tableEl([["i", "Other charges"], ["q", "Qty", 1], ["a", "Amount", 1]], n.subs.map(function(x) {
        return [x.name, TK.fixed(x.qty) + " " + x.unit, money(x.amount)];
      }), ["Total other charges", money(n.other)]), h("div", { style: "height:12px" }), h("table", { className: "pp-price" }, [h("tbody", {}, [h("tr", {}, [h("td", { text: "Subtotal" }), h("td", { text: money(n.net) })]), h("tr", {}, [h("td", { text: "Sales tax rate (on materials)" }), h("td", { text: TK.fixed(m.tax) + "%" })]), h("tr", {}, [h("td", { text: "Total tax" }), h("td", { text: money(n.tax) })]), h("tr", { className: "pp-total" }, [h("td", { text: "Total" }), h("td", { text: money(n.total) })])])])])]));
      p2.appendChild(h("p", { className: "pp-note", text: "Rates include overhead, supervision and profit. Material quantities are rounded up to whole purchase units." }));
      root.appendChild(p2);
    }
  }
  function renderBook(d, c, root) {
    var pr = d.proposal, p = d.project, b = pr.brand, o = pr.owner, t = tpl(pr), m = d.markups, n = clientNums(d, c), L = t.lease ? leaseNums(pr) : null;
    var date = p.date || TK.today(), client = o.company || p.client || "", company = b.company || "Your company name";
    var foot = function() {
      return h("div", { className: "pp-pagefoot" }, [h("span", { text: company }), h("span", { text: t.title.replace(/ PROPOSAL$/, "") + " proposal · " + (pr.number || "") })]);
    };
    var title = (pr.title || t.title).split(" ");
    var lastWord = title.pop();
    root.appendChild(h("div", { className: "pp-page pp-cover" }, [h("div", { className: "pp-cover-kicker", text: p.name || "" }), h("div", { className: "pp-cover-logo" }, [logoEl(b)]), h("div", { className: "pp-cover-title" }, [title.join(" "), h("b", { text: lastWord })]), h("div", { className: "pp-cover-meta" }, [h("small", { text: "Prepared for" }), h("strong", { text: client || "Client name" }), o.contact ? h("div", { text: o.contact }) : null, h("small", { text: "Prepared by" }), h("strong", { text: company }), b.contact ? h("div", { text: b.contact }) : null, b.address ? h("div", { text: b.address }) : null, b.phone ? h("div", { text: "Phone: " + b.phone }) : null, b.email ? h("div", { text: b.email }) : null, b.website ? h("div", { text: b.website }) : null, b.license ? h("div", { text: "License no. " + b.license }) : null, h("small", { text: "Date prepared" }), h("div", { text: longDate(date) }), h("div", { style: "font-size:11px;color:#7a8487;margin-top:2px", text: "Quote is valid for " + (pr.validity || 30) + " days · Proposal " + (pr.number || "") })]), (function() {
      var a = h("div", { className: "pp-cover-art" });
      a.innerHTML = art(t.art, b.color || t.color);
      return a;
    })(), h("div", { className: "pp-cover-band" })]));
    var page = null;
    function newPage() {
      page = h("div", { className: "pp-page" });
      root.appendChild(page);
      page.appendChild(foot());
      return page;
    }
    function head(text) {
      return h("div", { className: "pp-sh" }, [b.logo ? h("img", { className: "pp-mini-logo", src: b.logo, alt: "" }) : null, h("h2", { text })]);
    }
    function block(text, kids) {
      page.appendChild(h("section", { className: "pp-bsec" }, [head(text)].concat(kids)));
    }
    var fill = function(s) {
      return String(s || "").replace(/\{project\}/g, p.name || "this project").replace(/\{company\}/g, company).replace(/\{client\}/g, client || "you");
    };
    newPage();
    (t.sections || []).forEach(function(s) {
      var key = secKey(s);
      if (s.k !== "letter" && s.k !== "accept" && !isOn(pr, key)) return;
      if (s.k === "letter") {
        if (!isOn(pr, "letter")) return;
        block("Cover letter", [h("div", { className: "pp-letter" }, [h("p", { text: longDate(date) }), h("p", { text: "Dear " + (o.contact || client || "Client") + "," })].concat(richText(fill(pr.letter !== void 0 ? pr.letter : LETTER))).concat([h("p", { text: "Sincerely," }), b.signature ? h("img", { src: b.signature, alt: "Signature", style: "max-height:44px;max-width:220px;display:block" }) : h("div", { style: "height:30px" }), h("p", { style: "margin:4px 0 0" }, [h("strong", { text: b.signer || b.contact || "" })]), h("div", { text: [b.signerTitle, company].filter(Boolean).join(", ") }), h("div", { text: [b.phone, b.email].filter(Boolean).join(" · ") })]))]);
        newPage();
      } else if (s.k === "scope") {
        block(s.title, (pr.intro ? [h("div", { "data-pp-edit": "intro" }, richText(pr.intro))] : []).concat(scopeList(d)).concat(lines(pr.inclusions).length ? [h("p", { className: "pp-cat", text: "Also included" }), h("ul", { "data-pp-edit": "inclusions" }, lines(pr.inclusions).map(function(x) {
          return h("li", { text: x });
        }))] : []));
      } else if (s.k === "about") {
        var co = pr.company || {};
        block(s.title, (co.about ? [h("div", { "data-pp-edit": "about" }, richText(co.about))] : []).concat([h("dl", { className: "pp-facts" }, [h("dt", { text: "Company" }), h("dd", { text: company }), co.year ? h("dt", { text: "Year established" }) : null, co.year ? h("dd", { text: co.year }) : null, co.employees ? h("dt", { text: "Employees" }) : null, co.employees ? h("dd", { text: co.employees }) : null, b.license ? h("dt", { text: "License" }) : null, b.license ? h("dd", { text: b.license }) : null, co.certs ? h("dt", { text: "Certifications" }) : null, co.certs ? h("dd", {}, [h("ul", { style: "margin:0;padding-left:16px" }, lines(co.certs).map(function(x) {
          return h("li", { text: x });
        }))]) : null])]));
      } else if (s.k === "text") {
        block(s.title, [h("div", { "data-pp-edit": "text:" + s.id }, richText(textOf(pr, s.id)))]);
      } else if (s.k === "table") {
        var def = TABLES[s.id], rows = rowsOf(pr, s.id).filter(function(r) {
          return def.cols.some(function(cc) {
            return r[cc[0]];
          });
        });
        block(s.title, [tableEl(def.cols.map(function(cc) {
          return [cc[0], cc[1], cc[2] === "number" ? 1 : 0];
        }), rows.map(function(r) {
          return def.cols.map(function(cc) {
            return cc[2] === "date" ? longDate(r[cc[0]]) : cc[2] === "number" && r[cc[0]] !== void 0 && r[cc[0]] !== "" ? TK.fixed(r[cc[0]]) : r[cc[0]] || "";
          });
        }))]);
      } else if (s.k === "materials") {
        block(s.title, [tableEl([["m", "Item"], ["q", "Quantity", 1], ["r", "Price", 1], ["a", "Amount", 1]], c.bom.map(function(x) {
          return [x.item.name, TK.fixed(x.buy, 2) + " " + x.item.unit, money(TK.num(x.item.price) * n.k), money(x.cost * n.k)];
        }), ["Material total", money(n.mat)])]);
      } else if (s.k === "labor") {
        block(s.title, [tableEl([["l", "Labor"], ["h", "Hours", 1], ["r", "Rate", 1], ["a", "Amount", 1]], Object.keys(c.byTrade).map(function(id) {
          var r = c.byTrade[id];
          return [r.name, TK.fixed(r.hours, 1), money(r.rate * n.k), money(r.cost * n.k)];
        }), ["Labor total", money(n.lab)])]);
      } else if (s.k === "estimate") {
        var er = [["Material total", money(n.mat)], ["Labor total", money(n.lab)]].concat(n.subs.map(function(x) {
          return [x.name, money(x.amount)];
        }));
        block(s.title, [h("table", { className: "pp-price" }, [h("tbody", {}, er.map(function(r) {
          return h("tr", {}, [h("td", { text: r[0] }), h("td", { text: r[1] })]);
        }).concat([h("tr", { className: "pp-sub" }, [h("td", { text: "Subtotal" }), h("td", { text: money(n.net) })]), h("tr", {}, [h("td", { text: "Tax (" + TK.fixed(m.tax) + "% on materials)" }), h("td", { text: money(n.tax) })]), h("tr", { className: "pp-total" }, [h("td", { text: "Total" }), h("td", { text: money(n.total) })])]))]), pr.payment ? h("p", { className: "pp-note" }, [h("b", { text: "Payment terms: " }), h("span", { "data-pp-edit": "payment", text: pr.payment })]) : null, h("p", { className: "pp-note", text: "Rates include overhead, supervision and profit. Material quantities are rounded up to whole purchase units." })]);
      } else if (s.k === "equipment") {
        block(s.title, [tableEl([["i", "Equipment"], ["m", "Model / serial"], ["q", "Qty", 1], ["r", "Rate", 1], ["p", "Periods", 1], ["a", "Amount", 1]], L.rows.filter(function(r) {
          return r.item;
        }).map(function(r) {
          var q = TK.num(r.qty || 1), per = TK.num(r.periods || 1);
          return [r.item, r.model || "", TK.fixed(q), money(TK.num(r.rate)) + " / " + (r.per || "day"), TK.fixed(per) + " " + (r.per || "day") + (per === 1 ? "" : "s"), money(q * TK.num(r.rate) * per)];
        }), ["Equipment total", money(L.equip)]), h("div", { style: "height:10px" }), h("table", { className: "pp-price" }, [h("tbody", {}, [L.delivery ? h("tr", {}, [h("td", { text: "Delivery and pickup" }), h("td", { text: money(L.delivery) })]) : null, h("tr", { className: "pp-sub" }, [h("td", { text: "Subtotal" }), h("td", { text: money(L.sub) })]), TK.num(pr.leaseTax) ? h("tr", {}, [h("td", { text: "Tax (" + TK.fixed(pr.leaseTax) + "%)" }), h("td", { text: money(L.tax) })]) : null, h("tr", { className: "pp-total" }, [h("td", { text: "Total" }), h("td", { text: money(L.total) })])].filter(Boolean))]), pr.payment ? h("p", { className: "pp-note" }, [h("b", { text: "Payment terms: " }), h("span", { "data-pp-edit": "payment", text: pr.payment })]) : null]);
      } else if (s.k === "terms") {
        block(s.title, [h("ul", { "data-pp-edit": "terms" }, lines(pr.terms).map(function(x) {
          return h("li", { text: x });
        }))]);
      } else if (s.k === "exclusions") {
        if (lines(pr.exclusions).length) block(s.title, [h("ul", { "data-pp-edit": "exclusions" }, lines(pr.exclusions).map(function(x) {
          return h("li", { text: x });
        }))]);
      } else if (s.k === "accept") {
        newPage();
        block("Acceptance", [h("table", { className: "pp-price" }, [h("tbody", {}, [h("tr", { className: "pp-total" }, [h("td", { text: "Total proposal price" }), h("td", { text: money(L ? L.total : n.total) })])])]), h("p", { style: "margin-top:12px", text: "The prices, specifications and conditions in this proposal are accepted. The contractor is authorized to do the work as specified, and payment will be made as outlined." }), h("p", { className: "pp-withdraw" }, ["This proposal may be withdrawn if not accepted by ", h("b", { text: longDate(addDays(date, pr.validity || 30)) }), "."]), signBlock(b, date)]);
      }
    });
  }
  function schedDates(d) {
    try {
      var s = d.schedule;
      if (!s || !s.acts || !s.acts.length || !TK.scheduleTest) return null;
      var c = TK.scheduleTest.cpm(s.acts), dd = TK.scheduleTest.dayDate;
      return { start: dd(0, s).toISOString().slice(0, 10), finish: dd(Math.max(0, Math.ceil(c.end) - 1), s).toISOString().slice(0, 10) };
    } catch (e) {
      return null;
    }
  }
  function render(d, c) {
    ppStyle();
    var pr0 = d.proposal, sd = schedDates(d);
    var pr = sd && (!pr0.start || !pr0.finish) ? Object.assign({}, pr0, { start: pr0.start || sd.start, finish: pr0.finish || sd.finish }) : pr0, t = tpl(pr);
    var pro = !!(TK.invPro && TK.invPro());
    var root = h("div", { className: "pp is-puente " + (pro ? "is-pro" : "is-wm"), "data-no-translate": "" });
    root.style.setProperty("--pp", pro ? pr.brand.color || t.color : "#1d5c5a");
    var lk = pro ? pr.look || {} : {};
    if (lk.font) root.style.setProperty("--pp-font", lk.font);
    if (lk.scale) root.style.setProperty("--pp-scale", lk.scale);
    if (lk.lh) root.style.setProperty("--pp-lh", lk.lh);
    if (lk.pad) root.style.setProperty("--pp-pad", lk.pad);
    if (!pro) pr = Object.assign({}, pr, { brand: Object.assign({}, pr.brand, { logo: "", color: "" }) });
    var dv = pr === pr0 ? d : Object.assign({}, d, { proposal: pr });
    if (t.form) renderForm(dv, c, root);
    else renderBook(dv, c, root);
    if (pr.schedule !== false && TK.schedulePage) {
      var sp = TK.schedulePage(dv, { title: "Proposed schedule", quiet: true });
      if (sp) root.appendChild(sp);
    }
    return root;
  }
  function paginate(root) {
    if (!root || !root.isConnected) return;
    var pages = [].slice.call(root.querySelectorAll(".pp-page"));
    for (var i = 0; i < pages.length; i++) {
      var pg = pages[i];
      if (pg.classList.contains("pp-cover") || pg.classList.contains("pv-sched")) continue;
      var s = pg.offsetWidth / 816, limit = (1056 - 84) * s;
      var secs = [].filter.call(pg.children, function(c) {
        return !c.classList.contains("pp-pagefoot");
      });
      var cut = -1;
      for (var j = 1; j < secs.length; j++) if (secs[j].offsetTop + secs[j].offsetHeight > limit) {
        cut = j;
        break;
      }
      if (cut < 0) continue;
      var np = h("div", { className: "pp-page" });
      var ft = pg.querySelector(".pp-pagefoot");
      if (ft) np.appendChild(ft.cloneNode(true));
      secs.slice(cut).forEach(function(x) {
        np.appendChild(x);
      });
      pg.parentNode.insertBefore(np, pg.nextSibling);
      pages.splice(i + 1, 0, np);
    }
  }
  function printDoc(el, name, extraCss, title) {
    if (!el) return;
    var fr = document.createElement("iframe");
    fr.setAttribute("aria-hidden", "true");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(fr);
    var doc = fr.contentDocument;
    doc.open();
    doc.write('<!doctype html><html><head><meta charset="utf-8"><title></title><style>' + PP_CSS + (TK.schedCss || "") + PRINT_CSS + (extraCss || "") + "</style></head><body></body></html>");
    doc.close();
    doc.title = (title || "Proposal") + " — " + (name || "");
    var copy = doc.importNode(el, true);
    copy.style.zoom = "1";
    doc.body.appendChild(copy);
    var imgs = [].slice.call(doc.images), left = imgs.length;
    var go = function() {
      setTimeout(function() {
        fr.contentWindow.focus();
        fr.contentWindow.print();
        setTimeout(function() {
          fr.remove();
        }, 1500);
      }, 150);
    };
    if (!left) go();
    else imgs.forEach(function(im) {
      if (im.complete) {
        if (!--left) go();
      } else im.onload = im.onerror = function() {
        if (!--left) go();
      };
    });
  }
  function defaults(d) {
    var pr = d.proposal = d.proposal || {};
    if (!pr.brand) pr.brand = {};
    if (!pr.owner) pr.owner = {};
    if (!pr.view) pr.view = "total";
    if (!pr.look) pr.look = {};
    if (!pr.template) pr.template = "general";
    if (pr.terms === void 0) pr.terms = TERMS;
    if (!pr.number) pr.number = "P-" + String(d.project.date || TK.today()).replace(/-/g, "").slice(2) + "-" + TK.uid().slice(0, 3).toUpperCase();
    return pr;
  }
  TK.proposalDoc = { render: function(d, cats) {
    if (cats) CATS = cats;
    defaults(d);
    return render(d, TK.estimateCompute(d));
  }, paginate, print: printDoc, css: function() {
    return PP_CSS;
  }, style: ppStyle };
  function step(body, d, on, refreshers, ctx) {
    CATS = ctx.CATS || CATS;
    var pr = defaults(d);
    var t = tpl(pr), b = pr.brand, o = pr.owner;
    var lastC = null;
    var pro = !!(TK.invPro && TK.invPro());
    if (TK.invPlan) TK.invPlan().then(function() {
      if (!!(TK.invPro && TK.invPro()) !== pro) TK.go(location.hash);
    });
    function unlockDlg() {
      var dlg = h("dialog", { className: "x61-dlg inv-unlock" });
      function close() {
        try {
          dlg.close();
        } catch (e) {
        }
        dlg.remove();
      }
      dlg.appendChild(h("div", { className: "x61-dh" }, [h("b", { text: T("Make your proposals your own") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x61-x", text: "✕", "aria-label": T("Close"), onclick: close })]));
      dlg.appendChild(h("p", { className: "small", text: T("Specialist Pro removes the Puente VA watermark from your proposals and lets you add your own logo, brand colour, fonts and layout.") }));
      var slot = h("div");
      dlg.appendChild(slot);
      slot.appendChild(h("p", { className: "muted small", text: T("Loading…") }));
      TK.invPlan(true).then(function(st) {
        TK.clear(slot);
        if (st.plan && TK.planCard) slot.appendChild(TK.planCard(st.plan, function() {
          TK.invPlan(true).then(function() {
            close();
            TK.go(location.hash);
          });
        }));
        else slot.appendChild(h("a", { className: "btn btn-primary btn-sm", href: "/plans.html", text: T("See plans") }));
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
    }
    function lockBox(what) {
      var li = function(x) {
        return h("li", { text: x });
      };
      return h("div", { className: "inv-lock" }, [h("span", { className: "inv-lock-ic", "aria-hidden": "true", text: "🔒" }), h("div", { className: "inv-lock-t" }, [h("b", { text: T("Make it yours with Specialist Pro") }), h("p", { className: "small muted", style: "margin:2px 0", text: what }), h("ul", {}, [T("Remove the Puente VA watermark"), T("Add your own logo"), T("Choose your brand colour"), T("Pick your fonts, text size and margins")].map(li))]), TK.btn(T("Unlock with Specialist Pro"), unlockDlg, "btn btn-primary btn-sm")]);
    }
    var preview = h("div", { className: "tk-pp-wrap" }), zoomed = false;
    var zoomBtn = h("button", { type: "button", className: "btn btn-sm tk-pp-zoom", text: "🔍 " + T("Zoom in"), onclick: function() {
      zoomed = !zoomed;
      zoomBtn.textContent = zoomed ? "🔍 " + T("Fit to screen") : "🔍 " + T("Zoom in");
      fitPreview();
    } });
    function fitPreview() {
      var doc = preview.firstChild;
      if (!doc) return;
      var avail = preview.clientWidth - 24, phone = window.matchMedia && window.matchMedia("(max-width: 700px)").matches;
      var k = zoomed && phone ? 2 : 1;
      doc.style.zoom = avail > 0 ? String(Math.min(1, avail * k / 816)) : "1";
      preview.classList.toggle("is-zoomed", !!(zoomed && phone));
    }
    var redraw = function() {
      if (lastC) {
        TK.clear(preview).appendChild(render(d, lastC));
        fitPreview();
        paginate(preview.firstChild);
      }
    };
    if (window.ResizeObserver) new ResizeObserver(fitPreview).observe(preview);
    var ch = function(fn) {
      return function(v) {
        fn(v);
        on();
      };
    };
    var chR = function(fn) {
      return function(v) {
        fn(v);
        on();
        redraw();
      };
    };
    var sideFields = {};
    function reg(name, fieldEl) {
      sideFields[name] = fieldEl;
      return fieldEl;
    }
    function plainLines(el) {
      return String(el.innerText || el.textContent || "").replace(/\u00a0/g, " ").split("\n").map(function(x) {
        return x.trim();
      }).filter(Boolean);
    }
    function richLines(el) {
      var out = [];
      (function walk(node) {
        [].slice.call(node.childNodes).forEach(function(n) {
          if (n.nodeType === 3) {
            var t2 = n.nodeValue.replace(/\u00a0/g, " ").trim();
            if (t2) out.push(t2);
            return;
          }
          if (n.nodeType !== 1 || n.tagName === "BR") return;
          if (n.tagName === "UL" || n.tagName === "OL") {
            [].slice.call(n.querySelectorAll("li")).forEach(function(li) {
              plainLines(li).forEach(function(x) {
                out.push("- " + x);
              });
            });
            return;
          }
          if (n.querySelector("p,div,ul,ol")) walk(n);
          else plainLines(n).forEach(function(x) {
            out.push(x);
          });
        });
      })(el);
      return out.join("\n");
    }
    function applyEdit(field, el) {
      var tag = el.tagName, val, old;
      if (field === "intro") {
        val = richLines(el);
        old = pr.intro || "";
        if (val !== old) pr.intro = val;
      } else if (field === "payment") {
        val = plainLines(el).join(" ");
        old = pr.payment || "";
        if (val !== old) pr.payment = val;
      } else if (field === "about") {
        var co = pr.company || (pr.company = {});
        val = richLines(el);
        old = co.about || "";
        if (val !== old) co.about = val;
      } else if (field.indexOf("text:") === 0) {
        var id = field.slice(5);
        val = richLines(el);
        old = textOf(pr, id);
        if (val !== old) {
          if (!pr.texts) pr.texts = {};
          pr.texts[id] = val;
        }
      } else if (tag === "UL") {
        val = [].slice.call(el.querySelectorAll("li")).map(function(li) {
          return plainLines(li).join(" ");
        }).filter(Boolean).join("\n");
        old = pr[field] || "";
        if (val !== old) {
          pr[field] = val;
          if (field === "exclusions") pr.exclusionsEdited = true;
        }
      } else return false;
      if (val === old) return false;
      var f = sideFields[field], inp = f && f.querySelector && f.querySelector("textarea, input");
      if (inp) inp.value = val;
      return true;
    }
    function startEdit(el) {
      var field = el.getAttribute("data-pp-edit");
      el.contentEditable = "true";
      el.classList.add("is-editing");
      el.focus();
      var cancelled = false;
      function onKey(e) {
        if (e.key === "Escape") {
          cancelled = true;
          el.blur();
        }
      }
      function onPaste(e) {
        e.preventDefault();
        var t2 = (e.clipboardData || window.clipboardData).getData("text/plain");
        document.execCommand("insertText", false, t2);
      }
      function done() {
        el.removeEventListener("blur", done);
        el.removeEventListener("keydown", onKey);
        el.removeEventListener("paste", onPaste);
        el.contentEditable = "false";
        el.classList.remove("is-editing");
        var changed = !cancelled && applyEdit(field, el);
        if (changed) on();
        redraw();
      }
      el.addEventListener("blur", done);
      el.addEventListener("keydown", onKey);
      el.addEventListener("paste", onPaste);
    }
    preview.addEventListener("click", function(e) {
      var el = e.target.closest && e.target.closest("[data-pp-edit]");
      if (el && !el.isContentEditable) startEdit(el);
    });
    var baseRedraw = redraw;
    redraw = function() {
      baseRedraw();
      [].forEach.call(preview.querySelectorAll("[data-pp-edit]"), function(n) {
        n.title = T("Click to edit this text");
      });
    };
    var fold = function(title, open, kids) {
      return h("details", { className: "tk-asm tk-pp-fold", open: open ? "open" : null }, [h("summary", {}, [h("span", { className: "tk-asm-name", text: T(title) })]), h("div", { className: "tk-asm-body" }, kids.filter(Boolean))]);
    };
    var picker = h("div", { className: "tk-pp-tpls", role: "radiogroup", "aria-label": T("Proposal template") }, Object.keys(TEMPLATES).map(function(key) {
      var tt = TEMPLATES[key];
      var btn = h("button", { type: "button", role: "radio", "aria-checked": String(pr.template === key), className: "tk-pp-tpl" + (pr.template === key ? " is-on" : ""), onclick: function() {
        pr.template = key;
        if (!pr.exclusionsEdited && tt.exclusions !== void 0 && !tt.form) pr.exclusions = tt.exclusions || pr.exclusions;
        on();
        TK.go(location.hash);
      } }, [h("span", { className: "tk-pp-swatch", style: "background:" + tt.color }), h("span", { text: T(tt.name) }), h("small", { text: tt.form ? T("1–2 pages") : T("Cover + sections") })]);
      return btn;
    }));
    var logoBox = h("div", { className: "tk-pp-logoedit" });
    function drawLogo() {
      TK.clear(logoBox);
      logoBox.appendChild(b.logo ? h("img", { src: b.logo, alt: T("Company logo") }) : h("span", { className: "muted small", text: T("No logo yet") }));
      logoBox.appendChild(h("div", { className: "tk-add-row", style: "margin:0" }, [TK.btn(b.logo ? "Change logo" : "Upload logo", function() {
        pickImage(600, 220, function(url) {
          b.logo = url;
          drawLogo();
          on();
          redraw();
        });
      }, "btn btn-primary btn-sm"), b.logo ? TK.btn("Remove", function() {
        b.logo = "";
        drawLogo();
        on();
        redraw();
      }, "btn-link btn-link-danger") : null]));
    }
    drawLogo();
    var myDefault = null, defRow = h("div", { className: "tk-add-row" });
    function drawDefRow() {
      TK.clear(defRow);
      defRow.appendChild(TK.btn("Save as my default letterhead", function() {
        myDefault = JSON.parse(JSON.stringify({ brand: b, company: pr.company || {} }));
        TK.save("brand", "brand", "Letterhead", myDefault);
        TK.toast(T("Saved. New proposals start with this letterhead."), "ok");
        drawDefRow();
      }));
      if (myDefault && myDefault.brand && myDefault.brand.company) defRow.appendChild(TK.btn("Use my default letterhead", function() {
        pr.brand = JSON.parse(JSON.stringify(myDefault.brand));
        pr.company = JSON.parse(JSON.stringify(myDefault.company || {}));
        on();
        TK.go(location.hash);
      }, "btn-link"));
    }
    drawDefRow();
    TK.api("/api/toolkit/brand").then(function(res) {
      myDefault = res.doc && res.doc.data;
      if (myDefault && myDefault.brand && myDefault.brand.company && !b.company && !b.logo) {
        pr.brand = JSON.parse(JSON.stringify(myDefault.brand));
        if (!pr.company) pr.company = JSON.parse(JSON.stringify(myDefault.company || {}));
        on();
        TK.go(location.hash);
        return;
      }
      drawDefRow();
    }, function() {
    });
    var color = h("input", { type: "color", value: b.color || t.color, "aria-label": T("Accent color"), className: "tk-pp-color" });
    color.addEventListener("input", function() {
      b.color = color.value;
      on();
      redraw();
    });
    var sigBox = h("div", { className: "tk-pp-logoedit tk-pp-sigedit" });
    function drawSig() {
      TK.clear(sigBox);
      sigBox.appendChild(b.signature ? h("img", { src: b.signature, alt: T("Signature") }) : h("span", { className: "muted small", text: T("No signature yet (the line stays blank to sign by hand)") }));
      sigBox.appendChild(h("div", { className: "tk-add-row", style: "margin:0" }, [TK.btn(b.signature ? "Change signature" : "Upload signature", function() {
        pickImage(500, 160, function(url) {
          b.signature = url;
          drawSig();
          on();
          redraw();
        });
      }), b.signature ? TK.btn("Remove", function() {
        b.signature = "";
        drawSig();
        on();
        redraw();
      }, "btn-link btn-link-danger") : null]));
    }
    drawSig();
    function tableEditor(id) {
      var def = TABLES[id], rows = rowsOf(pr, id), wrapT = h("div");
      function draw() {
        TK.clear(wrapT);
        var tb = h("tbody");
        rows.forEach(function(r, ri) {
          tb.appendChild(h("tr", {}, def.cols.map(function(cc) {
            var opt = Array.isArray(cc[2]) ? cc[2].map(function(x) {
              return [x, T(x)];
            }) : null;
            return h("td", {}, [TK.cell(r[cc[0]], function(v) {
              r[cc[0]] = v;
              on();
              redraw();
            }, { type: opt ? null : cc[2] === "number" ? "number" : cc[2] === "date" ? "date" : null, options: opt, label: T(cc[1]) })]);
          }).concat([h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove row"), text: "×", onclick: function() {
            rows.splice(ri, 1);
            on();
            draw();
            redraw();
          } })])])));
        });
        wrapT.appendChild(h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, def.cols.map(function(cc) {
          return h("th", { text: cc[1] });
        }).concat([h("th")]))]), tb])]));
        wrapT.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("+ Row", function() {
          rows.push({});
          on();
          draw();
        })]));
      }
      draw();
      return wrapT;
    }
    function sectionEditor(s) {
      var key = secKey(s);
      var box = h("input", { type: "checkbox", checked: isOn(pr, key) });
      box.addEventListener("change", function() {
        if (!pr.off) pr.off = {};
        pr.off[key] = !box.checked;
        on();
        redraw();
      });
      var label = s.k === "letter" ? "Cover letter" : s.title;
      var kids = [];
      if (s.k === "letter") kids.push(TK.field("Letter (blank lines start a new paragraph; {project}, {company} and {client} fill in)", pr.letter !== void 0 ? pr.letter : LETTER, chR(function(v) {
        pr.letter = v;
      }), { rows: 6, wide: true }));
      else if (s.k === "text") kids.push(reg("text:" + s.id, TK.field("Text (lines starting with “- ” become bullets)", textOf(pr, s.id), chR(function(v) {
        if (!pr.texts) pr.texts = {};
        pr.texts[s.id] = v;
      }), { rows: 5, wide: true })));
      else if (s.k === "table" || s.k === "equipment") kids.push(tableEditor(s.k === "equipment" ? "equipment" : s.id));
      else if (s.k === "about") {
        var co = pr.company || (pr.company = {});
        kids.push(h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [reg("about", TK.field("About the company", co.about, chR(function(v) {
          co.about = v;
        }), { rows: 3, wide: true, placeholder: "What you do, who you work for, what sets you apart" })), TK.field("Year established", co.year, chR(function(v) {
          co.year = v;
        })), TK.field("Employees", co.employees, chR(function(v) {
          co.employees = v;
        })), TK.field("Certifications (one per line)", co.certs, chR(function(v) {
          co.certs = v;
        }), { rows: 2, cls: "tk-field-2" })]));
      } else if (s.k === "scope") kids.push(h("p", { className: "tk-mini-hint", text: T("Filled from your BOQ lines, plus the opening line and inclusions under “Wording”.") }));
      else if (s.k === "materials" || s.k === "labor" || s.k === "estimate") kids.push(h("p", { className: "tk-mini-hint", text: T("Filled from the estimate. Prices include your markups, so the margin never shows.") }));
      else if (s.k === "terms" || s.k === "exclusions") kids.push(h("p", { className: "tk-mini-hint", text: T("Edit the wording under “Wording”.") }));
      if (s.k === "equipment") kids.push(h("div", { className: "tk-form tk-form-compact tk-form-flush", style: "margin-top:8px" }, [TK.field("Delivery and pickup ($)", pr.leaseDelivery, chR(function(v) {
        pr.leaseDelivery = v;
      }), { type: "number" }), TK.field("Tax %", pr.leaseTax, chR(function(v) {
        pr.leaseTax = v;
      }), { type: "number" })]));
      return h("details", { className: "tk-pp-sec" }, [h("summary", {}, [s.k === "accept" ? null : box, h("span", { text: T(label) })]), h("div", { className: "tk-pp-sec-body" }, kids)]);
    }
    var editor = h("div", { className: "tk-pp-editor" }, [h("div", { className: "tk-mini-title", text: T("Template") }), picker, fold("Font and layout", false, !pro ? [lockBox(T("Your proposal uses the Puente VA theme: teal colours and a small watermark."))] : [h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Font", pr.look && pr.look.font || "", chR(function(v) {
      pr.look.font = v;
    }), { options: LOOK.fonts.map(function(o2) {
      return [o2[0], T(o2[1])];
    }) }), TK.field("Text size", pr.look && pr.look.scale || "", chR(function(v) {
      pr.look.scale = v;
    }), { options: LOOK.sizes.map(function(o2) {
      return [o2[0], T(o2[1])];
    }) }), TK.field("Line spacing", pr.look && pr.look.lh || "", chR(function(v) {
      pr.look.lh = v;
    }), { options: LOOK.spacing.map(function(o2) {
      return [o2[0], T(o2[1])];
    }) }), TK.field("Page margins", pr.look && pr.look.pad || "", chR(function(v) {
      pr.look.pad = v;
    }), { options: LOOK.margins.map(function(o2) {
      return [o2[0], T(o2[1])];
    }) }), h("p", { className: "tk-mini-hint tk-field-2", text: T("Accent color is under Your company (letterhead). Untick sections under Sections to leave them out.") })])]), fold("Your company (letterhead)", !b.company, [pro ? logoBox : lockBox(T("Your company name and details still appear on every proposal. Your own logo and colour are part of Pro.")), h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Company name", b.company, chR(function(v) {
      b.company = v;
    }), { cls: "tk-field-2" }), TK.field("Contact name", b.contact, chR(function(v) {
      b.contact = v;
    })), TK.field("License no.", b.license, chR(function(v) {
      b.license = v;
    })), TK.field("Address", b.address, chR(function(v) {
      b.address = v;
    }), { cls: "tk-field-2" }), TK.field("Phone", b.phone, chR(function(v) {
      b.phone = v;
    })), TK.field("Email", b.email, chR(function(v) {
      b.email = v;
    })), TK.field("Website", b.website, chR(function(v) {
      b.website = v;
    })), pro ? h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: T("Accent color") }), color]) : null]), defRow]), fold("Client (owner)", false, [h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Company or name", o.company || d.project.client || "", chR(function(v) {
      o.company = v;
    }), { cls: "tk-field-2" }), TK.field("Contact name", o.contact, chR(function(v) {
      o.contact = v;
    })), TK.field("Phone", o.phone, chR(function(v) {
      o.phone = v;
    })), TK.field("Address", o.address, chR(function(v) {
      o.address = v;
    }), { cls: "tk-field-2" }), TK.field("Email", o.email, chR(function(v) {
      o.email = v;
    }))])]), fold("Project and dates", false, [h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Proposal no.", pr.number, chR(function(v) {
      pr.number = v;
    })), t.form ? null : TK.field("Cover title", pr.title || t.title, chR(function(v) {
      pr.title = v;
    }), { cls: "tk-field-2" }), TK.field("Job location", pr.location || d.project.address || "", chR(function(v) {
      pr.location = v;
    }), { cls: "tk-field-2" }), TK.field("Estimated start", pr.start, chR(function(v) {
      pr.start = v;
    }), { type: "date" }), TK.field("Estimated finish", pr.finish, chR(function(v) {
      pr.finish = v;
    }), { type: "date" }), TK.field("Valid for (days)", pr.validity, chR(function(v) {
      pr.validity = v;
    }), { type: "number" }), (function() {
      var cb = h("input", { type: "checkbox", checked: pr.schedule !== false });
      cb.addEventListener("change", function() {
        pr.schedule = cb.checked;
        on();
        redraw();
      });
      return h("label", { className: "tk-check tk-field-2" }, [cb, h("span", { text: T("Include the proposed schedule (from Master schedule)") })]);
    })(), t.form ? TK.field("Price shown to the client", pr.view, chR(function(v) {
      pr.view = v;
    }), { options: [["total", T("Total price only")], ["category", T("Totals by category")], ["detailed", T("Full cost breakdown (materials, labor, other)")]], cls: "tk-field-2" }) : null].filter(Boolean))]), t.form ? null : fold("Sections", false, [h("p", { className: "tk-mini-hint", style: "margin:0 0 6px", text: T("Untick a section to leave it out. Open one to edit it.") })].concat(t.sections.map(sectionEditor))), fold("Wording", false, [h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [reg("intro", TK.field(t.form ? "Opening line" : "Scope introduction", pr.intro, chR(function(v) {
      pr.intro = v;
    }), { rows: 2, wide: true })), t.lease ? null : reg("inclusions", TK.field("Inclusions (one per line)", pr.inclusions, chR(function(v) {
      pr.inclusions = v;
    }), { rows: 3, wide: true })), t.lease ? null : reg("exclusions", TK.field("Exclusions (one per line)", pr.exclusions, chR(function(v) {
      pr.exclusions = v;
      pr.exclusionsEdited = true;
    }), { rows: 3, wide: true })), reg("payment", TK.field("Payment terms", pr.payment, chR(function(v) {
      pr.payment = v;
    }), { rows: 2, wide: true })), reg("terms", TK.field(t.form ? "Agreement terms (one per line)" : "Terms and conditions (one per line)", pr.terms, chR(function(v) {
      pr.terms = v;
    }), { rows: 4, wide: true }))].filter(Boolean))]), fold("Signature", false, [h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Signed by", b.signer || b.contact || "", chR(function(v) {
      b.signer = v;
    })), TK.field("Title", b.signerTitle, chR(function(v) {
      b.signerTitle = v;
    }), { placeholder: "e.g. Estimator, Owner" })]), sigBox])].filter(Boolean));
    body.appendChild(h("div", { className: "tk-grid2 tk-prop" }, [TK.barCard("Proposal", [TK.btn("Print / save PDF", function() {
      printDoc(preview.firstChild, d.project.name);
    }, "btn btn-primary btn-sm")], [TK.about("Pick a template, add your logo and company details, and fill in the sections. The preview updates as you type; then print it or save it as a PDF. Prices come from your estimate with your markups built in. “Save as my default letterhead” reuses your logo and details on new proposals."), editor]), h("div", { className: "tk-prop-preview" }, [h("div", { className: "tk-pp-hintrow" }, [h("p", { className: "tk-pp-hint", text: T("This is what the client gets. Click any text on the page to edit it.") }), zoomBtn]), preview])]));
    refreshers.push(function(c) {
      lastC = c;
      redraw();
    });
  }
  TK.proposalStep = step;
})();
