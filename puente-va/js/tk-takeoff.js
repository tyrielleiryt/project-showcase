(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var COLORS = ["#e4572e", "#2f5fd0", "#17a398", "#d9a441", "#8e44ad", "#c2185b", "#2e7d32", "#ef6c00"];
  var MAX_PIXELS = 16e6;
  var PDF_PRESETS = [["", "Choose a scale…"], [1 / (0.0625 * 72), `1/16" = 1'-0"`], [1 / (0.125 * 72), `1/8" = 1'-0"`], [1 / (0.1875 * 72), `3/16" = 1'-0"`], [1 / (0.25 * 72), `1/4" = 1'-0"`], [1 / (0.375 * 72), `3/8" = 1'-0"`], [1 / (0.5 * 72), `1/2" = 1'-0"`], [1 / (0.75 * 72), `3/4" = 1'-0"`], [1 / 72, `1" = 1'-0"`], [1 / (1.5 * 72), `1 1/2" = 1'-0"`], [1 / (3 * 72), `3" = 1'-0"`], [10 / 72, `1" = 10' (engineering)`], [20 / 72, `1" = 20'`], [30 / 72, `1" = 30'`], [40 / 72, `1" = 40'`], [50 / 72, `1" = 50'`], [100 / 72, `1" = 100'`], [50 / 72 / 12, "1:50 (metric)"], [100 / 72 / 12, "1:100 (metric)"], [200 / 72 / 12, "1:200 (metric)"]];
  var DB = null;
  function idb() {
    if (DB) return DB;
    DB = new Promise(function(resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("no-idb"));
        return;
      }
      var req = indexedDB.open("pv-toolkit", 1);
      req.onupgradeneeded = function() {
        req.result.createObjectStore("plans");
      };
      req.onsuccess = function() {
        resolve(req.result);
      };
      req.onerror = function() {
        reject(req.error);
      };
    });
    return DB;
  }
  function idbDo(mode, fn) {
    return idb().then(function(db) {
      return new Promise(function(resolve, reject) {
        var tx = db.transaction("plans", mode), st = tx.objectStore("plans"), r = fn(st);
        tx.oncomplete = function() {
          resolve(r && r.result);
        };
        tx.onerror = function() {
          reject(tx.error);
        };
      });
    });
  }
  function putPlan(id, rec) {
    return idbDo("readwrite", function(st) {
      return st.put(rec, id);
    });
  }
  function getPlan(id) {
    return idbDo("readonly", function(st) {
      return st.get(id);
    });
  }
  function getPlanOrSample(key, f) {
    return getPlan(key).then(function(rec) {
      if (rec && rec.blob || !f || !f.src) return rec;
      return fetch(f.src, { credentials: "same-origin" }).then(function(r) {
        if (!r.ok) throw new Error("sample");
        return r.blob();
      }).then(function(blob) {
        var rec2 = { name: f.name, type: blob.type || "image/png", size: blob.size, blob };
        return putPlan(key, rec2).catch(function() {
        }).then(function() {
          return rec2;
        });
      }).catch(function() {
        return rec;
      });
    });
  }
  function delPlan(id) {
    return idbDo("readwrite", function(st) {
      return st.delete(id);
    });
  }
  function delAllPlans(estId) {
    return idbDo("readwrite", function(st) {
      var req = st.openCursor();
      req.onsuccess = function() {
        var c = req.result;
        if (!c) return;
        var k = String(c.key);
        if (k === estId || k.indexOf(estId + "/") === 0) c.delete();
        c.continue();
      };
      return req;
    });
  }
  var pdfLib = null;
  function loadPdfJs() {
    if (!pdfLib) {
      pdfLib = import(window.PVBASE + "vendor/pdfjs/pdf.min.mjs").then(function(lib) {
        lib.GlobalWorkerOptions.workerSrc = window.PVBASE + "vendor/pdfjs/pdf.worker.min.mjs";
        return lib;
      });
    }
    return pdfLib;
  }
  function openFile(blob, type) {
    if (/pdf/.test(type) || /\.pdf$/i.test(blob.name || "")) {
      return Promise.all([loadPdfJs(), blob.arrayBuffer()]).then(function(r) {
        return r[0].getDocument({ data: new Uint8Array(r[1]), cMapUrl: window.PVBASE + "vendor/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: window.PVBASE + "vendor/pdfjs/standard_fonts/", isEvalSupported: false }).promise;
      }).then(function(pdf) {
        var cache = {};
        function page(p) {
          return cache[p] || (cache[p] = pdf.getPage(p));
        }
        return { kind: "pdf", pages: pdf.numPages, size: function(p) {
          return page(p).then(function(pg) {
            var v = pg.getViewport({ scale: 1 });
            return { w: v.width, h: v.height };
          });
        }, render: function(p, scale, canvas, ctx) {
          return page(p).then(function(pg) {
            var v = pg.getViewport({ scale });
            canvas.width = Math.floor(v.width);
            canvas.height = Math.floor(v.height);
            var task = pg.render({ canvasContext: ctx, viewport: v });
            return task.promise.then(function() {
              return task;
            });
          });
        } };
      });
    }
    return createImageBitmap(blob).then(function(bmp) {
      return { kind: "image", pages: 1, size: function() {
        return Promise.resolve({ w: bmp.width, h: bmp.height });
      }, render: function(p, scale, canvas, ctx) {
        canvas.width = Math.floor(bmp.width * scale);
        canvas.height = Math.floor(bmp.height * scale);
        ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
        return Promise.resolve();
      } };
    });
  }
  function dist(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  function polyLen(pts) {
    var s = 0;
    for (var i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]);
    return s;
  }
  function polyArea(pts) {
    var s = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(s) / 2;
  }
  function ftIn(ft) {
    if (!isFinite(ft)) return "";
    var whole = Math.floor(ft), inches = Math.round((ft - whole) * 12);
    if (inches === 12) {
      whole++;
      inches = 0;
    }
    return whole + "'-" + inches + '"';
  }
  function normalize(t) {
    if (!t.files) {
      t.files = [];
      if (t.plan) t.files.push({ id: "f1", name: t.plan.name, size: t.plan.size, kind: t.plan.kind, pages: t.plan.pages || 1, pageData: t.pages || {} });
      t.items.forEach(function(i) {
        i.marks.forEach(function(m) {
          if (!m.file) m.file = "f1";
        });
      });
      t.activeFile = t.files[0] ? "f1" : null;
      t.filePage = t.files[0] ? { f1: typeof t.lastPage === "number" ? t.lastPage : 1 } : {};
      delete t.plan;
      delete t.pages;
      delete t.lastPage;
      t.v = 2;
    }
    t.filePage = t.filePage || {};
    t.items.forEach(function(i) {
      if (i.kind === "linear" && !i.openings) i.openings = [];
    });
    t.markups = t.markups || [];
    return t;
  }
  function traceRoom(img, W, H, sx, sy, gap, thr) {
    var n = W * H, wall = new Uint8Array(n), i, x, y;
    for (i = 0; i < n; i++) {
      var r = img[i * 4], g = img[i * 4 + 1], b = img[i * 4 + 2], a = img[i * 4 + 3];
      wall[i] = a > 40 && 0.3 * r + 0.59 * g + 0.11 * b < thr ? 1 : 0;
    }
    if (gap > 0) {
      var tmp = new Uint8Array(n);
      for (y = 0; y < H; y++) {
        var run = -1e9;
        for (x = 0; x < W; x++) {
          if (wall[y * W + x]) run = x;
          tmp[y * W + x] = x - run <= gap ? 1 : 0;
        }
        run = 1e9;
        for (x = W - 1; x >= 0; x--) {
          if (wall[y * W + x]) run = x;
          if (run - x <= gap) tmp[y * W + x] = 1;
        }
      }
      for (x = 0; x < W; x++) {
        var rr = -1e9;
        for (y = 0; y < H; y++) {
          if (tmp[y * W + x]) rr = y;
          wall[y * W + x] = y - rr <= gap ? 1 : 0;
        }
        rr = 1e9;
        for (y = H - 1; y >= 0; y--) {
          if (tmp[y * W + x]) rr = y;
          if (rr - y <= gap) wall[y * W + x] = 1;
        }
      }
    }
    sx = Math.round(sx);
    sy = Math.round(sy);
    if (sx < 1 || sy < 1 || sx >= W - 1 || sy >= H - 1) return { error: "outside" };
    if (wall[sy * W + sx]) return { error: "on_line" };
    var fill = new Uint8Array(n), stack = [sy * W + sx], count = 0, edge = false;
    fill[sy * W + sx] = 1;
    while (stack.length) {
      var k = stack.pop();
      count++;
      var kx = k % W, ky = (k - kx) / W;
      if (kx === 0 || ky === 0 || kx === W - 1 || ky === H - 1) {
        edge = true;
        break;
      }
      var nb = [k - 1, k + 1, k - W, k + W];
      for (var q = 0; q < 4; q++) {
        var m = nb[q];
        if (!fill[m] && !wall[m]) {
          fill[m] = 1;
          stack.push(m);
        }
      }
    }
    if (edge || count > n * 0.6) return { error: "leak" };
    if (count < 30) return { error: "tiny" };
    var start = -1;
    for (i = 0; i < n; i++) if (fill[i]) {
      start = i;
      break;
    }
    var dirs = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
    var px = start % W, py = (start - px) / W, cx = px, cy = py, back = 0, out = [[cx, cy]], guard = n * 2;
    do {
      var found = false;
      for (var s2 = 0; s2 < 8; s2++) {
        var di = (back + 1 + s2) % 8, nx = cx + dirs[di][0], ny = cy + dirs[di][1];
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && fill[ny * W + nx]) {
          back = (di + 4) % 8;
          cx = nx;
          cy = ny;
          out.push([cx, cy]);
          found = true;
          break;
        }
      }
      if (!found) break;
    } while ((cx !== px || cy !== py) && --guard > 0);
    var far = 0, fd = -1;
    out.forEach(function(q2, qi) {
      var dd = dist(out[0], q2);
      if (dd > fd) {
        fd = dd;
        far = qi;
      }
    });
    var simple = rdp(out.slice(0, far + 1), 1.2).slice(0, -1).concat(rdp(out.slice(far), 1.2));
    if (simple.length > 3 && dist(simple[0], simple[simple.length - 1]) < 1.5) simple.pop();
    if (simple.length < 3) return { error: "tiny" };
    return { pts: offsetPoly(simple, gap + 0.5) };
  }
  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    var a = pts[0], b = pts[pts.length - 1], dmax = 0, idx = 0;
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      var d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
      if (d > dmax) {
        dmax = d;
        idx = i;
      }
    }
    if (dmax > eps) {
      var l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps);
      return l.slice(0, -1).concat(r);
    }
    return [a, b];
  }
  function offsetPoly(pts, d) {
    var sa = 0;
    for (var i = 0; i < pts.length; i++) {
      var a0 = pts[i], b0 = pts[(i + 1) % pts.length];
      sa += a0[0] * b0[1] - b0[0] * a0[1];
    }
    var sign = sa > 0 ? 1 : -1;
    return pts.map(function(p, i2) {
      var prev = pts[(i2 - 1 + pts.length) % pts.length], next = pts[(i2 + 1) % pts.length];
      var n1 = norm([p[1] - prev[1], prev[0] - p[0]]), n2 = norm([next[1] - p[1], p[0] - next[0]]);
      var bx = n1[0] + n2[0], by = n1[1] + n2[1], bl = Math.hypot(bx, by) || 1;
      var cos = Math.max(0.35, (n1[0] * n2[0] + n1[1] * n2[1] + 1) / 2);
      var k = sign * d / Math.sqrt(cos);
      return [p[0] + bx / bl * k, p[1] + by / bl * k];
    });
    function norm(v) {
      var l = Math.hypot(v[0], v[1]) || 1;
      return [v[0] / l, v[1] / l];
    }
  }
  var TEMPLATES = [["General", [["Building footprint", "area"], ["Rooms (floor area)", "area"], ["Doors", "count"], ["Windows", "count"], ["Building perimeter", "linear"], ["Gross floor area", "area"], ["Roof area (plan view)", "area"], ["Temporary fencing", "linear"], ["Dumpsters", "count"], ["Portable toilets", "count"]]], ["Demolition", [["Wall demolition", "linear", { height: 8 }], ["Floor covering removal", "area"], ["Ceiling removal", "area"], ["Concrete slab removal", "area", { depth: 4 }], ["Roofing tear-off", "area", { pitch: 6 }], ["Door removal", "count"], ["Window removal", "count"], ["Fixture removal", "count"], ["Saw cutting", "linear"]]], ["Sitework", [["Clearing and grubbing", "area"], ['Topsoil strip 6"', "area", { depth: 6 }], ["Excavation (area × depth)", "area", { depth: 12 }], ["Fill and compaction", "area", { depth: 12 }], ["Trenching", "linear", { width: 18, depth: 36 }], ["Fine grading", "area"], ['Gravel base 4"', "area", { depth: 4 }], ["Asphalt paving", "area", { depth: 3 }], ["Parking striping", "linear"], ["Parking stalls", "count"], ["Wheel stops", "count"], ["Bollards", "count"], ["Silt fence", "linear"], ["Construction entrance", "count"], ["Chain-link fence", "linear", { spacing: 10 }], ["Wood privacy fence", "linear", { height: 6, spacing: 8 }], ["Retaining wall", "linear", { height: 4 }]]], ["Utilities", [["Water service line", "linear", { width: 18, depth: 48 }], ["Sanitary sewer line", "linear", { width: 24, depth: 60 }], ["Storm drain pipe", "linear", { width: 24, depth: 48 }], ["Manholes", "count"], ["Catch basins / inlets", "count"], ["Cleanouts", "count"], ["Fire hydrants", "count"], ["Underground electrical", "linear", { width: 12, depth: 30 }], ["Gas line", "linear", { width: 12, depth: 24 }]]], ["Landscaping", [["Sod", "area"], ["Seeding", "area"], ['Mulch beds 3"', "area", { depth: 3 }], ["Trees", "count"], ["Shrubs", "count"], ["Landscape edging", "linear"], ["Irrigation lines", "linear"], ["Irrigation heads", "count"], ["Pavers", "area"]]], ["Concrete", [['Slab on grade 4"', "area", { depth: 4 }], ['Slab on grade 6"', "area", { depth: 6 }], ["Vapor barrier", "area"], ["Wire mesh", "area"], ["Rebar (linear runs)", "linear", { spacing: 1 }], ['Continuous footing 20"×10"', "linear", { width: 20, depth: 10 }], ["Thickened slab edge", "linear", { width: 12, depth: 12 }], ["Grade beams", "linear", { width: 12, depth: 24 }], ["Spread footings", "count", { w: 3, h: 3 }], ['Foundation wall 8"', "linear", { height: 8 }], ["Concrete columns", "count"], ["Elevated slab", "area", { depth: 6 }], ['Sidewalk 4"', "area", { depth: 4 }], ['Driveway 6"', "area", { depth: 6 }], ["Concrete steps", "count"], ["Curb and gutter", "linear"], ["Control joints", "linear"], ["Piers / columns", "count"]]], ["Masonry", [['CMU wall 8"', "linear", { height: 8 }], ['CMU wall 12"', "linear", { height: 8 }], ["Brick veneer", "linear", { height: 8 }], ["Stone veneer", "area"], ["Bond beams", "linear"], ["Grouted cells (vertical)", "count", { lf: 8 }], ["Lintels", "count", { lf: 5 }], ["Cap / coping", "linear"], ["Stucco", "area"]]], ["Metals", [["Steel columns", "count"], ["Steel beams", "linear", null, true], ["Steel joists", "linear", null, true], ["Metal deck", "area"], ["Lintels (steel)", "count", { lf: 5 }], ["Handrail", "linear"], ["Guardrail", "linear"], ["Metal stairs", "count"], ["Embed plates", "count"], ["Bollards (steel)", "count"]]], ["Wood & framing", [["Exterior walls 2×6", "linear", { height: 9, spacing: 1.333 }], ["Interior walls 2×4", "linear", { height: 9, spacing: 1.333 }], ["Bearing walls 2×6", "linear", { height: 9, spacing: 1.333 }], ["Top and bottom plates", "linear"], ["Floor joists", "area", { spacing: 1.333 }], ["Ceiling joists", "area", { spacing: 2 }], ["Roof trusses", "linear", { spacing: 2 }], ["Rafters", "area", { spacing: 1.333, pitch: 6 }], ["Beams / girders", "linear", null, true], ["Floor sheathing", "area"], ["Wall sheathing", "linear", { height: 9 }], ["Roof sheathing", "area", { pitch: 6 }], ["Headers", "count", { lf: 4 }], ["Blocking", "linear"], ["Hold-downs / straps", "count"], ["Fascia board", "linear"], ["Soffit", "area"], ["Deck boards", "area"], ["Deck railing", "linear"]]], ["Cabinets & casework", [["Cabinets (base)", "linear"], ["Cabinets (wall)", "linear"], ["Tall cabinets / pantry", "count"], ["Countertops", "linear"], ["Countertop area", "area"], ["Backsplash", "linear", { height: 1.5 }], ["Vanities", "count"], ["Closet shelving", "linear"], ["Shelving", "linear"], ["Baseboard trim", "linear"], ["Crown molding", "linear"], ["Door casing", "count", { lf: 17 }], ["Window casing", "count", { lf: 16 }], ["Chair rail", "linear"]]], ["Roofing & insulation", [["Roofing shingles", "area", { pitch: 6 }], ["Metal roofing", "area", { pitch: 4 }], ["Membrane roofing (TPO/EPDM)", "area"], ["Roofing underlayment", "area", { pitch: 6 }], ["Ice and water shield", "linear", { height: 3 }], ["Drip edge", "linear"], ["Ridge cap", "linear"], ["Hip and valley", "linear"], ["Roof vents", "count"], ["Skylights", "count"], ["Gutters", "linear"], ["Downspouts", "count", { lf: 10 }], ["Flashing", "linear"], ["Wall insulation", "linear", { height: 9 }], ["Attic insulation", "area"], ["Rigid insulation", "area"], ["Spray foam", "area"], ["House wrap", "linear", { height: 9 }], ["Waterproofing (foundation)", "linear", { height: 8 }], ["Sealants / caulking", "linear"]]], ["Siding & exterior", [["Vinyl siding", "linear", { height: 9 }], ["Fiber cement siding", "linear", { height: 9 }], ["Wood siding", "linear", { height: 9 }], ["Exterior trim", "linear"], ["Corner boards", "count", { lf: 9 }], ["Shutters", "count"], ["Exterior paint (walls)", "linear", { height: 9 }]]], ["Doors & windows", [["Interior doors", "count", { w: 3, h: 7 }], ["Exterior doors", "count", { w: 3, h: 7 }], ["Double doors", "count", { w: 6, h: 7 }], ["Sliding patio doors", "count", { w: 6, h: 7 }], ["Garage doors", "count", { w: 16, h: 7 }], ["Overhead / roll-up doors", "count", { w: 10, h: 10 }], ["Hollow metal frames", "count"], ["Door hardware sets", "count"], ["Closers", "count"], ["Windows", "count", { w: 4, h: 4 }], ["Storefront glazing", "linear", { height: 8 }], ["Curtain wall", "area"], ["Mirrors", "count"]]], ["Finishes", [["Drywall walls (both sides)", "linear", { height: 9 }], ["Drywall walls (one side)", "linear", { height: 9 }], ["Drywall ceilings", "area"], ["Moisture-resistant drywall", "area"], ["Corner bead", "linear"], ["Paint walls", "linear", { height: 9 }], ["Paint ceilings", "area"], ["Paint doors", "count"], ["Paint trim", "linear"], ["Carpet", "area"], ["Carpet tile", "area"], ["Vinyl plank flooring", "area"], ["Sheet vinyl", "area"], ["VCT tile", "area"], ["Hardwood flooring", "area"], ["Laminate flooring", "area"], ["Ceramic tile floor", "area"], ["Porcelain tile", "area"], ["Wall tile", "linear", { height: 4 }], ["Shower tile", "area"], ["Rubber base", "linear"], ["Floor transitions", "count"], ["Epoxy flooring", "area"], ["Polished concrete", "area"], ["Acoustic ceiling", "area"], ["Ceiling grid", "area"], ["Wallcovering", "linear", { height: 9 }], ["FRP panels", "linear", { height: 4 }]]], ["Specialties", [["Toilet partitions", "count"], ["Toilet accessories", "count"], ["Grab bars", "count"], ["Signage", "count"], ["Fire extinguishers", "count"], ["Fire extinguisher cabinets", "count"], ["Lockers", "count"], ["Corner guards", "count", { lf: 4 }], ["Mailboxes", "count"], ["Window blinds", "count"], ["Appliances", "count"]]], ["Fire protection", [["Sprinkler heads", "count"], ["Sprinkler piping", "linear"], ["Fire alarm devices", "count"], ["Smoke detectors", "count"], ["Fire caulking / firestopping", "count"], ["Fire-rated walls", "linear", { height: 9 }]]], ["Plumbing", [["Plumbing fixtures", "count"], ["Toilets", "count"], ["Lavatories / sinks", "count"], ["Kitchen sinks", "count"], ["Showers / tubs", "count"], ["Floor drains", "count"], ["Hose bibs", "count"], ["Water piping", "linear"], ["Drain piping", "linear"], ["Vent piping", "linear"], ["Gas piping", "linear"], ["Water heaters", "count"], ["Pipe insulation", "linear"]]], ["HVAC", [["Ductwork", "linear"], ["Flex duct", "linear"], ["Supply diffusers", "count"], ["Return grilles", "count"], ["Exhaust fans", "count"], ["Thermostats", "count"], ["Refrigerant lines", "linear"], ["Condensate lines", "linear"], ["HVAC units", "count"], ["Mini-split heads", "count"], ["Duct insulation", "linear"]]], ["Electrical", [["Receptacles", "count"], ["GFCI receptacles", "count"], ["Switches", "count"], ["Dimmers", "count"], ["Light fixtures", "count"], ["Recessed lights", "count"], ["Exterior lights", "count"], ["Exit / emergency lights", "count"], ["Ceiling fans", "count"], ["Junction boxes", "count"], ["Conduit / wire runs", "linear"], ["Romex / cable runs", "linear"], ["Panels", "count"], ["Disconnects", "count"], ["Meters", "count"], ["Generators", "count"], ["Solar panels", "count"], ["EV chargers", "count"]]], ["Low voltage", [["Data outlets", "count"], ["Data cabling", "linear"], ["TV / coax outlets", "count"], ["Security cameras", "count"], ["Access control readers", "count"], ["Speakers", "count"], ["Doorbells / intercoms", "count"], ["Wi-Fi access points", "count"]]]];
  function scaleOf(t, m) {
    var f = t.files.filter(function(x) {
      return x.id === m.file;
    })[0];
    var pd = f && f.pageData[m.page];
    return pd && pd.scale ? pd.scale : 0;
  }
  function openingCount(op) {
    return op.marks.reduce(function(n, m) {
      return n + m.pts.length;
    }, 0) + Math.max(0, TK.num(op.extra));
  }
  function dimsOf(item) {
    return item.dims || (item.dims = {});
  }
  function totals(t, item) {
    var dm = dimsOf(item), spacing = TK.num(dm.spacing);
    var out = { LF: 0, SF: 0, EA: 0, gross: 0, deducted: 0, openings: 0, perimeter: 0, pieces: 0, unscaled: false };
    item.marks.forEach(function(m) {
      if (item.kind === "count") {
        out.EA += m.pts.length;
        return;
      }
      var s = scaleOf(t, m);
      if (!s) {
        out.unscaled = true;
        return;
      }
      if (item.kind === "linear") {
        var len = polyLen(m.pts) * s;
        out.LF += len;
        if (spacing > 0) out.pieces += Math.floor(len / spacing + 1e-9) + 1;
      } else if (item.kind === "area") {
        var a = polyArea(m.pts) * s * s;
        if (m.deduct) out.deducted += a;
        else {
          out.gross += a;
          out.perimeter += (polyLen(m.pts) + dist(m.pts[m.pts.length - 1], m.pts[0])) * s;
        }
      }
    });
    if (item.kind === "area") out.SF = Math.max(0, out.gross - out.deducted);
    if (item.kind === "linear" && TK.num(item.height) > 0) {
      out.gross = out.LF * TK.num(item.height);
      (item.openings || []).forEach(function(op) {
        out.openings += TK.num(op.w) * TK.num(op.h) * openingCount(op);
      });
      out.SF = Math.max(0, out.gross - out.openings);
    }
    return out;
  }
  function available(item) {
    var dm = dimsOf(item), list = [];
    function add(key, unit, label) {
      list.push({ key, unit, label });
    }
    if (item.kind === "linear") {
      add("LF", "LF", "Length");
      if (TK.num(item.height) > 0) {
        add("SF", "SF", "Wall area (net of openings)");
        add("SY", "SY", "Wall area in square yards");
      }
      if (TK.num(dm.width) > 0 && TK.num(dm.depth) > 0) add("CY", "CY", "Volume (width × depth)");
      if (TK.num(dm.spacing) > 0) add("EA", "EA", "Pieces at the spacing");
    } else if (item.kind === "area") {
      add("SF", "SF", "Area (flat)");
      if (TK.num(dm.pitch) > 0) add("SFP", "SF", "Roof area (sloped)");
      add("SQ", "SQ", TK.num(dm.pitch) > 0 ? "Roofing squares (sloped area ÷ 100)" : "Squares (area ÷ 100)");
      add("SY", "SY", "Square yards (area ÷ 9)");
      if (TK.num(dm.depth) > 0) add("CY", "CY", "Volume (area × depth)");
      add("PLF", "LF", "Perimeter (edges)");
    } else {
      add("EA", "EA", "Count");
      if (TK.num(dm.w) > 0 && TK.num(dm.h) > 0) add("SF", "SF", "Area (count × size)");
      if (TK.num(dm.lf) > 0) add("LF", "LF", "Length (count × length each)");
    }
    return list;
  }
  function outputs(t, item) {
    var q = totals(t, item), dm = dimsOf(item);
    var pitchF = Math.sqrt(1 + Math.pow(TK.num(dm.pitch) / 12, 2));
    var val = { linear: { LF: q.LF, SF: q.SF, SY: q.SF / 9, CY: q.LF * TK.num(dm.width) / 12 * TK.num(dm.depth) / 12 / 27, EA: q.pieces }, area: { SF: q.SF, SFP: q.SF * pitchF, SQ: (TK.num(dm.pitch) > 0 ? q.SF * pitchF : q.SF) / 100, SY: q.SF / 9, CY: q.SF * TK.num(dm.depth) / 12 / 27, PLF: q.perimeter }, count: { EA: q.EA, SF: q.EA * TK.num(dm.w) * TK.num(dm.h), LF: q.EA * TK.num(dm.lf) } }[item.kind];
    return available(item).map(function(o) {
      return { key: o.key, unit: o.unit, label: o.label, value: val[o.key] || 0 };
    });
  }
  function mainQty(t, item) {
    var o = outputs(t, item)[0];
    return [o.value, o.unit];
  }
  var DEFAULT_NAMES = ["New length", "New area", "New count", "Nueva longitud", "Nueva área", "Nuevo conteo"];
  function pickOutput(item, a) {
    var list = available(item);
    var fits = a ? list.filter(function(o) {
      return o.unit === a.unit;
    }) : list;
    if (!fits.length) return null;
    return fits.filter(function(o) {
      return o.key === item.use;
    })[0] || (a && a.unit === "SF" && fits.filter(function(o) {
      return o.key === "SFP";
    })[0] && /roof/i.test(a.cat + " " + a.name) ? fits.filter(function(o) {
      return o.key === "SFP";
    })[0] : null) || fits[0];
  }
  function unitProblem(item, a) {
    if (!a || pickOutput(item, a)) return "";
    var u = a.unit, k = item.kind;
    if (u === "CY") return k === "linear" ? "Add a width and depth (inches) below to get cubic yards." : k === "area" ? "Add a depth / thickness (inches) below to get cubic yards." : "Counts can't give cubic yards. Pick another assembly or a custom line.";
    if ((u === "SF" || u === "SY") && k === "linear") return "Add the wall height below to get square feet.";
    if (u === "SF" && k === "count") return "Add a size each (width × height) below to get square feet.";
    if (u === "LF" && k === "count") return "Add a length each below to get linear feet.";
    if (u === "EA" && k === "linear") return "Add a spacing below to get pieces.";
    return "This item can't give that unit. Pick another assembly or a custom line.";
  }
  var CAT_GUESS = [["Plumbing", /plumb|toilet|lavator|sink|shower|\btubs?\b|floor drain|hose bib|water piping|drain piping|water heater|faucet/], ["Site work", /clearing|grubbing|topsoil|excavat|fill and|compaction|grading|trench|\bsod\b|seeding|mulch|landscap|paver|irrigation|\btrees?\b|\bshrubs?\b|manhole|catch basin|inlet|sewer|storm drain|water service/], ["Doors & windows", /\bdoors?\b|window|skylight|garage/], ["Concrete", /slab|footing|concrete|rebar|wire mesh|vapor barrier|grade beam|stem wall|\bpiers?\b|curb|sidewalk|cmu|masonry|brick|\bblock|grout|lintel/], ["Roofing", /roof|shingle|underlayment|ice and water|flashing|gutter|downspout|fascia|soffit|\bridge|\beaves?\b/], ["Insulation", /insulation|\bbatts?\b|spray foam/], ["Drywall", /drywall|gypsum|corner bead|joint compound/], ["Painting", /paint|primer|\bstain/], ["Flooring", /flooring|\btiles?\b|carpet|hardwood|laminate|vinyl plank|\blvt\b|baseboard/], ["Cabinets", /cabinet|countertop|backsplash|vanit|casework|closet/], ["Electrical", /receptacle|switch|dimmer|light|outlet|panel|conduit|wiring|circuit|smoke|doorbell|\bexit\b/], ["HVAC", /\bduct|diffuser|grille|hvac|thermostat|refrigerant|condensate|furnace|exhaust fan|air handler/], ["Exterior", /siding|stucco|veneer|exterior trim|corner board|shutter/], ["Framing", /\b2\s?[×x]\s?\d|\bstuds?\b|framing|joist|rafter|truss|\bplates?\b|header|sheathing|lumber|walls?\b/]];
  function catFor(item) {
    var n = String(item.name || "").toLowerCase();
    if (DEFAULT_NAMES.map(function(x) {
      return x.toLowerCase();
    }).indexOf(n.trim()) !== -1) return "General";
    for (var i = 0; i < CAT_GUESS.length; i++) if (CAT_GUESS[i][1].test(n)) return CAT_GUESS[i][0];
    return "General";
  }
  function zoneSplit(t, item, key) {
    if (!t.zones || !t.zones.length) return [];
    var ids = t.zones.map(function(z) {
      return z.id;
    }).concat([""]);
    return ids.map(function(zid) {
      var c = JSON.parse(JSON.stringify(item)), inZ = function(m) {
        return (m.zone || "") === zid;
      };
      c.marks = c.marks.filter(inZ);
      (c.openings || []).forEach(function(op) {
        op.marks = op.marks.filter(inZ);
        op.extra = 0;
      });
      if (!c.marks.length) return null;
      var outs = outputs(t, c), o = key && outs.filter(function(x) {
        return x.key === key;
      })[0] || outs[0];
      var z = t.zones.filter(function(x) {
        return x.id === zid;
      })[0];
      return { id: zid, name: z ? z.name : "No zone", value: o ? o.value : 0, unit: o ? o.unit : "" };
    }).filter(Boolean);
  }
  TK.takeoffZoneSplit = zoneSplit;
  function syncBoq(d) {
    var t = d.takeoff;
    if (!t) return;
    normalize(t);
    var live = {};
    t.items.forEach(function(item) {
      live[item.id] = true;
      var lines = d.boq.filter(function(l) {
        return l.takeoff && l.takeoff.item === item.id;
      });
      if (item.asm === void 0) item.asm = lines[0] && lines[0].type === "asm" ? lines[0].asm : "";
      var line = lines[0];
      if (!line) {
        line = { id: TK.uid() };
        d.boq.push(line);
      }
      lines.slice(1).forEach(function(x) {
        d.boq.splice(d.boq.indexOf(x), 1);
      });
      var a = item.asm ? d.assemblies.filter(function(x) {
        return x.id === item.asm;
      })[0] : null;
      var outs = outputs(t, item);
      var o = pickOutput(item, a);
      var qty = o ? (outs.filter(function(x) {
        return x.key === o.key;
      })[0] || {}).value || 0 : 0;
      var zs = zoneSplit(t, item, o && o.key);
      var zoneTxt = zs.length > 1 || zs.length === 1 && zs[0].id ? " · " + zs.map(function(z) {
        return z.name + " " + TK.fixed(z.value, z.unit === "EA" ? 0 : 1);
      }).join(", ") : "";
      if (a) {
        line.type = "asm";
        line.asm = a.id;
        line.note = T("Takeoff:") + " " + item.name + zoneTxt;
      } else {
        line.type = "sub";
        if (line.autoCat === void 0 && line.cat === "General") line.autoCat = true;
        if (!line.cat || line.autoCat) {
          line.cat = catFor(item);
          line.autoCat = true;
        }
        line.desc = item.name;
        line.unit = o ? o.unit : "EA";
        line.cost = line.cost === void 0 ? 0 : line.cost;
      }
      line.takeoff = { item: item.id, use: o ? o.key : "" };
      line.qty = Math.round(qty * 100) / 100;
    });
    for (var i = d.boq.length - 1; i >= 0; i--) if (d.boq[i].takeoff && !live[d.boq[i].takeoff.item]) d.boq.splice(i, 1);
  }
  TK.takeoffOutputs = function(d, item) {
    return outputs(d.takeoff, item);
  };
  TK.takeoffItem = function(d, line) {
    return d.takeoff && line.takeoff ? d.takeoff.items.filter(function(i) {
      return i.id === line.takeoff.item;
    })[0] || null : null;
  };
  TK.takeoffSync = syncBoq;
  TK.takeoff = { mount, forget: function(id) {
    delAllPlans(id).catch(function() {
    });
  } };
  function mount(body, d, on, estId) {
    var t = normalize(d.takeoff || (d.takeoff = { v: 2, files: [], activeFile: null, filePage: {}, items: [], active: null }));
    var state = { docs: {}, doc: null, page: 1, zoom: 1, tool: "pan", drawing: null, cal: null, size: { w: 1, h: 1 }, deduct: false, opening: null, snap: true, ortho: false, sel: null, dragPt: null, moved: false, snapHit: null, leftTab: "pages", rightTab: "items", temp: null, pointer: null, gap: 3.5, mkColor: "#e53935", thumbs: {}, fillCache: {}, tplOpen: {} };
    var hist = [JSON.stringify(t)], fut = [], histTimer = null;
    function snapshotNow() {
      clearTimeout(histTimer);
      histTimer = null;
      var js = JSON.stringify(t);
      if (js !== hist[hist.length - 1]) {
        hist.push(js);
        if (hist.length > 80) hist.shift();
        fut = [];
      }
    }
    function changed() {
      syncBoq(d);
      on();
      clearTimeout(histTimer);
      histTimer = setTimeout(function() {
        snapshotNow();
        drawTools();
      }, 350);
    }
    function restore(js) {
      var keep2 = { activeFile: t.activeFile, filePage: t.filePage };
      var o = JSON.parse(js);
      Object.keys(t).forEach(function(k) {
        delete t[k];
      });
      Object.assign(t, o, keep2);
      normalize(t);
      state.sel = null;
      state.drawing = null;
      state.temp = null;
      syncBoq(d);
      on();
      drawAll();
    }
    function undo() {
      if (histTimer) snapshotNow();
      if (hist.length < 2) {
        TK.toast("Nothing to undo.");
        return;
      }
      fut.push(hist.pop());
      restore(hist[hist.length - 1]);
    }
    function redo() {
      if (!fut.length) {
        TK.toast("Nothing to redo.");
        return;
      }
      var js = fut.pop();
      hist.push(js);
      restore(js);
    }
    function drawAll() {
      drawTabs();
      drawTools();
      drawSide();
      drawLeft();
      drawMarks();
      status();
    }
    function file(id) {
      return t.files.filter(function(f) {
        return f.id === (id || t.activeFile);
      })[0] || null;
    }
    function pageData() {
      var f = file();
      if (!f) return {};
      return f.pageData[state.page] || (f.pageData[state.page] = {});
    }
    function here(m) {
      return m.file === t.activeFile && m.page === state.page;
    }
    var fileInput = h("input", { type: "file", multiple: true, accept: "application/pdf,image/png,image/jpeg,image/webp", style: "display:none" });
    var reopenFor = null;
    var tabs = h("div", { className: "tk-to-tabs", role: "tablist", "aria-label": "Plan files" });
    var tools = h("div", { className: "tk-to-tools" });
    var stage = h("div", { className: "tk-to-stage", tabindex: "0", "aria-label": "Plan" });
    var canvas = h("canvas", { className: "tk-to-canvas" });
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "tk-to-svg");
    var cmpCanvas = h("canvas", { className: "tk-to-cmp", hidden: true });
    var sheet = h("div", { className: "tk-to-sheet" }, [canvas, cmpCanvas, svg]);
    var missing = h("div", { className: "tk-to-missing", hidden: true });
    stage.appendChild(sheet);
    stage.appendChild(missing);
    var calBox = h("div", { className: "tk-to-cal", hidden: true });
    var cmpBox = h("div", { className: "tk-to-cmpbar", hidden: true });
    var side = h("div", { className: "tk-to-side" });
    var left = h("div", { className: "tk-to-left" });
    var statusBar = h("div", { className: "tk-to-status", "aria-live": "off" });
    var nextBtn = h("a", { className: "btn btn-primary btn-sm tk-to-next", href: "#estimate/" + estId + "/boq", text: T("Next: BOQ") + " →" });
    var viewer = h("div", { className: "tk-to-viewer is-fit", hidden: true }, [tools, h("div", { className: "tk-to-body" }, [left, stage, side, calBox, cmpBox]), statusBar]);
    var empty = h("div", { className: "tk-to-empty" });
    body.appendChild(TK.card("Takeoff Studio", [TK.about("Open your plans (PDF or images; several files are fine, each gets a tab), set the scale, then measure lengths, areas and counts, or click inside a room to fill it. Every takeoff item fills its own BOQ line automatically. Press ? for keyboard shortcuts. Your plan files stay on this device only; they aren't uploaded. Your measurements save to your account. On another device, open the same files again and the measurements line up."), empty, viewer, fileInput], "tk-to-card"));
    var wide = window.matchMedia("(min-width: 901px)");
    function fitWindow() {
      if (!document.body.contains(viewer)) {
        window.removeEventListener("resize", fitWindow);
        window.removeEventListener("hashchange", fitLater);
        if (ro) ro.disconnect();
        document.documentElement.classList.remove("tk-to-fitpage", "tk-to-lockpage");
        return;
      }
      var on_ = wide.matches && !viewer.hidden && !viewer.classList.contains("is-full");
      viewer.classList.toggle("is-fitwin", on_);
      document.documentElement.classList.toggle("tk-to-fitpage", on_);
      if (!on_) {
        document.documentElement.classList.remove("tk-to-lockpage");
        return;
      }
      var top = viewer.getBoundingClientRect().top + window.scrollY;
      var room = window.innerHeight - top - 12;
      viewer.style.setProperty("--to-h", Math.max(460, room) + "px");
      document.documentElement.classList.toggle("tk-to-lockpage", room >= 460);
    }
    window.addEventListener("resize", fitWindow);
    function fitLater() {
      setTimeout(fitWindow, 0);
      setTimeout(fitWindow, 400);
    }
    window.addEventListener("hashchange", fitLater);
    if (wide.matches) {
      var ab0 = body.querySelector(".tk-to-card .tk-about");
      if (ab0 && ab0.open) {
        var keep = null;
        try {
          keep = localStorage.getItem("pv-tk-about");
        } catch (e) {
        }
        ab0.open = false;
        setTimeout(function() {
          try {
            if (keep !== null) localStorage.setItem("pv-tk-about", keep);
          } catch (e) {
          }
        }, 80);
      }
    }
    var ro = window.ResizeObserver ? new ResizeObserver(function() {
      requestAnimationFrame(fitWindow);
    }) : null;
    if (ro) {
      var hd = document.querySelector(".tk-head");
      if (hd) ro.observe(hd);
      var ab = body.querySelector(".tk-to-card .tk-about");
      if (ab) ro.observe(ab);
    }
    TK.takeoffFit = fitWindow;
    function pickFiles() {
      reopenFor = null;
      fileInput.multiple = true;
      fileInput.click();
    }
    function pickReopen(id) {
      reopenFor = id;
      fileInput.multiple = false;
      fileInput.click();
    }
    fileInput.addEventListener("change", function() {
      var list = Array.prototype.slice.call(fileInput.files || []);
      fileInput.value = "";
      if (!list.length) return;
      var big = list.filter(function(f) {
        return f.size > 150 * 1024 * 1024;
      });
      if (big.length) TK.toast("That file is over 150 MB. Split the plan set or save fewer sheets.", "error");
      list = list.filter(function(f) {
        return f.size <= 150 * 1024 * 1024;
      });
      if (!list.length) return;
      if (reopenFor) {
        var f0 = file(reopenFor), fl = list[0];
        if (f0 && fl.name !== f0.name && !window.confirm(T("This is a different file from the one you measured. Your measurements stay, but they may not line up. Open it anyway?"))) return;
        var rec = { name: fl.name, type: fl.type || "", size: fl.size, blob: fl };
        putPlan(estId + "/" + reopenFor, rec).catch(function() {
        }).then(function() {
          delete state.docs[reopenFor];
          showFile(reopenFor);
        });
        return;
      }
      var firstId = null;
      Promise.all(list.map(function(fl2) {
        var id = TK.uid().slice(0, 8);
        if (!firstId) firstId = id;
        t.files.push({ id, name: fl2.name, size: fl2.size, kind: /pdf/.test(fl2.type) || /\.pdf$/i.test(fl2.name) ? "pdf" : "image", pages: 1, pageData: {} });
        return putPlan(estId + "/" + id, { name: fl2.name, type: fl2.type || "", size: fl2.size, blob: fl2 }).catch(function() {
        });
      })).then(function() {
        changed();
        showViewer();
        showFile(firstId);
      });
    });
    function removeFile(id) {
      var f = file(id);
      if (!f || !TK.confirmDelete("“" + f.name + "” " + T("and everything measured on it"))) return;
      t.items.forEach(function(i) {
        i.marks = i.marks.filter(function(m) {
          return m.file !== id;
        });
        (i.openings || []).forEach(function(op) {
          op.marks = op.marks.filter(function(m) {
            return m.file !== id;
          });
        });
      });
      t.files = t.files.filter(function(x) {
        return x.id !== id;
      });
      delete t.filePage[id];
      delete state.docs[id];
      delPlan(estId + "/" + id).catch(function() {
      });
      changed();
      if (!t.files.length) {
        t.activeFile = null;
        state.doc = null;
        showEmptyState();
        return;
      }
      showFile(t.activeFile === id ? t.files[0].id : t.activeFile);
    }
    function showEmptyState() {
      TK.clear(empty);
      empty.hidden = false;
      viewer.hidden = true;
      empty.appendChild(h("div", { className: "tk-to-drop" }, [h("p", { style: "margin:0 0 10px;font-weight:700", text: T("No plans yet.") }), TK.btn("Open plans (PDF or images)", pickFiles, "btn btn-primary btn-sm"), h("p", { className: "small muted", style: "margin:10px 0 0", text: "PDF, PNG or JPG. You can pick several files at once. Vector PDFs from the architect give the sharpest result." }), h("p", { className: "small", style: "margin:10px 0 0", text: "Once a plan is open: set its scale, add takeoff items on the right (+ Length, + Area, + Count), then measure. Each item appears in the BOQ by itself." })]));
    }
    var broughtIntoView = false;
    function showViewer() {
      empty.hidden = true;
      viewer.hidden = false;
      fitWindow();
      requestAnimationFrame(fitWindow);
      if (broughtIntoView || !window.matchMedia("(min-width: 901px)").matches) return;
      broughtIntoView = true;
      setTimeout(function() {
        window.scrollTo(0, 0);
        fitWindow();
      }, 60);
    }
    var fileMenu = null;
    function closeFileMenu() {
      if (fileMenu) {
        fileMenu.remove();
        fileMenu = null;
      }
      document.removeEventListener("mousedown", outsideFileMenu, true);
      document.removeEventListener("keydown", escFileMenu, true);
      var b = tabs.querySelector(".tk-to-fsw");
      if (b) b.setAttribute("aria-expanded", "false");
    }
    function outsideFileMenu(e) {
      if (fileMenu && !fileMenu.contains(e.target) && !(e.target.closest && e.target.closest(".tk-to-fsw"))) closeFileMenu();
    }
    function escFileMenu(e) {
      if (e.key === "Escape") closeFileMenu();
    }
    function openFileMenu(btn) {
      if (fileMenu) {
        closeFileMenu();
        return;
      }
      fileMenu = h("div", { className: "tk-to-fmenu", role: "menu" });
      t.files.forEach(function(f) {
        var on_ = f.id === t.activeFile;
        fileMenu.appendChild(h("div", { className: "tk-to-frow" + (on_ ? " is-on" : ""), role: "menuitemradio", "aria-checked": on_ ? "true" : "false" }, [h("button", { type: "button", className: "tk-to-frow-main", onclick: function() {
          closeFileMenu();
          if (!on_) showFile(f.id);
        } }, [h("span", { className: "tk-to-frow-ck", "aria-hidden": "true", text: on_ ? "✓" : "" }), h("span", { className: "tk-to-frow-t" }, [h("b", { user: true, text: f.name }), h("small", { text: (f.pages || 1) + " " + T((f.pages || 1) === 1 ? "page" : "pages") })])]), h("button", { type: "button", className: "tk-to-frow-x", "aria-label": T("Remove file") + " " + f.name, text: "×", onclick: function(e) {
          e.stopPropagation();
          closeFileMenu();
          removeFile(f.id);
        } })]));
      });
      fileMenu.appendChild(h("button", { type: "button", className: "tk-to-frow-add", onclick: function() {
        closeFileMenu();
        pickFiles();
      } }, [h("span", { "aria-hidden": "true", text: "+" }), h("span", { text: T("Add files") })]));
      document.body.appendChild(fileMenu);
      var r = btn.getBoundingClientRect(), mw = fileMenu.offsetWidth, left2 = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - mw - 8));
      fileMenu.style.left = left2 + "px";
      fileMenu.style.top = r.bottom + 6 + "px";
      btn.setAttribute("aria-expanded", "true");
      document.addEventListener("mousedown", outsideFileMenu, true);
      document.addEventListener("keydown", escFileMenu, true);
    }
    function drawTabs() {
      closeFileMenu();
      TK.clear(tabs);
      var cur = t.files.filter(function(f) {
        return f.id === t.activeFile;
      })[0] || t.files[0];
      if (t.files.length === 1) {
        tabs.appendChild(h("div", { className: "tk-to-fchip", role: "group" }, [h("span", { className: "tk-to-fchip-name", title: cur.name, user: true, text: cur.name }), h("button", { type: "button", className: "tk-to-tab-x", "aria-label": T("Remove file") + " " + cur.name, text: "×", onclick: function() {
          removeFile(cur.id);
        } })]));
      } else if (t.files.length > 1) {
        var sw = h("button", { type: "button", className: "tk-to-fsw", "aria-haspopup": "menu", "aria-expanded": "false", title: T("Switch file") }, [h("span", { className: "tk-to-fchip-name", user: true, text: cur.name }), h("span", { className: "tk-to-fcount", text: t.files.length + " " + T("files") }), h("span", { className: "tk-to-fcaret", "aria-hidden": "true", text: "⌄" })]);
        sw.addEventListener("click", function() {
          openFileMenu(sw);
        });
        tabs.appendChild(sw);
      }
      tabs.appendChild(h("button", { type: "button", className: "tk-to-tab-add", text: T("+ Add files"), onclick: pickFiles }));
    }
    function showFile(id) {
      if (id !== t.activeFile && state.doc) {
        navMark();
        closeCompare();
      }
      t.activeFile = id;
      on();
      state.drawing = null;
      state.cal = null;
      state.sel = null;
      calBox.hidden = true;
      drawTabs();
      var f = file(id);
      if (!f) return;
      state.page = Math.min(t.filePage[id] || 1, f.pages || 1);
      var ready = state.docs[id] ? Promise.resolve(state.docs[id]) : getPlanOrSample(estId + "/" + id, f).then(function(rec) {
        if (rec && rec.blob) return rec;
        return id === "f1" ? getPlan(estId).then(function(old) {
          if (old && old.blob) {
            putPlan(estId + "/f1", old).catch(function() {
            });
            delPlan(estId).catch(function() {
            });
          }
          return old;
        }) : null;
      }).then(function(rec) {
        if (!rec || !rec.blob) return null;
        return openFile(rec.blob, rec.type).then(function(doc) {
          state.docs[id] = doc;
          return doc;
        });
      });
      sheet.hidden = true;
      missing.hidden = false;
      TK.clear(missing).appendChild(h("p", { style: "color:#fff", text: T("Opening") + " " + f.name + "…" }));
      ready.then(function(doc) {
        if (t.activeFile !== id) return;
        if (!doc) {
          state.doc = null;
          TK.clear(missing).appendChild(h("div", { className: "tk-to-drop", style: "max-width:420px;margin:40px auto" }, [h("p", { style: "margin:0 0 10px;font-weight:700" }, [T("Open") + " “", h("span", { user: true, text: f.name }), "” " + T("on this device to see the plan and your measurements.")]), TK.btn("Open the plan file", function() {
            pickReopen(id);
          }, "btn btn-primary btn-sm")]));
          drawTools();
          drawSide();
          return;
        }
        state.doc = doc;
        if (f.pages !== doc.pages || f.kind !== doc.kind) {
          f.pages = doc.pages;
          f.kind = doc.kind;
          on();
        }
        sheet.hidden = false;
        missing.hidden = true;
        drawSide();
        drawLeft();
        return loadPage(true).then(function() {
          drawTools();
          status();
        });
      }).catch(function(err) {
        console.error(err);
        state.doc = null;
        TK.clear(missing).appendChild(h("div", { className: "tk-to-drop", style: "max-width:420px;margin:40px auto" }, [h("p", { style: "margin:0 0 10px;font-weight:700", text: T("Couldn't open this file. Try another PDF or image.") }), TK.btn("Choose a file", function() {
          pickReopen(id);
        }, "btn btn-primary btn-sm")]));
        drawTools();
      });
    }
    if (t.files.length) {
      showViewer();
      if (!t.active && t.items[0]) t.active = t.items[0].id;
      showFile(file() ? t.activeFile : t.files[0].id);
    } else {
      showEmptyState();
    }
    function loadPage(fit) {
      if (!state.doc) return Promise.resolve();
      return state.doc.size(state.page).then(function(sz) {
        state.size = sz;
        if (fit) state.zoom = Math.max(0.05, (stage.clientWidth - 20) / sz.w);
        return render();
      });
    }
    var renderTimer = null, renderSeq = 0;
    function render() {
      var z = state.zoom, sz = state.size;
      sheet.style.width = sz.w * z + "px";
      sheet.style.height = sz.h * z + "px";
      svg.setAttribute("viewBox", "0 0 " + sz.w + " " + sz.h);
      drawMarks();
      clearTimeout(renderTimer);
      var doc = state.doc, page = state.page;
      return new Promise(function(resolve) {
        renderTimer = setTimeout(function() {
          if (!doc) {
            resolve();
            return;
          }
          var dpr = window.devicePixelRatio || 1;
          var scale = z * dpr;
          if (sz.w * sz.h * scale * scale > MAX_PIXELS) scale = Math.sqrt(MAX_PIXELS / (sz.w * sz.h));
          var seq = ++renderSeq;
          var off = document.createElement("canvas"), ctx = off.getContext("2d");
          doc.render(page, scale, off, ctx).then(function() {
            if (seq !== renderSeq) return;
            canvas.width = off.width;
            canvas.height = off.height;
            canvas.getContext("2d").drawImage(off, 0, 0);
            resolve();
          }, function() {
            resolve();
          });
        }, 120);
      });
    }
    function zoomTo(z, cx, cy) {
      setTimeout(status, 0);
      if (!state.doc) return;
      z = Math.max(0.05, Math.min(8, z));
      var rect = stage.getBoundingClientRect();
      cx = cx === void 0 ? rect.width / 2 : cx;
      cy = cy === void 0 ? rect.height / 2 : cy;
      var px = (stage.scrollLeft + cx) / state.zoom, py = (stage.scrollTop + cy) / state.zoom;
      state.zoom = z;
      render();
      stage.scrollLeft = px * z - cx;
      stage.scrollTop = py * z - cy;
      drawTools();
    }
    stage.addEventListener("wheel", function(e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      var rect = stage.getBoundingClientRect();
      zoomTo(state.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });
    var navHist = [], navFut = [], navQuiet = false;
    function navMark() {
      if (navQuiet || !t.activeFile) return;
      var cur = { file: t.activeFile, page: state.page };
      var last = navHist[navHist.length - 1];
      if (!last || last.file !== cur.file || last.page !== cur.page) navHist.push(cur);
      if (navHist.length > 60) navHist.shift();
      navFut = [];
    }
    function navGo(v) {
      navQuiet = true;
      try {
        if (v.file !== t.activeFile) {
          t.filePage[v.file] = v.page;
          showFile(v.file);
        } else goPage(v.page);
      } finally {
        navQuiet = false;
      }
      drawTools();
    }
    function navBack() {
      if (!navHist.length) return;
      navFut.push({ file: t.activeFile, page: state.page });
      navGo(navHist.pop());
    }
    function navFwd() {
      if (!navFut.length) return;
      navHist.push({ file: t.activeFile, page: state.page });
      navGo(navFut.pop());
    }
    function goPage(n) {
      if (!state.doc) return;
      n = Math.max(1, Math.min(state.doc.pages, n));
      if (n === state.page) return;
      navMark();
      state.page = n;
      t.filePage[t.activeFile] = n;
      state.drawing = null;
      state.sel = null;
      state.temp = null;
      closeCompare();
      on();
      drawTools();
      drawSide();
      drawLeft();
      loadPage(true);
    }
    function fitPage() {
      if (!state.doc) return;
      var z = Math.min((stage.clientWidth - 20) / state.size.w, (stage.clientHeight - 20) / state.size.h);
      state.zoom = Math.max(0.05, z);
      render();
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
      drawTools();
      status();
    }
    function setFull(on_) {
      viewer.classList.toggle("is-full", on_);
      document.documentElement.classList.toggle("tk-to-noscroll", on_);
      fitWindow();
      drawTools();
      setTimeout(function() {
        loadPage(true).then(drawTools);
      }, 80);
    }
    function toggleFull() {
      var going = !viewer.classList.contains("is-full");
      if (going) {
        setFull(true);
        try {
          if (viewer.requestFullscreen && document.fullscreenEnabled) viewer.requestFullscreen().catch(function() {
          });
        } catch (e) {
        }
      } else {
        if (document.fullscreenElement) {
          try {
            document.exitFullscreen();
          } catch (e) {
          }
        }
        setFull(false);
      }
    }
    document.addEventListener("fullscreenchange", function() {
      if (!document.fullscreenElement && viewer.classList.contains("is-full") && document.body.contains(viewer)) setFull(false);
    });
    function quick(kind, seg) {
      var it = activeItem();
      if (!it || it.kind !== kind || kind === "linear" && !!it.segments !== !!seg) {
        addItem(kind, kind === "area" ? "New area" : kind === "count" ? "New count" : seg ? "New segments" : "New length", seg ? { segments: true } : null);
        return;
      }
      setTool("measure");
    }
    function closeMenus(e) {
      if (e && e.target && e.target.closest && e.target.closest("details.tk-rb-menu")) return;
      tools.querySelectorAll("details.tk-rb-menu[open]").forEach(function(d2) {
        d2.open = false;
      });
    }
    document.addEventListener("click", closeMenus);
    window.addEventListener("scroll", function() {
      closeMenus();
    }, true);
    window.addEventListener("resize", function() {
      closeMenus();
    });
    function scrollHints(rb, host) {
      host = host || tools;
      Array.prototype.forEach.call(host.querySelectorAll(":scope > .tk-rb-more"), function(x) {
        x.remove();
      });
      if (!rb) return;
      function mk(dir) {
        var b = h("button", { type: "button", className: "tk-rb-more is-" + dir, "aria-label": T(dir === "left" ? "Show the tools on the left" : "Show the tools on the right"), title: T(dir === "left" ? "More tools on the left" : "More tools on the right"), onclick: function() {
          rb.scrollBy({ left: (dir === "left" ? -1 : 1) * Math.max(140, rb.clientWidth * 0.6), behavior: "smooth" });
        } }, [h("span", { className: "tk-rb-more-ic", "aria-hidden": "true", text: dir === "left" ? "‹" : "›" })]);
        host.appendChild(b);
        return b;
      }
      var L = mk("left"), R = mk("right");
      function upd() {
        var max = rb.scrollWidth - rb.clientWidth;
        L.classList.toggle("is-on", rb.scrollLeft > 4);
        R.classList.toggle("is-on", max > 4 && rb.scrollLeft < max - 4);
        [L, R].forEach(function(b) {
          b.style.top = rb.offsetTop + "px";
          b.style.height = rb.offsetHeight + "px";
        });
      }
      rb.addEventListener("scroll", upd, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(upd).observe(rb);
      upd();
      requestAnimationFrame(upd);
      var seen = host !== tools;
      try {
        if (!seen) seen = sessionStorage.getItem("pv-to-nudged") === "1";
      } catch (e) {
      }
      if (!seen && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
        setTimeout(function() {
          if (rb.scrollWidth - rb.clientWidth > 40) {
            try {
              sessionStorage.setItem("pv-to-nudged", "1");
            } catch (e) {
            }
            rb.scrollTo({ left: 64, behavior: "smooth" });
            setTimeout(function() {
              rb.scrollTo({ left: 0, behavior: "smooth" });
            }, 700);
          }
        }, 900);
      }
    }
    function drawTools() {
      TK.clear(tools);
      if (!state.doc) {
        if (t.files.length) {
          var only = h("div", { className: "tk-rb" }, [tabs]);
          tools.appendChild(only);
        }
        return;
      }
      var pg = pageData(), it = activeItem();
      function sep() {
        return h("span", { className: "tk-rb-sep", "aria-hidden": "true" });
      }
      function btn(icon, label2, title, onclick, isOn, iconOnly) {
        var optC = typeof iconOnly === "string" && iconOnly.indexOf("opt") === 0;
        return h("button", { type: "button", className: "tk-rb-btn" + (optC ? " is-opt" + iconOnly.slice(3).replace(/(\S+)/g, " $1").replace(/\s+/g, " ") : iconOnly ? " is-icon" : "") + (isOn ? " is-on" : ""), title: T(title), "aria-label": iconOnly ? T(label2) : null, "aria-pressed": isOn === void 0 || isOn === null ? null : String(!!isOn), onclick }, [h("span", { className: "tk-rb-ic", "aria-hidden": "true", text: icon }), iconOnly === true ? null : h("span", { className: "tk-rb-tx", text: T(label2) })]);
      }
      var tool = function(id, icon, label2, title, iconOnly) {
        return btn(icon, label2, title, function() {
          setTool(id);
        }, state.tool === id, iconOnly);
      };
      var kindOn = function(kind, seg) {
        return state.tool === "measure" && !!it && it.kind === kind && (kind !== "linear" || !!it.segments === !!seg);
      };
      function menu(icon, label2, title, isOn, items, iconOnly) {
        var pop = h("div", { className: "tk-rb-pop", role: "menu" }, items.filter(Boolean));
        var sum = h("summary", { className: "tk-rb-btn" + (iconOnly ? "" : " is-opt") + (isOn ? " is-on" : ""), title: T(title), "aria-label": T(label2) }, [h("span", { className: "tk-rb-ic", "aria-hidden": "true", text: icon }), iconOnly ? null : h("span", { className: "tk-rb-tx", text: T(label2) }), h("span", { className: "tk-rb-caret", "aria-hidden": "true", text: "▾" })]);
        var det = h("details", { className: "tk-rb-menu" }, [sum, pop]);
        det.addEventListener("toggle", function() {
          if (!det.open) return;
          tools.querySelectorAll("details.tk-rb-menu[open]").forEach(function(o) {
            if (o !== det) o.open = false;
          });
          var r = sum.getBoundingClientRect(), vw = document.documentElement.clientWidth;
          pop.style.top = Math.round(r.bottom + 4) + "px";
          pop.style.left = Math.max(8, Math.min(Math.round(r.left), vw - 236)) + "px";
        });
        pop.addEventListener("click", function(e) {
          if (e.target.closest("button") && !e.target.closest(".tk-rb-keep")) det.open = false;
        });
        return det;
      }
      function item(icon, label2, onclick, isOn, keep2) {
        return h("button", { type: "button", role: "menuitemcheckbox", className: "tk-rb-mi" + (isOn ? " is-on" : "") + (keep2 ? " tk-rb-keep" : ""), "aria-checked": isOn === void 0 ? null : String(!!isOn), onclick }, [h("span", { className: "tk-rb-ic", "aria-hidden": "true", text: icon }), h("span", { text: T(label2) }), isOn ? h("span", { className: "tk-rb-check", "aria-hidden": "true", text: "✓" }) : null]);
      }
      var flip = function(fn) {
        return function() {
          fn();
          drawTools();
          drawMarks();
        };
      };
      var full = viewer.classList.contains("is-full");
      var pageSel = null;
      if (state.doc.pages > 1) {
        var opts = [];
        for (var i = 1; i <= state.doc.pages; i++) {
          var pd = file().pageData[i] || {};
          opts.push([i, T("Page") + " " + i + (pd.name ? " · " + pd.name : "") + (pd.scale ? " ✓" : "")]);
        }
        pageSel = TK.cell(state.page, function(v) {
          goPage(+v);
        }, { options: opts, label: "Page" });
      }
      var mkIds = { "mk-highlight": "▬", "mk-cloud": "☁", "mk-arrow": "➚", "mk-text": "T", "mk-note": "🗒" };
      var mkOn = !!mkIds[state.tool];
      var color = h("input", { type: "color", value: state.mkColor, "aria-label": T("Markup color"), className: "tk-rb-color", title: T("Markup color") });
      color.addEventListener("input", function() {
        state.mkColor = color.value;
      });
      var scaleTxt = pg.scale ? String(pg.scaleLabel || T("Calibrated")).replace(/^(Calibrated|Calibrada):\s*/, "") : T("No scale set");
      var scaleGroup = h("div", { className: "tk-to-group tk-rb-scale", title: T("Scale of this page") }, [h("span", { className: "small" + (pg.scale ? "" : " tk-late-text"), text: scaleTxt })]);
      if (state.doc.kind === "pdf") {
        scaleGroup.appendChild(TK.cell("", function(v) {
          if (!v) return;
          var label2 = PDF_PRESETS.filter(function(p) {
            return String(p[0]) === v;
          })[0][1];
          Object.assign(pageData(), { scale: +v, scaleLabel: label2 });
          changed();
          drawTools();
          drawSide();
          drawLeft();
          drawMarks();
          status();
        }, { options: PDF_PRESETS.map(function(p) {
          return [String(p[0]), T(p[1])];
        }), label: "Preset scale" }));
      }
      if (!pg.scale) scaleGroup.classList.add("tk-to-noscale");
      t.zones = t.zones || [];
      var zoneSel = h("select", { className: "tk-rb-zone" + (t.zone ? " is-on" : ""), "aria-label": T("Zone"), title: T("Zone: new measurements go into it, and quantities split by zone") }, [h("option", { value: "", text: T("Zone: none") })].concat(t.zones.map(function(z) {
        return h("option", { value: z.id, selected: z.id === t.zone ? "selected" : null, text: "▣ " + z.name });
      })).concat([h("option", { value: "+", text: "+ " + T("New zone…") })]).concat(t.zone ? [h("option", { value: "-", text: "✕ " + T("Remove this zone") })] : []));
      zoneSel.addEventListener("change", function() {
        var v = zoneSel.value;
        if (v === "+") {
          var nm = window.prompt(T("Name the zone (e.g. Level 1, Building A, Phase 2):"), t.zones.length ? "" : "Level 1");
          if (nm && nm.trim()) {
            var z = { id: TK.uid().slice(0, 6), name: nm.trim().slice(0, 40) };
            t.zones.push(z);
            t.zone = z.id;
            changed();
          }
        } else if (v === "-") {
          var cur = t.zones.filter(function(z2) {
            return z2.id === t.zone;
          })[0];
          if (cur && window.confirm(T("Remove the zone") + " “" + cur.name + "”? " + T("Its measurements stay, without a zone."))) {
            t.items.forEach(function(it2) {
              it2.marks.forEach(function(m) {
                if (m.zone === cur.id) delete m.zone;
              });
              (it2.openings || []).forEach(function(op2) {
                op2.marks.forEach(function(m) {
                  if (m.zone === cur.id) delete m.zone;
                });
              });
            });
            t.zones.splice(t.zones.indexOf(cur), 1);
            t.zone = "";
            changed();
          }
        } else {
          t.zone = v;
          on();
        }
        drawTools();
        drawLeft();
      });
      var areaMode = (state.tool === "measure" || state.tool === "fill") && it && it.kind === "area" ? h("span", { className: "tk-rb-ctx", role: "group", "aria-label": T("Area mode") }, [h("button", { type: "button", className: "tk-rb-mini" + (!state.deduct ? " is-on" : ""), title: T("Add area"), "aria-label": T("Add area"), text: "+", onclick: function() {
        state.deduct = false;
        state.drawing = null;
        drawTools();
        drawMarks();
      } }), h("button", { type: "button", className: "tk-rb-mini is-cut" + (state.deduct ? " is-on" : ""), title: T("Cut out (deduct)"), "aria-label": T("Cut out (deduct)"), text: "−", onclick: function() {
        state.deduct = true;
        state.drawing = null;
        drawTools();
        drawMarks();
      } })]) : null;
      var gapCtl = null;
      if (state.tool === "fill") {
        var gapIn = h("input", { type: "range", min: "0", max: "8", step: "0.5", value: String(state.gap), "aria-label": T("Close door gaps up to"), title: T("Close door gaps up to") });
        var gapVal = h("b", { text: ftIn(state.gap) });
        gapIn.addEventListener("input", function() {
          state.gap = +gapIn.value;
          gapVal.textContent = ftIn(state.gap);
        });
        gapCtl = h("span", { className: "tk-rb-ctx tk-rb-gap", title: T("Close door gaps up to") }, [h("span", { className: "small", text: T("Gaps") }), gapIn, gapVal]);
      }
      var drawCtl = state.drawing ? h("span", { className: "tk-rb-ctx" }, [h("button", { type: "button", className: "tk-rb-mini is-ok", title: T("Finish (Enter)"), "aria-label": T("Finish"), text: "✓", onclick: finishDrawing }), h("button", { type: "button", className: "tk-rb-mini", title: T("Cancel (Esc)"), "aria-label": T("Cancel"), text: "✕", onclick: function() {
        state.drawing = null;
        drawMarks();
        drawTools();
      } })]) : null;
      tools.appendChild(h("div", { className: "tk-rb" + (areaMode || gapCtl || drawCtl ? " is-busy" : "") }, [tabs, sep(), btn("←", "Back", "Back to the last sheet (Alt+←)", navBack, null, true), btn("→", "Forward", "Forward to the next sheet (Alt+→)", navFwd, null, true), sep(), tool("select", "👆", "Select", "Select: click a mark to move its corners or delete it (V)", true), tool("pan", "✋", "Drag", "Drag the plan around (H, or hold Space)", true), sep(), h("span", { className: "tk-rb-take", role: "group", "aria-label": T("Takeoff") }, [h("span", { className: "tk-rb-takelbl", "aria-hidden": "true", text: T("Takeoff") }), btn("╱", "Linear", "Linear: click along a wall, pipe or fence; double-click or ✓ to finish (L)", function() {
        quick("linear");
      }, kindOn("linear")), btn("┆", "Segment", "Segment: separate pieces, every two clicks is one piece (G)", function() {
        quick("linear", true);
      }, kindOn("linear", true)), btn("▱", "Area", "Area: click the corners; double-click or ✓ to finish (A)", function() {
        quick("area");
      }, kindOn("area")), areaMode, btn("●", "Count", "Count: click each one (C)", function() {
        quick("count");
      }, kindOn("count"))]), drawCtl, sep(), btn("✨", "Auto area", "Auto area: click inside a room to measure it automatically (F)", function() {
        setTool("fill");
      }, state.tool === "fill", "opt"), gapCtl, tool("scale", "📏", "Scale", "Set the scale: click both ends of a length you know (S)", "opt"), scaleGroup, zoneSel, tool("dim", "↦", "Ruler", "Ruler: the distance between two points, kept on the plan (D)", "opt rb-sec"), btn("⧉", "Compare", "Compare this sheet with another revision: what's new shows in blue, what was removed in red", openCompare, !!state.cmp, "opt rb-sec"), sep(), menu(mkOn ? mkIds[state.tool] : "✎", "Mark up", "Highlight, cloud, arrow, text and notes", mkOn, [item("▬", "Highlight", function() {
        setTool("mk-highlight");
      }, state.tool === "mk-highlight"), item("☁", "Cloud", function() {
        setTool("mk-cloud");
      }, state.tool === "mk-cloud"), item("➚", "Arrow", function() {
        setTool("mk-arrow");
      }, state.tool === "mk-arrow"), item("T", "Text", function() {
        setTool("mk-text");
      }, state.tool === "mk-text"), item("🗒", "Note", function() {
        setTool("mk-note");
      }, state.tool === "mk-note"), h("label", { className: "tk-rb-mi tk-rb-keep" }, [color, h("span", { text: T("Markup color") })])]), sep(), btn("↶", "Undo", "Undo (Ctrl+Z)", undo, null, true), btn("↷", "Redo", "Redo (Ctrl+Y)", redo, null, true), state.sel ? btn("🗑", "Delete", "Delete the selected mark (Delete)", deleteSel, null, true) : null, sep(), btn("−", "Zoom out", "Zoom out (−)", function() {
        zoomTo(state.zoom / 1.25);
      }, null, true), btn("+", "Zoom in", "Zoom in (+)", function() {
        zoomTo(state.zoom * 1.25);
      }, null, true), btn("↔", "Fit width", "Fit the page width (0)", function() {
        loadPage(true).then(drawTools);
      }, null, true), state.doc.pages > 1 ? sep() : null, pageSel, h("span", { className: "tk-rb-grow" }), full ? btn("🗗", "Normal screen", "Back to the normal screen (Esc)", toggleFull, true, "opt") : btn("⛶", "Full screen", "Use the whole screen for the studio", toggleFull, false, "opt"), menu("☰", "More", "Plans, report, display options and shortcuts", false, [item("＋", "Open plans", pickFiles), item("📄", "Report", buildReport), item("✉", "Email this job", emailJob), item("▢", "Show the whole page", fitPage), h("hr", { className: "tk-rb-hr" }), item("🧲", "Snap", flip(function() {
        state.snap = !state.snap;
      }), state.snap), item("⊾", "90°", flip(function() {
        state.ortho = !state.ortho;
      }), state.ortho), item("🏷", "Labels", function() {
        t.labels = t.labels === false;
        on();
        drawTools();
        drawMarks();
      }, t.labels !== false), item("✎", "Show markups", function() {
        t.showMarkups = t.showMarkups === false;
        on();
        drawTools();
        drawMarks();
      }, t.showMarkups !== false), h("hr", { className: "tk-rb-hr" }), item("?", "Keyboard shortcuts", showKeys)], true)]));
      var sub = h("div", { className: "tk-to-subbar" });
      tools.appendChild(sub);
      scrollHints(tools.querySelector(".tk-rb"));
      var op = currentOpening();
      var hints = { scale: "Click the two ends of a dimension you know (a door, a grid line, a dimension string).", dim: "Click two points. The length stays on the plan as a markup; delete it with 👆 Select.", fill: "Click inside a room. Openings up to the width you set are closed off. If the fill spills outside, raise it, or measure that room by hand.", "mk-highlight": "Click two corners of the part to highlight.", "mk-cloud": "Click two corners for the revision cloud.", "mk-arrow": "Click where the arrow starts, then the tip.", "mk-text": "Click where the text goes, then type it.", "mk-note": "Click where the note goes, then type it.", select: state.sel ? "Drag a corner to adjust it, or press Delete to remove the selected mark." : "Click a line, area, count, opening or markup to select it.", pan: "Drag to move. Ctrl + scroll (or the buttons) to zoom." };
      var hint = state.tool === "opening" && op ? T("Click each opening on the plan:") + " " + op.name + " (" + TK.fixed(op.w) + "' × " + TK.fixed(op.h) + "'). " + T("Click ✋ Drag when you're done.") : state.tool === "measure" ? it ? hintFor(it) + " " + T("Hold Shift for straight lines.") : T("Add a takeoff item on the right first.") : T(hints[state.tool] || hints.pan);
      if (!pg.scale && (state.tool === "pan" || state.tool === "select")) hint = T(state.doc.kind === "pdf" ? "Set the scale first: pick it from the scale list, or click 📏 Scale and click both ends of a dimension you know." : "Set the scale first: click 📏 Scale and click both ends of a dimension you know.");
      state.hint = hint;
      sub.hidden = !sub.firstChild;
      status();
    }
    function showKeys() {
      TK.toast(T("Keys: V select · H drag (or hold Space) · S scale · D ruler · L linear · G segment · A area · C count · F auto area · Ctrl+Z undo · Ctrl+Y redo · + / − zoom · 0 fit · Page Up/Down pages · Enter finish · Esc cancel · Delete removes the selected mark"));
    }
    function flashScale() {
      var g = tools.querySelector(".tk-to-noscale");
      if (!g) return;
      g.classList.remove("tk-flash");
      void g.offsetWidth;
      g.classList.add("tk-flash");
    }
    function hintFor(item) {
      if (item.kind === "count") return T("Click each item to count it.");
      if (item.kind === "area") return state.deduct ? T("Click the corners of the part to cut out (stairs, shafts, openings). Double-click or Finish to close it.") : T("Click the corners of the area. Double-click or Finish to close it.");
      if (item.segments) return T("Click both ends of each piece. Every two clicks is a separate piece.");
      return T("Click along the run. Double-click or Finish to end the line.");
    }
    function setTool(id) {
      if (id === "measure" && !activeItem()) {
        TK.toast("Add a takeoff item first (right side).", "error");
        return;
      }
      if (id === "fill" && !(activeItem() && activeItem().kind === "area")) addItem("area", "Rooms", null, true);
      if (id === "measure" && state.doc && activeItem().kind !== "count" || id === "fill" || id === "dim") {
        if (state.doc && !pageData().scale) setTimeout(flashScale, 50);
      }
      state.temp = null;
      if (id !== "opening") state.opening = null;
      if (id !== "select") state.sel = null;
      state.tool = id;
      state.drawing = null;
      state.cal = null;
      calBox.hidden = true;
      stage.classList.toggle("is-pan", id === "pan");
      drawTools();
      drawMarks();
      drawSide();
    }
    function currentOpening() {
      if (!state.opening) return null;
      var res = null;
      t.items.forEach(function(i) {
        (i.openings || []).forEach(function(op) {
          if (op.id === state.opening) res = op;
        });
      });
      return res;
    }
    function snapTargets(ex) {
      var pts = [];
      t.items.forEach(function(i) {
        if (i.kind === "count") return;
        i.marks.forEach(function(m, mi) {
          if (!here(m)) return;
          m.pts.forEach(function(q, pi) {
            if (!(ex && ex.item === i.id && !ex.op && ex.mi === mi && ex.pi === pi)) pts.push(q);
          });
        });
      });
      if (state.drawing) state.drawing.pts.forEach(function(q) {
        pts.push(q);
      });
      return pts;
    }
    function snap(p, from, shift, ex) {
      state.snapHit = null;
      if (state.snap) {
        var tol = 10 / state.zoom, best = null, bd = tol;
        snapTargets(ex).forEach(function(q) {
          var dd = dist(p, q);
          if (dd < bd) {
            bd = dd;
            best = q;
          }
        });
        if (best) {
          state.snapHit = best;
          return [best[0], best[1]];
        }
      }
      if (from && (state.ortho || shift)) {
        var dx = p[0] - from[0], dy = p[1] - from[1], ang = Math.atan2(dy, dx), st = Math.PI / 4, a2 = Math.round(ang / st) * st;
        var len = Math.hypot(dx, dy) * Math.cos(ang - a2);
        return [from[0] + len * Math.cos(a2), from[1] + len * Math.sin(a2)];
      }
      return p;
    }
    function itemById(id) {
      return t.items.filter(function(i) {
        return i.id === id;
      })[0] || null;
    }
    function selMark(sel) {
      var it = sel && itemById(sel.item);
      if (!it) return null;
      if (sel.op) {
        var op = (it.openings || []).filter(function(o) {
          return o.id === sel.op;
        })[0];
        return op ? op.marks[sel.mi] : null;
      }
      return it.marks[sel.mi] || null;
    }
    function segDist(p, a, b) {
      var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
      var u = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
      return dist(p, [a[0] + u * dx, a[1] + u * dy]);
    }
    function inPoly(p, pts) {
      var inside = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        if (pts[i][1] > p[1] !== pts[j][1] > p[1] && p[0] < (pts[j][0] - pts[i][0]) * (p[1] - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) inside = !inside;
      }
      return inside;
    }
    function hitTest(p) {
      var tol = 8 / state.zoom, order = t.items.slice().sort(function(a2) {
        return a2.id === t.active ? -1 : 1;
      }), hit = null;
      if (t.showMarkups !== false) {
        for (var mi2 = t.markups.length - 1; mi2 >= 0 && !hit; mi2--) {
          var mk = t.markups[mi2];
          if (!here(mk)) continue;
          var a = mk.pts[0], b = mk.pts[1] || a;
          var inBox = p[0] >= Math.min(a[0], b[0]) - tol && p[0] <= Math.max(a[0], b[0]) + tol && p[1] >= Math.min(a[1], b[1]) - tol && p[1] <= Math.max(a[1], b[1]) + tol;
          if ((mk.type === "highlight" || mk.type === "cloud") && inBox) hit = { markup: mk.id };
          else if ((mk.type === "arrow" || mk.type === "dim") && segDist(p, a, b) < tol) hit = { markup: mk.id };
          else if ((mk.type === "text" || mk.type === "note") && p[0] >= a[0] - 14 / state.zoom && p[0] <= a[0] + 160 / state.zoom && Math.abs(p[1] - a[1]) < 14 / state.zoom) hit = { markup: mk.id };
        }
        if (hit) return hit;
      }
      order.some(function(it) {
        it.marks.forEach(function(m, mi) {
          if (!hit && here(m) && it.kind === "count") m.pts.forEach(function(q, pi) {
            if (!hit && dist(p, q) < tol) hit = { item: it.id, mi, pi };
          });
        });
        (it.openings || []).forEach(function(op) {
          op.marks.forEach(function(m, mi) {
            if (!hit && here(m)) m.pts.forEach(function(q, pi) {
              if (!hit && dist(p, q) < tol) hit = { item: it.id, op: op.id, mi, pi };
            });
          });
        });
        return !!hit;
      });
      if (hit) return hit;
      order.some(function(it) {
        if (it.kind === "count") return false;
        it.marks.forEach(function(m, mi) {
          if (hit || !here(m)) return;
          var pts = it.kind === "area" ? m.pts.concat([m.pts[0]]) : m.pts;
          for (var k = 1; k < pts.length; k++) if (segDist(p, pts[k - 1], pts[k]) < tol) {
            hit = { item: it.id, mi };
            return;
          }
        });
        return !!hit;
      });
      if (hit) return hit;
      order.some(function(it) {
        if (it.kind !== "area") return false;
        for (var mi = it.marks.length - 1; mi >= 0; mi--) {
          var m = it.marks[mi];
          if (here(m) && inPoly(p, m.pts)) {
            hit = { item: it.id, mi };
            return true;
          }
        }
        return false;
      });
      return hit;
    }
    function deleteSel() {
      var sel = state.sel;
      if (sel && sel.markup) {
        t.markups = t.markups.filter(function(m2) {
          return m2.id !== sel.markup;
        });
        state.sel = null;
        changed();
        drawMarks();
        drawTools();
        drawLeft();
        return;
      }
      var it = sel && itemById(sel.item);
      if (!it) return;
      var list = sel.op ? ((it.openings || []).filter(function(o) {
        return o.id === sel.op;
      })[0] || { marks: [] }).marks : it.marks;
      var m = list[sel.mi];
      if (!m) return;
      if (sel.pi !== void 0 && (sel.op || it.kind === "count")) {
        m.pts.splice(sel.pi, 1);
        if (!m.pts.length) list.splice(sel.mi, 1);
      } else list.splice(sel.mi, 1);
      state.sel = null;
      changed();
      drawSide();
      drawMarks();
      drawTools();
    }
    var drag = null, lastTap = 0;
    function toPlan(e) {
      var r = sheet.getBoundingClientRect();
      return [(e.clientX - r.left) / state.zoom, (e.clientY - r.top) / state.zoom];
    }
    stage.addEventListener("pointerdown", function(e) {
      if (!state.doc || e.button > 0) return;
      if (state.tool === "pan") {
        drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop };
        stage.setPointerCapture(e.pointerId);
        return;
      }
      if (state.tool === "select") {
        var p = toPlan(e), tol = 8 / state.zoom, m = selMark(state.sel), grab = null;
        if (m && state.sel.pi === void 0) m.pts.forEach(function(q, pi) {
          if (!grab && dist(p, q) < tol) grab = Object.assign({}, state.sel, { pi });
        });
        if (!grab) {
          var hit = hitTest(p);
          state.sel = hit;
          if (hit && hit.item) {
            if (t.active !== hit.item) {
              t.active = hit.item;
              on();
            }
            if (hit.pi !== void 0) grab = hit;
          }
          drawSide();
          drawTools();
        }
        if (grab) {
          state.dragPt = grab;
          state.moved = false;
          stage.setPointerCapture(e.pointerId);
        }
        drawMarks();
        e.preventDefault();
      }
    });
    stage.addEventListener("pointermove", function(e) {
      if (drag) {
        stage.scrollLeft = drag.l - (e.clientX - drag.x);
        stage.scrollTop = drag.t - (e.clientY - drag.y);
        return;
      }
      if (state.dragPt) {
        var m = selMark(state.dragPt);
        if (m) {
          m.pts[state.dragPt.pi] = round(snap(toPlan(e), null, false, state.dragPt));
          state.moved = true;
          drawMarks();
        }
        return;
      }
      if (state.drawing || state.cal && state.cal.length === 1 || state.temp) {
        var from = state.drawing ? state.drawing.pts[state.drawing.pts.length - 1] : state.temp || state.cal[0];
        state.hover = snap(toPlan(e), from, e.shiftKey);
        drawMarks();
      }
      if (state.doc) {
        state.pointer = toPlan(e);
        if (!status.t) status.t = setTimeout(function() {
          status.t = null;
          status();
        }, 60);
      }
    });
    stage.addEventListener("pointerup", function() {
      drag = null;
      if (state.dragPt) {
        var moved = state.moved;
        state.dragPt = null;
        state.snapHit = null;
        if (moved) {
          changed();
          drawSide();
        }
        drawMarks();
      }
    });
    stage.addEventListener("click", function(e) {
      if (!state.doc || state.tool === "pan" || state.tool === "select") return;
      var p = toPlan(e);
      if (p[0] < 0 || p[1] < 0 || p[0] > state.size.w || p[1] > state.size.h) return;
      var now = Date.now(), dbl = now - lastTap < 300;
      lastTap = now;
      if (state.tool === "scale") {
        state.cal = state.cal && state.cal.length === 1 ? [state.cal[0], snap(p, state.cal[0], e.shiftKey)] : [snap(p, null, false)];
        drawMarks();
        if (state.cal.length === 2) askLength();
        return;
      }
      if (state.tool === "opening") {
        var op = currentOpening();
        if (!op) return;
        var om = op.marks.filter(function(m) {
          return here(m) && (m.zone || "") === (t.zone || "");
        })[0];
        if (!om) {
          om = { file: t.activeFile, page: state.page, pts: [] };
          if (t.zone) om.zone = t.zone;
          op.marks.push(om);
        }
        om.pts.push(round(p));
        changed();
        drawMarks();
        drawSide();
        return;
      }
      if (state.tool === "dim" || state.tool === "mk-highlight" || state.tool === "mk-cloud" || state.tool === "mk-arrow") {
        var sp2 = snap(p, state.temp, e.shiftKey);
        if (!state.temp) {
          state.temp = round(sp2);
          drawMarks();
          return;
        }
        if (dist(state.temp, sp2) < 2) {
          state.temp = null;
          drawMarks();
          return;
        }
        var type = state.tool === "dim" ? "dim" : state.tool.slice(3);
        t.markups.push({ id: TK.uid().slice(0, 8), type, file: t.activeFile, page: state.page, pts: [state.temp, round(sp2)], color: type === "dim" ? "#1d2a4a" : state.mkColor });
        state.temp = null;
        changed();
        drawMarks();
        drawLeft();
        return;
      }
      if (state.tool === "mk-text" || state.tool === "mk-note") {
        var txt = window.prompt(T(state.tool === "mk-note" ? "Note" : "Text"));
        if (!txt || !txt.trim()) return;
        t.markups.push({ id: TK.uid().slice(0, 8), type: state.tool.slice(3), file: t.activeFile, page: state.page, pts: [round(p)], text: txt.trim().slice(0, 500), color: state.mkColor });
        changed();
        drawMarks();
        drawLeft();
        return;
      }
      if (state.tool === "fill") {
        fillAt(p);
        return;
      }
      var item = activeItem();
      if (!item) return;
      if (item.kind !== "count" && !pageData().scale) {
        TK.toast("Set the scale for this page first: pick the scale printed on the sheet, or click 📏 Set scale and click a known length.", "error");
        flashScale();
        return;
      }
      if (item.kind === "count") {
        var mark = item.marks.filter(function(m) {
          return here(m) && (m.zone || "") === (t.zone || "");
        })[0];
        if (!mark) {
          mark = { file: t.activeFile, page: state.page, pts: [] };
          if (t.zone) mark.zone = t.zone;
          item.marks.push(mark);
        }
        mark.pts.push(round(p));
        changed();
        drawMarks();
        drawSide();
        return;
      }
      if (dbl && state.drawing) {
        finishDrawing();
        return;
      }
      var last = state.drawing && state.drawing.pts.length ? state.drawing.pts[state.drawing.pts.length - 1] : null;
      var sp = snap(p, last, e.shiftKey);
      if (state.drawing && item.kind === "area" && state.drawing.pts.length >= 3 && state.snapHit && dist(state.snapHit, state.drawing.pts[0]) < 0.01) {
        finishDrawing();
        return;
      }
      if (!state.drawing) state.drawing = { item: item.id, pts: [], deduct: item.kind === "area" && state.deduct };
      state.drawing.pts.push(round(sp));
      if (item.kind === "linear" && item.segments && state.drawing.pts.length === 2) {
        finishDrawing();
        return;
      }
      drawMarks();
      drawTools();
    });
    var spaceTool = null;
    viewer.addEventListener("keydown", function(e) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !state.doc) return;
      var k = e.key, mod = e.ctrlKey || e.metaKey;
      if (e.altKey && (k === "ArrowLeft" || k === "ArrowRight")) {
        e.preventDefault();
        if (k === "ArrowLeft") navBack();
        else navFwd();
        return;
      }
      if (mod && (k === "z" || k === "Z")) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && (k === "y" || k === "Y")) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod) return;
      if (k === "Enter" && state.drawing) {
        e.preventDefault();
        finishDrawing();
        return;
      }
      if (k === "Escape") {
        closeMenus();
        if (state.drawing || state.cal || state.temp) {
          state.drawing = null;
          state.cal = null;
          state.temp = null;
          calBox.hidden = true;
          drawMarks();
          drawTools();
        } else if (viewer.classList.contains("is-full")) toggleFull();
        return;
      }
      if (k === "Backspace" && state.drawing && state.drawing.pts.length) {
        e.preventDefault();
        state.drawing.pts.pop();
        drawMarks();
        return;
      }
      if ((k === "Delete" || k === "Backspace") && state.sel) {
        e.preventDefault();
        deleteSel();
        return;
      }
      if (k === " " && !spaceTool && state.tool !== "pan") {
        e.preventDefault();
        spaceTool = state.tool;
        state.tool = "pan";
        stage.classList.add("is-pan");
        return;
      }
      var map = { v: function() {
        setTool("select");
      }, h: function() {
        setTool("pan");
      }, s: function() {
        setTool("scale");
      }, d: function() {
        setTool("dim");
      }, a: function() {
        quick("area");
      }, f: function() {
        setTool("fill");
      }, l: function() {
        quick("linear");
      }, g: function() {
        quick("linear", true);
      }, c: function() {
        quick("count");
      }, "+": function() {
        zoomTo(state.zoom * 1.25);
      }, "=": function() {
        zoomTo(state.zoom * 1.25);
      }, "-": function() {
        zoomTo(state.zoom / 1.25);
      }, "0": function() {
        loadPage(true).then(drawTools);
      }, PageUp: function() {
        goPage(state.page - 1);
      }, PageDown: function() {
        goPage(state.page + 1);
      }, "?": showKeys };
      var fn = map[k.length === 1 ? k.toLowerCase() : k] || map[k];
      if (fn) {
        e.preventDefault();
        fn();
      }
    });
    viewer.addEventListener("keyup", function(e) {
      if (e.key === " " && spaceTool) {
        state.tool = spaceTool;
        spaceTool = null;
        stage.classList.toggle("is-pan", state.tool === "pan");
      }
    });
    function round(p) {
      return [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
    }
    function finishDrawing() {
      var dr = state.drawing;
      state.drawing = null;
      if (!dr) return;
      var item = t.items.filter(function(i) {
        return i.id === dr.item;
      })[0];
      var pts = dr.pts.filter(function(p, i) {
        return i === 0 || dist(p, dr.pts[i - 1]) > 0.5;
      });
      if (item && pts.length >= (item.kind === "area" ? 3 : 2)) {
        var m = { file: t.activeFile, page: state.page, pts };
        if (t.zone) m.zone = t.zone;
        if (dr.deduct) m.deduct = true;
        item.marks.push(m);
        changed();
      } else TK.toast(item && item.kind === "area" ? "An area needs at least 3 corners." : "A line needs at least 2 points.", "error");
      drawMarks();
      drawTools();
      drawSide();
    }
    function fillImage() {
      var key = t.activeFile + "/" + state.page;
      if (state.fillCache.key === key) return Promise.resolve(state.fillCache);
      var k = Math.min(4, 2400 / Math.max(state.size.w, state.size.h));
      var off = document.createElement("canvas"), ctx = off.getContext("2d", { willReadFrequently: true });
      return state.doc.render(state.page, k, off, ctx).then(function() {
        state.fillCache = { key, data: ctx.getImageData(0, 0, off.width, off.height).data, W: off.width, H: off.height, k: off.width / state.size.w };
        return state.fillCache;
      });
    }
    function fillAt(p) {
      var it = activeItem();
      if (!it || it.kind !== "area") it = addItem("area", "Rooms", null, true);
      if (!pageData().scale) {
        TK.toast("Set the scale for this page first: pick the scale printed on the sheet, or click 📏 Scale and click a known length.", "error");
        flashScale();
        return;
      }
      stage.classList.add("is-busy");
      fillImage().then(function(im) {
        stage.classList.remove("is-busy");
        var sc0 = pageData().scale, gapPx = Math.max(1, Math.ceil(state.gap / sc0 * im.k / 2) + 1);
        var r = traceRoom(im.data, im.W, im.H, p[0] * im.k, p[1] * im.k, gapPx, 170);
        if (r.error) {
          TK.toast({ outside: "Click inside the plan.", on_line: "That's on a line or text. Click an empty spot inside the room.", leak: "The fill spilled out of the room through a wide opening. Raise “Close openings up to” and try again, or draw this room by hand.", tiny: "That space is very small. Click an empty spot inside the room, away from text." }[r.error], "error");
          return;
        }
        var pts = r.pts.map(function(q) {
          return round([q[0] / im.k, q[1] / im.k]);
        });
        var m = { file: t.activeFile, page: state.page, pts };
        if (t.zone) m.zone = t.zone;
        if (state.deduct) m.deduct = true;
        it.marks.push(m);
        changed();
        drawMarks();
        drawSide();
        drawLeft();
        var sc = pageData().scale;
        TK.toast(T("Room measured:") + " " + TK.fixed(polyArea(pts) * sc * sc, 0) + " SF · " + T("adjust its corners with 👆 Select if needed."), "ok");
      }, function() {
        stage.classList.remove("is-busy");
        TK.toast("Couldn't read this page. Try again.", "error");
      });
    }
    function askLength() {
      TK.clear(calBox);
      calBox.hidden = false;
      var ft = h("input", { type: "number", min: "0", step: "1", inputmode: "decimal", "aria-label": "Feet", style: "width:90px" });
      var inch = h("input", { type: "number", min: "0", step: "0.25", inputmode: "decimal", "aria-label": "Inches", style: "width:80px" });
      function apply() {
        var real = TK.num(ft.value) + TK.num(inch.value) / 12;
        var px = dist(state.cal[0], state.cal[1]);
        if (real <= 0 || px <= 0) {
          TK.toast("Enter the real length in feet and inches.", "error");
          return;
        }
        Object.assign(pageData(), { scale: real / px, scaleLabel: T("Calibrated:") + " " + ftIn(real) });
        state.cal = null;
        calBox.hidden = true;
        changed();
        drawLeft();
        setTool(activeItem() ? "measure" : "pan");
        TK.toast("Scale set for this page.", "ok");
      }
      calBox.appendChild(h("strong", { text: T("How long is that in real life?") }));
      calBox.appendChild(h("label", { className: "tk-to-inl" }, [ft, " ft"]));
      calBox.appendChild(h("label", { className: "tk-to-inl" }, [inch, " in"]));
      calBox.appendChild(TK.btn("Set scale", apply, "btn btn-primary btn-sm"));
      calBox.appendChild(TK.btn("Cancel", function() {
        state.cal = null;
        calBox.hidden = true;
        drawMarks();
      }));
      [ft, inch].forEach(function(x) {
        x.addEventListener("keydown", function(e) {
          if (e.key === "Enter") apply();
        });
      });
      setTimeout(function() {
        ft.focus();
      }, 0);
    }
    function el(name, attrs) {
      var n = document.createElementNS(svgNS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    }
    function drawMarks() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      if (!state.doc) return;
      var sw = 2 / state.zoom;
      t.items.forEach(function(item2) {
        var dim = item2.id !== t.active;
        item2.marks.forEach(function(m) {
          if (!here(m)) return;
          var pts = m.pts.map(function(p) {
            return p.join(",");
          }).join(" ");
          if (item2.kind === "linear") svg.appendChild(el("polyline", { points: pts, fill: "none", stroke: item2.color, "stroke-width": sw * 1.5, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: dim ? 0.55 : 1 }));
          if (item2.kind === "area" && !m.deduct) svg.appendChild(el("polygon", { points: pts, fill: item2.color, "fill-opacity": dim ? 0.12 : 0.25, stroke: item2.color, "stroke-width": sw }));
          if (item2.kind === "count") m.pts.forEach(function(p) {
            svg.appendChild(el("circle", { cx: p[0], cy: p[1], r: 7 / state.zoom, fill: item2.color, "fill-opacity": dim ? 0.5 : 0.9, stroke: "#fff", "stroke-width": sw / 1.5 }));
          });
        });
        item2.marks.forEach(function(m) {
          if (!here(m) || !m.deduct) return;
          var pts = m.pts.map(function(p) {
            return p.join(",");
          }).join(" ");
          svg.appendChild(el("polygon", { points: pts, fill: "#ffffff", "fill-opacity": 0.75, stroke: item2.color, "stroke-width": sw, "stroke-dasharray": 5 / state.zoom + " " + 3 / state.zoom }));
        });
        (item2.openings || []).forEach(function(op) {
          var mine = op.id === state.opening;
          op.marks.forEach(function(m) {
            if (!here(m)) return;
            var r2 = 6 / state.zoom;
            m.pts.forEach(function(p) {
              svg.appendChild(el("rect", { x: p[0] - r2, y: p[1] - r2, width: r2 * 2, height: r2 * 2, fill: "#ffffff", stroke: item2.color, "stroke-width": mine ? sw * 1.5 : sw, opacity: dim && !mine ? 0.6 : 1 }));
              svg.appendChild(el("line", { x1: p[0] - r2, y1: p[1] - r2, x2: p[0] + r2, y2: p[1] + r2, stroke: item2.color, "stroke-width": sw }));
            });
          });
        });
      });
      if (t.showMarkups !== false) t.markups.forEach(function(mk) {
        if (here(mk)) drawMarkup(mk, sw, state.sel && state.sel.markup === mk.id);
      });
      if (state.temp) {
        var tp = { type: state.tool === "dim" ? "dim" : state.tool.slice(3), pts: [state.temp, state.hover || state.temp], color: state.tool === "dim" ? "#1d2a4a" : state.mkColor };
        drawMarkup(tp, sw, false, true);
      }
      if (state.drawing) {
        var item = activeItem() || {};
        var color = state.drawing.deduct ? "#b42318" : item.color || "#e4572e";
        var live = state.drawing.pts.concat(state.hover ? [state.hover] : []);
        var lp = live.map(function(p) {
          return p.join(",");
        }).join(" ");
        svg.appendChild(el(item.kind === "area" ? "polygon" : "polyline", { points: lp, fill: item.kind === "area" ? color : "none", "fill-opacity": 0.15, stroke: color, "stroke-width": sw * 1.5, "stroke-dasharray": 6 / state.zoom + " " + 4 / state.zoom }));
        state.drawing.pts.forEach(function(p) {
          svg.appendChild(el("circle", { cx: p[0], cy: p[1], r: 3 / state.zoom, fill: color }));
        });
      }
      if (state.cal) {
        var c = state.cal.concat(state.cal.length === 1 && state.hover ? [state.hover] : []);
        if (c.length === 2) svg.appendChild(el("line", { x1: c[0][0], y1: c[0][1], x2: c[1][0], y2: c[1][1], stroke: "#d9a441", "stroke-width": sw * 2 }));
        state.cal.forEach(function(p) {
          svg.appendChild(el("circle", { cx: p[0], cy: p[1], r: 4 / state.zoom, fill: "#d9a441", stroke: "#000", "stroke-width": sw / 2 }));
        });
      }
      var s = pageData().scale;
      if (t.labels !== false && s) {
        t.items.forEach(function(item2) {
          item2.marks.forEach(function(m) {
            if (!here(m) || item2.kind === "count") return;
            if (item2.kind === "linear") {
              var best = 1, bl = -1;
              for (var k = 1; k < m.pts.length; k++) {
                var l = dist(m.pts[k - 1], m.pts[k]);
                if (l > bl) {
                  bl = l;
                  best = k;
                }
              }
              var a = m.pts[best - 1], b = m.pts[best];
              label((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6 / state.zoom, ftIn(polyLen(m.pts) * s), item2.color);
            } else {
              var cx = 0, cy = 0;
              m.pts.forEach(function(q2) {
                cx += q2[0];
                cy += q2[1];
              });
              label(cx / m.pts.length, cy / m.pts.length, (m.deduct ? "− " : "") + TK.fixed(polyArea(m.pts) * s * s, 0) + " SF", item2.color);
            }
          });
        });
      }
      var sm = state.tool === "select" ? selMark(state.sel) : null;
      if (sm && here(sm)) {
        var sit = itemById(state.sel.item);
        if (state.sel.pi !== void 0) {
          var q = sm.pts[state.sel.pi];
          if (q) svg.appendChild(el("circle", { cx: q[0], cy: q[1], r: 11 / state.zoom, fill: "none", stroke: "#111", "stroke-width": sw, "stroke-dasharray": 3 / state.zoom + " " + 2 / state.zoom }));
        } else {
          var sp = sm.pts.map(function(p) {
            return p.join(",");
          }).join(" ");
          svg.appendChild(el(sit.kind === "area" ? "polygon" : "polyline", { points: sp, fill: "none", stroke: "#111", "stroke-width": sw * 3, "stroke-opacity": 0.35, "stroke-linejoin": "round" }));
          sm.pts.forEach(function(p) {
            svg.appendChild(el("circle", { cx: p[0], cy: p[1], r: 5 / state.zoom, fill: "#fff", stroke: sit.color, "stroke-width": sw }));
          });
        }
      }
      if (state.drawing && state.hover && s) {
        var di = activeItem() || {}, pts2 = state.drawing.pts.concat([state.hover]), txt;
        if (di.kind === "area") txt = pts2.length >= 3 ? "≈ " + TK.fixed(polyArea(pts2) * s * s, 0) + " SF" : "";
        else if (state.drawing.pts.length) {
          var seg = dist(state.drawing.pts[state.drawing.pts.length - 1], state.hover) * s;
          txt = ftIn(seg) + (state.drawing.pts.length > 1 ? "  ·  " + T("total") + " " + ftIn(polyLen(pts2) * s) : "");
        }
        if (txt) label(state.hover[0] + 14 / state.zoom, state.hover[1] - 12 / state.zoom, txt, "#111", "start");
      }
      if (state.cal && state.cal.length === 1 && state.hover && s) label(state.hover[0] + 14 / state.zoom, state.hover[1] - 12 / state.zoom, T("current scale:") + " " + ftIn(dist(state.cal[0], state.hover) * s), "#111", "start");
      if (state.snapHit && (state.drawing || state.cal || state.dragPt)) {
        var r = 7 / state.zoom;
        svg.appendChild(el("rect", { x: state.snapHit[0] - r, y: state.snapHit[1] - r, width: r * 2, height: r * 2, fill: "none", stroke: "#e91e63", "stroke-width": sw }));
      }
    }
    function drawMarkup(mk, sw, selected, preview) {
      var a = mk.pts[0], b = mk.pts[1] || a, c = mk.color || "#e53935", op = preview ? 0.7 : 1;
      var x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), hh = Math.abs(b[1] - a[1]);
      if (mk.type === "highlight") svg.appendChild(el("rect", { x, y, width: w, height: hh, fill: c, "fill-opacity": 0.28, stroke: "none" }));
      else if (mk.type === "cloud") svg.appendChild(el("path", { d: cloudPath(x, y, w, hh), fill: "none", stroke: c, "stroke-width": sw * 1.6, opacity: op }));
      else if (mk.type === "arrow" || mk.type === "dim") {
        svg.appendChild(el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: c, "stroke-width": sw * 1.6, opacity: op }));
        var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 12 / state.zoom;
        var head = function(p, dir) {
          return [p[0] - dir * L * Math.cos(ang - 0.4), p[1] - dir * L * Math.sin(ang - 0.4)] + " " + p.join(",") + " " + [p[0] - dir * L * Math.cos(ang + 0.4), p[1] - dir * L * Math.sin(ang + 0.4)];
        };
        svg.appendChild(el("polyline", { points: head(b, 1), fill: "none", stroke: c, "stroke-width": sw * 1.6, opacity: op }));
        if (mk.type === "dim") {
          svg.appendChild(el("polyline", { points: head(a, -1), fill: "none", stroke: c, "stroke-width": sw * 1.6, opacity: op }));
          var s2 = pageData().scale;
          label((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 10 / state.zoom, s2 ? ftIn(dist(a, b) * s2) : T("set the scale"), "#111");
        }
      } else if (mk.type === "text") {
        var n = el("text", { x: a[0], y: a[1], "font-size": 14 / state.zoom, "font-weight": 700, "font-family": "Montserrat, Arial, sans-serif", fill: c, stroke: "#ffffff", "stroke-width": 3 / state.zoom, "paint-order": "stroke", "dominant-baseline": "middle" });
        n.textContent = mk.text || "";
        svg.appendChild(n);
      } else if (mk.type === "note") {
        var r = 9 / state.zoom;
        svg.appendChild(el("rect", { x: a[0] - r, y: a[1] - r, width: r * 2, height: r * 2, rx: 2 / state.zoom, fill: "#ffe680", stroke: c, "stroke-width": sw }));
        var nt = el("text", { x: a[0] + r * 1.5, y: a[1], "font-size": 12 / state.zoom, "font-family": "Montserrat, Arial, sans-serif", fill: "#111", stroke: "#fff8d6", "stroke-width": 4 / state.zoom, "paint-order": "stroke", "dominant-baseline": "middle" });
        nt.textContent = String(mk.text || "").slice(0, 80) + (String(mk.text || "").length > 80 ? "…" : "");
        svg.appendChild(nt);
      }
      if (selected) {
        var pad = 6 / state.zoom, bx = mk.type === "text" || mk.type === "note" ? [a[0] - 12 / state.zoom, a[1] - 12 / state.zoom, 160 / state.zoom, 24 / state.zoom] : [x - pad, y - pad, w + pad * 2, hh + pad * 2];
        svg.appendChild(el("rect", { x: bx[0], y: bx[1], width: bx[2], height: bx[3], fill: "none", stroke: "#111", "stroke-width": sw, "stroke-dasharray": 4 / state.zoom + " " + 3 / state.zoom }));
      }
    }
    function cloudPath(x, y, w, hh) {
      var step = Math.max(10 / state.zoom, Math.min(w, hh) / 6), d2 = "M" + x + "," + y, r = step / 2;
      var edge = function(x1, y1, x2, y2) {
        var len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / step));
        for (var i = 1; i <= n; i++) d2 += " A" + r + "," + r + " 0 0,1 " + (x1 + (x2 - x1) * i / n) + "," + (y1 + (y2 - y1) * i / n);
      };
      edge(x, y, x + w, y);
      edge(x + w, y, x + w, y + hh);
      edge(x + w, y + hh, x, y + hh);
      edge(x, y + hh, x, y);
      return d2;
    }
    function label(x, y, text, color, anchor) {
      var n = el("text", { x, y, "font-size": 12 / state.zoom, "font-weight": 700, "font-family": "Montserrat, Arial, sans-serif", fill: color === "#111" ? "#111" : shade(color), stroke: "#ffffff", "stroke-width": 3.5 / state.zoom, "paint-order": "stroke", "stroke-linejoin": "round", "text-anchor": anchor || "middle", "dominant-baseline": "middle", "pointer-events": "none" });
      n.textContent = text;
      svg.appendChild(n);
    }
    function shade(hex) {
      var m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || "");
      if (!m) return "#111";
      return "rgb(" + [1, 2, 3].map(function(i) {
        return Math.round(parseInt(m[i], 16) * 0.55);
      }).join(",") + ")";
    }
    var TOOL_NAMES = { pan: "Drag", select: "Select", scale: "Scale", measure: "Takeoff", opening: "Openings", dim: "Ruler", fill: "Auto area", "mk-highlight": "Highlight", "mk-cloud": "Cloud", "mk-arrow": "Arrow", "mk-text": "Text", "mk-note": "Note" };
    function status() {
      TK.clear(statusBar);
      statusBar.appendChild(nextBtn);
      if (!state.doc) return;
      var pg = pageData(), sc = pg.scale, it = activeItem();
      var bits = [T("Page") + " " + state.page + " / " + state.doc.pages, T("Scale:") + " " + (sc ? pg.scaleLabel || T("Calibrated") : T("not set")), Math.round(state.zoom * 100) + "%", T("Tool:") + " " + T(TOOL_NAMES[state.tool] || "")];
      if (state.pointer && sc) bits.push("X " + ftIn(state.pointer[0] * sc) + "  Y " + ftIn(state.pointer[1] * sc));
      bits.forEach(function(b2) {
        statusBar.appendChild(h("span", { text: b2 }));
      });
      if (pg.name) statusBar.appendChild(h("span", { "data-no-translate": "", text: pg.name }));
      if (it) statusBar.appendChild(h("span", {}, [T("Item:") + " ", h("strong", { "data-no-translate": "", text: it.name })]));
      if (state.hint) statusBar.appendChild(h("span", { className: "tk-to-shint" + (pg.scale ? "" : " is-warn"), text: state.hint }));
    }
    var thumbBusy = false;
    function thumbFor(fid, pgn) {
      return state.thumbs[fid + "/" + pgn];
    }
    function makeThumbs() {
      if (thumbBusy || !state.doc || state.leftTab !== "pages") return;
      var f = file();
      if (!f) return;
      var need = [];
      for (var i = 1; i <= Math.min(state.doc.pages, 200); i++) if (!thumbFor(f.id, i)) need.push(i);
      if (!need.length) return;
      thumbBusy = true;
      var doc = state.doc, fid = f.id;
      (function next() {
        var pgn = need.shift();
        if (pgn === void 0 || doc !== state.doc) {
          thumbBusy = false;
          return;
        }
        doc.size(pgn).then(function(sz) {
          var cv = document.createElement("canvas"), ctx = cv.getContext("2d");
          return doc.render(pgn, 150 / sz.w, cv, ctx).then(function() {
            ctx.globalCompositeOperation = "destination-over";
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, cv.width, cv.height);
            state.thumbs[fid + "/" + pgn] = cv.toDataURL("image/jpeg", 0.7);
            var img = left.querySelector('[data-thumb="' + fid + "/" + pgn + '"]');
            if (img) img.src = state.thumbs[fid + "/" + pgn];
          });
        }).catch(function() {
        }).then(next);
      })();
    }
    function marksOn(fid, pgn) {
      var n = 0;
      t.items.forEach(function(it) {
        it.marks.forEach(function(m) {
          if (m.file === fid && m.page === pgn) n++;
        });
      });
      t.markups.forEach(function(m) {
        if (m.file === fid && m.page === pgn) n++;
      });
      return n;
    }
    var DISC = [["G", "General"], ["C", "Civil"], ["L", "Landscape"], ["A", "Architectural"], ["I", "Interiors"], ["S", "Structural"], ["M", "Mechanical"], ["E", "Electrical"], ["P", "Plumbing"], ["FP", "Fire protection"], ["T", "Telecom"], ["?", "Unsorted"]];
    function discOf(name) {
      var m = String(name || "").toUpperCase().match(/^\s*(FP|[GCLAISMEPT])[-\s.]?\d/);
      return m ? m[1] : "?";
    }
    function discName(k) {
      var x = DISC.filter(function(dd) {
        return dd[0] === k;
      })[0];
      return x ? x[1] : "Unsorted";
    }
    function itemOn(it, fid, pgn) {
      var on1 = function(m) {
        return m.file === fid && m.page === pgn;
      };
      var c = JSON.parse(JSON.stringify(it));
      c.marks = c.marks.filter(on1);
      (c.openings || []).forEach(function(op) {
        op.marks = op.marks.filter(on1);
        op.extra = 0;
      });
      return c;
    }
    function drawLeft() {
      TK.clear(left);
      var tabsL = h("div", { className: "tk-to-ltabs", role: "tablist" });
      [["pages", "Pages"], ["summary", "Summary"], ["notes", "Notes"]].forEach(function(x) {
        tabsL.appendChild(h("button", { type: "button", role: "tab", className: "tk-to-ltab" + (state.leftTab === x[0] ? " is-on" : ""), "aria-selected": String(state.leftTab === x[0]), text: T(x[1]), onclick: function() {
          state.leftTab = x[0];
          drawLeft();
        } }));
      });
      left.appendChild(tabsL);
      var box = h("div", { className: "tk-to-lbody" });
      left.appendChild(box);
      if (state.leftTab === "pages") {
        let drawSheets = function() {
          if (pv !== "disc") {
            drawLeft();
            setTimeout(function() {
              var x = left.querySelector(".tk-to-psearch");
              if (x) {
                x.focus();
                x.value = state.pageQ || "";
              }
            }, 0);
            return;
          }
          TK.clear(sheetsBox);
          var q = (state.pageQ || "").toLowerCase().trim(), groups = {};
          t.files.forEach(function(f) {
            for (var i = 1; i <= (f.pages || 1); i++) {
              var pd = f.pageData[i] || {}, nm = pd.name || "";
              if (q && (nm + " " + f.name + " p" + i).toLowerCase().indexOf(q) === -1) continue;
              var dk = pd.disc || discOf(nm);
              (groups[dk] || (groups[dk] = [])).push({ f, pg: i, pd, nm });
            }
          });
          state.discClosed = state.discClosed || {};
          DISC.map(function(x) {
            return x[0];
          }).concat(["?"]).forEach(function(dk) {
            var list = groups[dk];
            if (!list) return;
            list.sort(function(a, b) {
              return (a.nm || "~").localeCompare(b.nm || "~", void 0, { numeric: true });
            });
            var closed = state.discClosed[dk] && !q;
            sheetsBox.appendChild(h("button", { type: "button", className: "tk-to-folder", "aria-expanded": String(!closed), onclick: function() {
              state.discClosed[dk] = !closed;
              drawSheets();
            } }, [h("span", { "aria-hidden": "true", text: closed ? "▸ 📁 " : "▾ 📂 " }), T(discName(dk)), h("span", { className: "small muted", text: " (" + list.length + ")" })]));
            if (closed) return;
            list.forEach(function(x) {
              var on1 = x.f.id === t.activeFile && x.pg === state.page, n = marksOn(x.f.id, x.pg);
              var sel = h("select", { className: "tk-to-dsel", "aria-label": T("Discipline"), title: T("Discipline") }, DISC.map(function(dd) {
                return h("option", { value: dd[0], selected: dd[0] === (x.pd.disc || discOf(x.nm)) ? "selected" : null, text: dd[0] === "?" ? "—" : dd[0] });
              }));
              sel.addEventListener("click", function(e) {
                e.stopPropagation();
              });
              sel.addEventListener("change", function() {
                (x.f.pageData[x.pg] = x.f.pageData[x.pg] || {}).disc = sel.value;
                changed();
                drawSheets();
              });
              sheetsBox.appendChild(h("div", { className: "tk-to-sheetrow" + (on1 ? " is-on" : ""), role: "button", tabindex: "0", onclick: function() {
                if (x.f.id !== t.activeFile) {
                  t.filePage[x.f.id] = x.pg;
                  showFile(x.f.id);
                } else goPage(x.pg);
                drawSheets();
              }, onkeydown: function(e) {
                if (e.key === "Enter") e.currentTarget.click();
              } }, [h("strong", { "data-no-translate": "", text: x.nm || T("Page") + " " + x.pg }), h("span", { className: "small muted", "data-no-translate": "", text: (t.files.length > 1 ? x.f.name + " · " : "") + "p." + x.pg + (n ? " · " + n + " " + T(n === 1 ? "mark" : "marks") : "") + (x.pd.scale ? " · ✓" : "") }), sel]));
            });
          });
          if (!sheetsBox.firstChild) sheetsBox.appendChild(h("p", { className: "small muted", text: q ? T("No sheet matches.") : T("Name your sheets (A-101, S-201…) in By file view to sort them into folders.") }));
        };
        var pv = state.pageView || "file";
        var vt = h("div", { className: "tk-to-pv" }, [["file", "By file"], ["disc", "By discipline"]].map(function(x) {
          return h("button", { type: "button", className: "tk-to-pvb" + (pv === x[0] ? " is-on" : ""), text: T(x[1]), onclick: function() {
            state.pageView = x[0];
            drawLeft();
          } });
        }));
        var sq = h("input", { type: "search", className: "tk-to-psearch", placeholder: T("Find a sheet (A-101…)"), "aria-label": T("Find a sheet"), value: state.pageQ || "" });
        sq.addEventListener("input", function() {
          state.pageQ = sq.value;
          drawSheets();
        });
        box.appendChild(vt);
        box.appendChild(sq);
        var sheetsBox = h("div");
        box.appendChild(sheetsBox);
        if (pv === "disc") {
          drawSheets();
          return;
        }
        t.files.forEach(function(f) {
          var isOn = f.id === t.activeFile;
          sheetsBox.appendChild(h("button", { type: "button", className: "tk-to-lfile" + (isOn ? " is-on" : ""), onclick: function() {
            if (!isOn) showFile(f.id);
          } }, [h("span", { "data-no-translate": "", text: f.name }), h("span", { className: "small muted", text: " · " + (f.pages || 1) + " " + T((f.pages || 1) === 1 ? "page" : "pages") })]));
          if (!isOn) return;
          var list = h("div", { className: "tk-to-pages" });
          var fq = (state.pageQ || "").toLowerCase().trim();
          for (var i = 1; i <= (f.pages || 1); i++) (function(pgn) {
            var pd = f.pageData[pgn] || {}, here2 = pgn === state.page, n = marksOn(f.id, pgn);
            if (fq && ((pd.name || "") + " p" + pgn).toLowerCase().indexOf(fq) === -1) return;
            var name = h("input", { type: "text", maxlength: "40", placeholder: T("Sheet name, e.g. A-101"), "aria-label": T("Sheet name") });
            name.value = pd.name || "";
            name.addEventListener("input", function() {
              (f.pageData[pgn] = f.pageData[pgn] || {}).name = name.value.trim();
              changed();
            });
            name.addEventListener("click", function(e) {
              e.stopPropagation();
            });
            var card = h("div", { className: "tk-to-page" + (here2 ? " is-on" : ""), tabindex: "0", role: "button", "aria-label": T("Page") + " " + pgn, onclick: function() {
              goPage(pgn);
            }, onkeydown: function(e) {
              if (e.key === "Enter") goPage(pgn);
            } }, [h("img", { className: "tk-to-thumb", alt: "", "data-thumb": f.id + "/" + pgn, src: thumbFor(f.id, pgn) || "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }), h("div", { className: "tk-to-pmeta" }, [h("strong", { text: T("Page") + " " + pgn }), h("span", { className: "small " + (pd.scale ? "" : "tk-late-text"), text: pd.scale ? "✓ " + (pd.scaleLabel || T("Calibrated")) : T("No scale") }), n ? h("span", { className: "small muted", text: n + " " + T(n === 1 ? "mark" : "marks") }) : null, name])]);
            list.appendChild(card);
          })(i);
          sheetsBox.appendChild(list);
        });
        setTimeout(makeThumbs, 50);
      } else if (state.leftTab === "summary") {
        if (!t.items.length) {
          box.appendChild(h("p", { className: "small muted", text: T("Measure something and the totals per sheet show here.") }));
          return;
        }
        var sheets = [];
        t.files.forEach(function(f) {
          for (var i = 1; i <= (f.pages || 1); i++) if (t.items.some(function(it) {
            return it.marks.some(function(m) {
              return m.file === f.id && m.page === i;
            });
          })) sheets.push([f, i]);
        });
        t.items.forEach(function(it) {
          var mq = mainQty(t, it);
          var rows = sheets.map(function(sh) {
            var c = itemOn(it, sh[0].id, sh[1]);
            if (!c.marks.length) return null;
            var q = mainQty(t, c), pd = sh[0].pageData[sh[1]] || {};
            return h("div", { className: "tk-to-sumrow" }, [h("button", { type: "button", className: "btn-link", "data-no-translate": "", text: (pd.name || T("p.") + " " + sh[1]) + (t.files.length > 1 ? " · " + sh[0].name : ""), onclick: function() {
              if (sh[0].id !== t.activeFile) {
                t.filePage[sh[0].id] = sh[1];
                showFile(sh[0].id);
              } else goPage(sh[1]);
            } }), h("span", { text: TK.fixed(q[0], q[1] === "EA" ? 0 : 1) + " " + q[1] })]);
          }).filter(Boolean);
          var zs = zoneSplit(t, it);
          if (zs.length) rows = zs.map(function(z) {
            return h("div", { className: "tk-to-sumrow tk-to-zrow" }, [h("span", { text: "▣ " + T(z.name) }), h("span", { text: TK.fixed(z.value, z.unit === "EA" ? 0 : 1) + " " + z.unit })]);
          }).concat(rows);
          box.appendChild(h("div", { className: "tk-to-sum" + (it.id === t.active ? " is-on" : "") }, [h("div", { className: "tk-to-sumhead" }, [h("span", { className: "tk-to-dot", style: "background:" + it.color }), h("strong", { "data-no-translate": "", text: it.name }), h("span", { text: TK.fixed(mq[0], mq[1] === "EA" ? 0 : 1) + " " + mq[1] })])].concat(rows)));
        });
      } else {
        var pd2 = pageData();
        var ta = h("textarea", { rows: 8, placeholder: T("Notes for this page: questions for the architect, assumptions, what's left to measure…"), "aria-label": T("Page notes") });
        ta.value = pd2.notes || "";
        ta.addEventListener("input", function() {
          pageData().notes = ta.value;
          changed();
        });
        box.appendChild(h("p", { className: "tk-label", text: T("Page") + " " + state.page }));
        box.appendChild(ta);
        var others = [];
        t.files.forEach(function(f) {
          Object.keys(f.pageData).forEach(function(k) {
            if (f.pageData[k].notes && !(f.id === t.activeFile && +k === state.page)) others.push([f, +k]);
          });
        });
        if (others.length) {
          box.appendChild(h("p", { className: "tk-label", style: "margin-top:12px", text: T("Other pages with notes") }));
          others.forEach(function(o) {
            box.appendChild(h("button", { type: "button", className: "btn-link", style: "display:block", text: T("Page") + " " + o[1] + (t.files.length > 1 ? " · " + o[0].name : ""), onclick: function() {
              if (o[0].id !== t.activeFile) {
                t.filePage[o[0].id] = o[1];
                showFile(o[0].id);
              } else goPage(o[1]);
              state.leftTab = "notes";
            } }));
          });
        }
      }
    }
    function addFromTemplate(groupIdx, tpl) {
      var dims = Object.assign({}, tpl[2] || {}), extra = { dims: {} };
      if (dims.height) {
        extra.height = dims.height;
        delete dims.height;
      }
      extra.dims = dims;
      extra.color = COLORS[(groupIdx + t.items.length) % COLORS.length];
      if (tpl[3]) extra.segments = true;
      var item = addItem(tpl[1], tpl[0], extra, true);
      var words = String(tpl[0]).toLowerCase().split(/[^a-z0-9]+/).filter(function(w) {
        return w.length > 3;
      });
      var best = null, bs = 0;
      (d.assemblies || []).forEach(function(asm) {
        var nm = String(asm.name || "").toLowerCase(), sc = words.filter(function(w) {
          return nm.indexOf(w) !== -1;
        }).length;
        if (sc > bs && !unitProblem(item, asm)) {
          bs = sc;
          best = asm;
        }
      });
      if (best) item.asm = best.id;
      changed();
      state.rightTab = "items";
      setTool(state.doc ? "measure" : "pan");
      TK.toast(T("Added:") + " " + item.name + (best ? " · " + T("priced with") + " " + best.name : ""), "ok");
    }
    function drawTemplates() {
      var q = h("input", { type: "search", placeholder: T("Search templates"), "aria-label": T("Search templates"), className: "tk-to-tsearch" });
      var listBox = h("div", {});
      function draw() {
        TK.clear(listBox);
        var term = q.value.trim().toLowerCase();
        TEMPLATES.forEach(function(g, gi) {
          var items = g[1].filter(function(x) {
            return !term || T(x[0]).toLowerCase().indexOf(term) !== -1 || x[0].toLowerCase().indexOf(term) !== -1 || T(g[0]).toLowerCase().indexOf(term) !== -1;
          });
          if (!items.length) return;
          var det = h("details", { className: "tk-to-tgroup", open: term || state.tplOpen[gi] ? "open" : null }, [h("summary", { text: T(g[0]) + " (" + items.length + ")" })]);
          det.addEventListener("toggle", function() {
            state.tplOpen[gi] = det.open;
          });
          items.forEach(function(x) {
            var unit = x[1] === "area" ? "SF" : x[1] === "count" ? "EA" : "LF";
            det.appendChild(h("button", { type: "button", className: "tk-to-tpl", title: T("Add this item and start measuring"), onclick: function() {
              addFromTemplate(gi, x);
            } }, [h("span", { text: T(x[0]) }), h("span", { className: "tk-to-tunit", text: unit })]));
          });
          listBox.appendChild(det);
        });
      }
      q.addEventListener("input", draw);
      draw();
      side.appendChild(q);
      side.appendChild(listBox);
      side.appendChild(h("p", { className: "small muted", style: "margin-top:8px", text: T("Each template adds a takeoff item with its usual dimensions (thickness, wall height, spacing…). Edit anything after adding it.") }));
    }
    function addItem(kind, name, extra, noTool) {
      var item = Object.assign({ id: TK.uid(), name: T(name), kind, color: COLORS[t.items.length % COLORS.length], height: kind === "linear" ? 0 : null, asm: "", marks: [] }, extra || {});
      if (kind === "linear" && !item.openings) item.openings = [];
      t.items.push(item);
      t.active = item.id;
      state.deduct = false;
      state.rightTab = "items";
      changed();
      if (noTool) {
        drawSide();
        return item;
      }
      setTool("measure");
      return item;
    }
    var AI_OK = "pv_takeoff_ai_ok";
    function aiAccepted() {
      try {
        return localStorage.getItem(AI_OK) === "1";
      } catch (e) {
        return false;
      }
    }
    function aiNotice(cls) {
      return h("p", { className: "tk-ai-note " + (cls || ""), role: "note" }, [h("strong", { text: T("AI is not precise.") + " " }), h("span", { text: T("Its marks are approximate and only here to assist you. Check every item against the plan before you use the numbers.") })]);
    }
    function aiDisclaimer(go) {
      var cb = h("input", { type: "checkbox", id: "tkAiOk" });
      var go2 = TK.btn("Continue", function() {
        if (!cb.checked) return;
        try {
          localStorage.setItem(AI_OK, "1");
        } catch (e) {
        }
        ov.remove();
        go();
      }, "btn btn-primary btn-sm");
      go2.disabled = true;
      cb.addEventListener("change", function() {
        go2.disabled = !cb.checked;
      });
      var ov = h("div", { className: "tk-ai-ov", role: "dialog", "aria-modal": "true", "aria-label": T("Before you use the AI assistant") }, [h("div", { className: "tk-ai-dlg" }, [h("h3", { text: "✦ " + T("Before you use the AI assistant") }), h("p", { text: T("The AI looks at this sheet and suggests what to measure and roughly where. It is not precise and it can miss things, double count, or mark the wrong place.") }), h("p", { text: T("It is just for assistance. You stay responsible for the takeoff: check every suggestion and fix the marks before you rely on any quantity.") }), h("label", { className: "tk-check small", style: "border:0;padding:4px 0" }, [cb, h("span", { text: T("I understand it is not precise and is only for assistance.") })]), h("div", { className: "tk-ai-btns" }, [TK.btn("Cancel", function() {
        ov.remove();
      }), go2])])]);
      document.body.appendChild(ov);
      setTimeout(function() {
        cb.focus();
      }, 0);
    }
    function aiSheetJpeg() {
      var k = Math.min(3, 1600 / Math.max(state.size.w, state.size.h));
      var cv = document.createElement("canvas"), ctx = cv.getContext("2d");
      return state.doc.render(state.page, k, cv, ctx).then(function() {
        return new Promise(function(ok, no) {
          cv.toBlob(function(b) {
            b ? ok(b) : no(new Error("img"));
          }, "image/jpeg", 0.8);
        });
      });
    }
    function aiScan(box) {
      aiOpen = true;
      box.classList.remove("is-min");
      if (!state.doc) {
        TK.toast("Open the plan file first.", "error");
        return;
      }
      TK.clear(box);
      box.appendChild(h("p", { className: "small muted", text: "✦ " + T("Reading this sheet…") }));
      aiSheetJpeg().then(function(blob) {
        var f = file();
        return fetch("/api/toolkit/takeoff-ai", { method: "POST", credentials: "same-origin", headers: { "content-type": "image/jpeg", "x-sheet": encodeURIComponent(f && f.name || "") }, body: blob });
      }).then(function(res) {
        return res.json().catch(function() {
          return {};
        }).then(function(j) {
          if (!res.ok) throw new Error(j.message || T("The AI assistant didn't answer. Please try again."));
          return j;
        });
      }).then(function(j) {
        aiReview(box, j);
      }, function(e) {
        aiCard(box, e && e.message);
      });
    }
    function aiAddSelected(res, picks) {
      var sz = state.size, n = 0, noScale = !pageData().scale;
      res.items.forEach(function(it, i) {
        if (!picks[i]) return;
        var x = function(v) {
          return round([v / 1e3 * sz.w, 0])[0];
        }, y = function(v) {
          return round([0, v / 1e3 * sz.h])[1];
        };
        var item = addItem(it.kind, it.name, { ai: true, aiNote: it.note || "" }, true);
        if (it.kind === "count" && it.points.length) {
          var m = { file: t.activeFile, page: state.page, pts: it.points.map(function(q) {
            return [x(q[0]), y(q[1])];
          }) };
          if (t.zone) m.zone = t.zone;
          item.marks.push(m);
        }
        if (it.kind === "area") it.rects.forEach(function(r) {
          var m2 = { file: t.activeFile, page: state.page, pts: [[x(r[0]), y(r[1])], [x(r[0] + r[2]), y(r[1])], [x(r[0] + r[2]), y(r[1] + r[3])], [x(r[0]), y(r[1] + r[3])]] };
          if (t.zone) m2.zone = t.zone;
          item.marks.push(m2);
        });
        n++;
      });
      changed();
      drawSide();
      drawMarks();
      drawTools();
      TK.toast(n + " " + T("AI items added. They are approximate: check them on the plan.") + (noScale ? " " + T("Set this page's scale to get lengths and areas.") : ""), "ok");
    }
    function aiReview(box, res) {
      TK.clear(box);
      box.appendChild(h("p", { className: "tk-ai-h", text: "✦ " + T("AI suggestions") }));
      box.appendChild(aiNotice("is-strong"));
      if (res.summary) box.appendChild(h("p", { className: "small", text: res.summary }));
      if (!res.items.length) {
        box.appendChild(h("p", { className: "small muted", text: T("The AI didn't find anything it was sure about on this sheet.") }));
        box.appendChild(TK.btn("Close", function() {
          aiCard(box);
        }));
        return;
      }
      var picks = res.items.map(function() {
        return true;
      });
      var list = h("div", { className: "tk-ai-list" });
      res.items.forEach(function(it, i) {
        var cb = h("input", { type: "checkbox", checked: "checked", "aria-label": it.name });
        cb.addEventListener("change", function() {
          picks[i] = cb.checked;
        });
        var cnt = it.kind === "count" ? it.points.length + " " + T("found") : it.kind === "area" ? it.rects.length + " " + T(it.rects.length === 1 ? "area" : "areas") : T("measure it yourself");
        list.appendChild(h("label", { className: "tk-ai-row" }, [cb, h("span", { className: "tk-ai-rt" }, [h("strong", { text: it.name }), h("small", { text: " · " + it.unit + " · " + cnt + " · " + T(it.confidence) }), it.note ? h("em", { className: "small muted", text: it.note }) : null])]));
      });
      box.appendChild(list);
      box.appendChild(h("div", { className: "tk-ai-btns" }, [TK.btn("Add selected", function() {
        aiAddSelected(res, picks);
        aiCard(box);
      }, "btn btn-primary btn-sm"), TK.btn("Discard", function() {
        aiCard(box);
      })]));
      box.appendChild(h("p", { className: "small muted", text: T("Counts and areas are placed by eye. Use 👆 Select to move or fix each mark.") }));
    }
    var aiOpen = false;
    function aiCard(box, err) {
      TK.clear(box);
      var open = aiOpen || !!err;
      box.classList.toggle("is-min", !open);
      var head = h("button", { type: "button", className: "tk-ai-head", "aria-expanded": open ? "true" : "false", title: T(open ? "Fold the AI assistant away" : "Open the AI assistant"), onclick: function() {
        aiOpen = !open;
        aiCard(box);
      } }, [h("span", { className: "tk-ai-h", text: "✦ " + T("AI assistant") }), h("span", { className: "tk-ai-beta", text: "BETA" }), h("span", { className: "tk-ai-chev", "aria-hidden": "true", text: open ? "⌃" : "⌄" })]);
      box.appendChild(head);
      if (!open) return;
      box.appendChild(h("p", { className: "small muted", style: "margin:6px 0", text: T("Let the AI read this sheet and suggest what to measure, with rough marks. You review it before anything is added.") }));
      box.appendChild(aiNotice());
      if (err) box.appendChild(h("p", { className: "tk-late-text", style: "margin:4px 0", text: err }));
      box.appendChild(TK.btn("✦ " + T("Scan this page"), function() {
        if (aiAccepted()) aiScan(box);
        else aiDisclaimer(function() {
          aiScan(box);
        });
      }, "btn btn-sm tk-ai-go"));
    }
    function activeItem() {
      return t.items.filter(function(i) {
        return i.id === t.active;
      })[0] || null;
    }
    function numInput(val, onInput, w, label2) {
      var i = h("input", { type: "number", min: "0", step: "0.25", inputmode: "decimal", "aria-label": T(label2), style: "width:" + (w || 60) + "px" });
      i.value = val === null || val === void 0 || val === 0 ? "" : val;
      i.addEventListener("input", function() {
        onInput(TK.num(i.value));
      });
      return i;
    }
    var itemMenu = null;
    function closeItemMenu() {
      if (itemMenu) {
        itemMenu.remove();
        itemMenu = null;
      }
      document.removeEventListener("mousedown", outsideItemMenu, true);
      document.removeEventListener("keydown", escItemMenu, true);
      var b = side.querySelector(".tk-to-itemsel");
      if (b) b.setAttribute("aria-expanded", "false");
    }
    function outsideItemMenu(e) {
      if (itemMenu && !itemMenu.contains(e.target) && !(e.target.closest && e.target.closest(".tk-to-itemsel"))) closeItemMenu();
    }
    function escItemMenu(e) {
      if (e.key === "Escape") closeItemMenu();
    }
    function itemQtyText(item) {
      var mq = mainQty(t, item);
      return TK.fixed(mq[0], mq[1] === "EA" ? 0 : 1) + " " + mq[1];
    }
    function pickItem(item) {
      closeItemMenu();
      if (t.active !== item.id) {
        t.active = item.id;
        state.deduct = false;
        on();
      }
      if (state.tool === "opening") setTool("measure");
      else {
        drawSide();
        drawMarks();
        drawTools();
      }
    }
    function itemSelector() {
      var cur = activeItem() || t.items[0], n = cur.marks.length;
      var btn = h("button", { type: "button", className: "tk-to-itemsel", "aria-haspopup": "menu", "aria-expanded": "false", title: T("Switch item") }, [h("span", { className: "tk-to-dot", style: "background:" + cur.color }), h("span", { className: "tk-to-itemsel-name", user: true, text: cur.name }), h("span", { className: "tk-to-itemsel-q", text: itemQtyText(cur) + " · " + n + " " + T(n === 1 ? "mark" : "marks") }), h("span", { className: "tk-to-itemsel-n", text: t.items.length + " " + T("items") }), h("span", { className: "tk-to-itemsel-c", "aria-hidden": "true", text: "⌄" })]);
      btn.addEventListener("click", function() {
        if (itemMenu) {
          closeItemMenu();
          return;
        }
        itemMenu = h("div", { className: "tk-to-imenu", role: "menu" });
        t.items.forEach(function(it) {
          var on_ = it.id === t.active;
          itemMenu.appendChild(h("button", { type: "button", className: "tk-to-irow" + (on_ ? " is-on" : ""), role: "menuitemradio", "aria-checked": on_ ? "true" : "false", onclick: function() {
            pickItem(it);
          } }, [h("span", { className: "tk-to-irow-ck", "aria-hidden": "true", text: on_ ? "✓" : "" }), h("span", { className: "tk-to-dot", style: "background:" + it.color }), h("span", { className: "tk-to-irow-t" }, [h("b", { user: true, text: it.name }), it.ai ? h("small", { className: "tk-to-irow-ai", text: "✦ " + T("AI suggested · check on the plan") }) : null]), h("span", { className: "tk-to-irow-q", text: itemQtyText(it) })]));
        });
        document.body.appendChild(itemMenu);
        var r = btn.getBoundingClientRect(), mw = itemMenu.offsetWidth, left2 = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - mw - 8));
        itemMenu.style.left = left2 + "px";
        itemMenu.style.top = r.bottom + 6 + "px";
        itemMenu.style.maxHeight = Math.max(160, window.innerHeight - r.bottom - 24) + "px";
        btn.setAttribute("aria-expanded", "true");
        document.addEventListener("mousedown", outsideItemMenu, true);
        document.addEventListener("keydown", escItemMenu, true);
      });
      return btn;
    }
    function drawSide() {
      closeItemMenu();
      TK.clear(side);
      var tabsR = h("div", { className: "tk-to-ltabs", role: "tablist" });
      [["items", "Items"], ["templates", "Templates"]].forEach(function(x) {
        tabsR.appendChild(h("button", { type: "button", role: "tab", className: "tk-to-ltab" + (state.rightTab === x[0] ? " is-on" : ""), "aria-selected": String(state.rightTab === x[0]), text: T(x[1]) + (x[0] === "items" && t.items.length ? " (" + t.items.length + ")" : ""), onclick: function() {
          state.rightTab = x[0];
          drawSide();
        } }));
      });
      side.appendChild(tabsR);
      if (state.rightTab === "templates") {
        drawTemplates();
        return;
      }
      side.appendChild(h("p", { className: "tk-label", style: "margin:0 0 6px", text: "Takeoff items" }));
      var TYPES = [["▱", "Area", "SF", "area", "New area", null], ["╱", "Length", "LF", "linear", "New length", null], ["┆", "Segments", "LF", "linear", "New segments", { segments: true }], ["▥", "Wall area", "SF", "linear", "Wall area", { height: 8, use: "SF" }], ["⊓", "Footing / trench", "CY", "linear", "Footing", { dims: { width: 20, depth: 10 }, use: "CY" }], ["┼", "Pieces along a run", "EA", "linear", "Posts / studs", { dims: { spacing: 1.333 }, use: "EA" }], ["▦", "Slab volume", "CY", "area", "Slab", { dims: { depth: 4 }, use: "CY" }], ["⌂", "Roof (sloped)", "SQ", "area", "Roof", { dims: { pitch: 6 }, use: "SQ" }], ["◻", "Perimeter", "LF", "area", "Perimeter", { use: "PLF" }], ["●", "Count", "EA", "count", "New count", null], ["▯", "Count × size", "SF", "count", "Doors / openings", { dims: { w: 3, h: 7 }, use: "SF" }]];
      var typeRow = h("div", { className: "tk-to-types" }, TYPES.map(function(x) {
        return h("button", { type: "button", className: "tk-to-type", title: T(x[1]) + " (" + x[2] + ")", onclick: function() {
          addItem(x[3], x[4], x[5] ? JSON.parse(JSON.stringify(x[5])) : null);
        } }, [h("span", { className: "tk-to-type-ic", "aria-hidden": "true", text: x[0] }), h("span", { text: T(x[1]) }), h("small", { text: x[2] })]);
      }));
      var typeWrap = h("div", { className: "tk-to-typewrap" }, [typeRow]);
      side.appendChild(typeWrap);
      setTimeout(function() {
        if (typeWrap.isConnected) scrollHints(typeRow, typeWrap);
      }, 0);
      var aiBox = h("div", { className: "tk-ai" });
      aiCard(aiBox);
      side.appendChild(aiBox);
      side.appendChild(h("button", { type: "button", className: "btn-link tk-to-more", text: T("More: 259 ready items by trade in Templates →"), onclick: function() {
        state.rightTab = "templates";
        drawSide();
      } }));
      if (!t.items.length) side.appendChild(h("p", { className: "small muted", text: 'Add an item for each thing you measure, e.g. "Interior walls" (length), "Slab" (area), "Outlets" (count).' }));
      var asmOpts = [["", T("Custom line (price it in the BOQ)")]].concat(d.assemblies.map(function(a) {
        return [a.id, a.name + " (" + T("per") + " " + a.unit + ")"];
      }));
      if (t.items.length && !activeItem()) t.active = t.items[0].id;
      if (t.items.length > 1) side.appendChild(itemSelector());
      t.items.forEach(function(item, idx) {
        var q = totals(t, item), mq = mainQty(t, item);
        var nMarks = item.marks.length;
        var box = h("div", { className: "tk-to-item" + (item.id === t.active ? " is-active" : "") });
        box.addEventListener("click", function(e) {
          if (e.target.closest("input,select,button,a")) return;
          if (t.active !== item.id) {
            t.active = item.id;
            state.deduct = false;
            on();
          }
          if (state.tool === "opening") setTool("measure");
          else {
            drawSide();
            drawMarks();
            drawTools();
          }
        });
        box.appendChild(h("div", { className: "tk-to-item-top" }, [h("input", { type: "color", value: item.color, "aria-label": "Color", className: "tk-to-color", oninput: function(e) {
          item.color = e.target.value;
          on();
          drawMarks();
        } }), (function() {
          var n = h("input", { type: "text", "aria-label": "Item name", className: "tk-to-name" });
          n.value = item.name;
          n.addEventListener("input", function() {
            item.name = n.value;
            changed();
          });
          return n;
        })(), h("button", { type: "button", className: "tk-x", "aria-label": "Delete item", text: "×", onclick: function() {
          if (!TK.confirmDelete(item.name)) return;
          t.items.splice(idx, 1);
          if (t.active === item.id) t.active = t.items[0] ? t.items[0].id : null;
          state.opening = null;
          if (state.tool === "opening") state.tool = "pan";
          changed();
          drawSide();
          drawMarks();
          drawTools();
        } })]));
        if (item.ai) box.appendChild(h("p", { className: "tk-ai-tag", title: T("Suggested by the AI. Approximate: check it on the plan."), text: "✦ " + T("AI suggested · check on the plan") }));
        box.appendChild(h("div", { className: "tk-to-total" }, [h("strong", { text: TK.fixed(mq[0], mq[1] === "EA" ? 0 : 1) + " " + mq[1] }), h("span", { className: "small muted", text: " · " + nMarks + " " + T(nMarks === 1 ? "mark" : "marks") })]));
        if (item.kind === "area" && q.deducted > 0) {
          box.appendChild(h("p", { className: "small muted", style: "margin:0", text: TK.fixed(q.gross, 0) + " SF " + T("measured") + " − " + TK.fixed(q.deducted, 0) + " SF " + T("deducted") + " = " + TK.fixed(q.SF, 0) + " SF" }));
        }
        if (q.unscaled) box.appendChild(h("p", { className: "tk-late-text", style: "margin:2px 0", text: T("Some marks are on a page with no scale. Set that page's scale and they will count.") }));
        if (!nMarks) box.appendChild(h("p", { className: "small muted", style: "margin:2px 0", text: T(item.kind === "count" ? "Not counted yet: with this item selected, click ✎ Measure, then click each one on the plan." : "Not measured yet: with this item selected, click ✎ Measure, then click on the plan.") }));
        var dm = dimsOf(item);
        var dimField = function(label2, val, set, hint, w) {
          var i = numInput(val, function(v) {
            set(v);
            changed();
            refreshQty();
          }, w || 64, label2);
          i.addEventListener("change", function() {
            drawSide();
          });
          return h("label", { className: "tk-to-dim", title: hint ? T(hint) : null }, [h("span", { text: T(label2) }), i]);
        };
        var dims = [];
        if (item.kind === "linear") {
          dims.push(dimField("Wall height (ft)", item.height, function(v) {
            item.height = v;
          }, "Gives wall area (SF). Openings are subtracted."));
          dims.push(dimField("Width (in)", dm.width, function(v) {
            dm.width = v;
          }, "With depth, gives volume (CY): footings, beams, curbs."));
          dims.push(dimField("Depth (in)", dm.depth, function(v) {
            dm.depth = v;
          }, "With width, gives volume (CY)."));
          dims.push(dimField("Spacing (ft)", dm.spacing, function(v) {
            dm.spacing = v;
          }, "Gives pieces (EA): posts, studs, anchors along the run."));
        } else if (item.kind === "area") {
          dims.push(dimField("Depth / thickness (in)", dm.depth, function(v) {
            dm.depth = v;
          }, "Gives volume (CY): slabs, gravel, fill."));
          dims.push(dimField("Roof pitch (rise per 12)", dm.pitch, function(v) {
            dm.pitch = v;
          }, "Measured from above? A pitch gives the real sloped roof area and squares."));
        } else {
          dims.push(dimField("Width each (ft)", dm.w, function(v) {
            dm.w = v;
          }, "With height, gives area (SF): windows, panels, tiles."));
          dims.push(dimField("Height each (ft)", dm.h, function(v) {
            dm.h = v;
          }, "With width, gives area (SF)."));
          dims.push(dimField("Length each (ft)", dm.lf, function(v) {
            dm.lf = v;
          }, "Gives length (LF): trim per door, pipe per fixture."));
        }
        box.appendChild(h("details", { className: "tk-to-dims", open: dims.length && (TK.num(item.height) || TK.num(dm.width) || TK.num(dm.depth) || TK.num(dm.spacing) || TK.num(dm.pitch) || TK.num(dm.w) || TK.num(dm.lf)) ? true : null }, [h("summary", { text: T("Dimensions (more quantities)") }), h("div", { className: "tk-to-dims-grid" }, dims)]));
        if (item.kind === "linear") {
          var segCb = h("input", { type: "checkbox", checked: item.segments ? "checked" : null });
          segCb.addEventListener("change", function() {
            item.segments = segCb.checked;
            state.drawing = null;
            changed();
            drawTools();
          });
          box.appendChild(h("label", { className: "tk-check small", style: "border:0;padding:4px 0 0" }, [segCb, h("span", { title: T("Separate pieces (every two clicks is one piece)"), text: T("Separate pieces (2 clicks each)") })]));
        }
        if (item.kind === "linear" && TK.num(item.height) > 0) box.appendChild(openingsBox(item, q));
        var asm = item.asm ? d.assemblies.filter(function(x) {
          return x.id === item.asm;
        })[0] : null;
        var line = d.boq.filter(function(l) {
          return l.takeoff && l.takeoff.item === item.id;
        })[0];
        var used = pickOutput(item, asm);
        var qtyList = h("div", { className: "tk-to-qty" });
        function refreshQty() {
          TK.clear(qtyList);
          var u2 = pickOutput(item, asm);
          outputs(t, item).forEach(function(o) {
            var isUsed = u2 && u2.key === o.key;
            qtyList.appendChild(h("div", { className: "tk-to-qty-row" + (isUsed ? " is-used" : "") }, [h("span", { text: T(o.label) }), h("strong", { text: TK.fixed(o.value, o.unit === "EA" ? 0 : 2) + " " + o.unit })]));
          });
        }
        refreshQty();
        box.appendChild(qtyList);
        var pick = TK.cell(item.asm || "", function(v) {
          var wasDefault = DEFAULT_NAMES.indexOf(item.name) !== -1 || !item.name;
          item.asm = v;
          var na = d.assemblies.filter(function(x) {
            return x.id === v;
          })[0];
          if (na && wasDefault && !unitProblem(item, na)) item.name = na.name;
          changed();
          drawSide();
        }, { options: asmOpts, label: "In the BOQ as" });
        box.appendChild(h("label", { className: "tk-to-send" }, [h("span", { className: "tk-label tk-label-plain", style: "flex-basis:100%", text: T("Priced in the BOQ as") }), pick]));
        var choices = available(item).filter(function(o) {
          return !asm || o.unit === asm.unit;
        });
        if (choices.length > 1) {
          box.appendChild(h("label", { className: "tk-to-send" }, [h("span", { className: "tk-label", style: "flex-basis:100%", text: "Quantity to use" }), TK.cell(used ? used.key : "", function(v) {
            item.use = v;
            changed();
            drawSide();
          }, { options: choices.map(function(o) {
            return [o.key, T(o.label) + " (" + o.unit + ")"];
          }), label: "Quantity to use" })]));
        }
        var prob = unitProblem(item, asm);
        if (prob) {
          box.appendChild(h("p", { className: "tk-late-text", style: "margin:4px 0 0", text: T("This assembly is priced per") + " " + asm.unit + ". " + T(prob) }));
        } else if (line) {
          box.appendChild(h("p", { className: "small", style: "margin:4px 0 0;color:var(--teal);font-weight:700", title: asm ? asm.name : "", text: "↔ " + T("In the BOQ:") + " " + TK.fixed(line.qty, 2) + " " + (asm ? asm.unit : line.unit + " · " + T("custom line")) }));
          if (!asm) {
            var costIn = numInput(line.cost, function(v) {
              line.cost = v;
              on();
              costNote.textContent = v > 0 ? "= " + TK.money(v * TK.num(line.qty)) : T("Add a price or pick an assembly, otherwise this line adds $0.");
            }, 80, "Unit price");
            var costNote = h("span", { className: TK.num(line.cost) > 0 ? "small" : "small tk-late-text" });
            costNote.textContent = TK.num(line.cost) > 0 ? "= " + TK.money(TK.num(line.cost) * TK.num(line.qty)) : T("Add a price or pick an assembly, otherwise this line adds $0.");
            costIn.addEventListener("change", function() {
              drawSide();
            });
            box.appendChild(h("label", { className: "small tk-to-inl", style: "margin-top:4px;flex-wrap:wrap" }, [T("Unit price ($ per") + " " + line.unit + ")", costIn, costNote]));
          }
        }
        box.appendChild(h("div", { className: "tk-actions", style: "margin-top:6px" }, [h("button", { type: "button", className: "btn-link", text: T("Undo last mark"), onclick: function() {
          for (var i = item.marks.length - 1; i >= 0; i--) {
            var m = item.marks[i];
            if (!here(m)) continue;
            if (item.kind === "count" && m.pts.length > 1) m.pts.pop();
            else item.marks.splice(i, 1);
            break;
          }
          changed();
          drawSide();
          drawMarks();
        } }), h("button", { type: "button", className: "btn-link", text: T("Clear this page"), onclick: function() {
          if (!window.confirm(T("Remove this item's marks on this page?"))) return;
          item.marks = item.marks.filter(function(m) {
            return !here(m);
          });
          changed();
          drawSide();
          drawMarks();
        } })]));
        side.appendChild(box);
      });
    }
    function loadDoc(id) {
      if (state.docs[id]) return Promise.resolve(state.docs[id]);
      return getPlanOrSample(estId + "/" + id, file(id)).then(function(rec) {
        if (!rec || !rec.blob) return null;
        return openFile(rec.blob, rec.type).then(function(doc) {
          state.docs[id] = doc;
          return doc;
        });
      }).catch(function() {
        return null;
      });
    }
    function sheetsOf(item) {
      var seen = {}, out = [];
      var addM = function(m) {
        var k = m.file + "/" + m.page;
        if (!seen[k]) {
          seen[k] = 1;
          var f = file(m.file);
          out.push((f ? f.name : "?") + " p." + m.page);
        }
      };
      item.marks.forEach(addM);
      (item.openings || []).forEach(function(op) {
        op.marks.forEach(addM);
      });
      return out;
    }
    function paint(ctx, fid, page, k, scale) {
      var on2 = function(m) {
        return m.file === fid && m.page === page;
      };
      var P = function(q) {
        return [q[0] * k, q[1] * k];
      };
      function path(pts, close) {
        ctx.beginPath();
        pts.forEach(function(q, i) {
          var a = P(q);
          if (i) ctx.lineTo(a[0], a[1]);
          else ctx.moveTo(a[0], a[1]);
        });
        if (close) ctx.closePath();
      }
      function rgba(hex, al) {
        var m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex) || [0, "e4", "57", "2e"];
        return "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + al + ")";
      }
      function text(x, y, str) {
        ctx.font = "bold 14px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fff";
        ctx.strokeText(str, x, y);
        ctx.fillStyle = "#111";
        ctx.fillText(str, x, y);
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      t.items.forEach(function(it) {
        it.marks.filter(on2).forEach(function(m) {
          if (it.kind === "linear") {
            path(m.pts);
            ctx.strokeStyle = it.color;
            ctx.lineWidth = 3;
            ctx.setLineDash([]);
            ctx.stroke();
          } else if (it.kind === "area") {
            path(m.pts, true);
            if (m.deduct) {
              ctx.fillStyle = "rgba(255,255,255,0.75)";
              ctx.fill();
              ctx.setLineDash([6, 4]);
            } else {
              ctx.fillStyle = rgba(it.color, 0.25);
              ctx.fill();
              ctx.setLineDash([]);
            }
            ctx.strokeStyle = it.color;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.setLineDash([]);
          } else m.pts.forEach(function(q) {
            var a = P(q);
            ctx.beginPath();
            ctx.arc(a[0], a[1], 7, 0, Math.PI * 2);
            ctx.fillStyle = it.color;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = "#fff";
            ctx.stroke();
          });
        });
        (it.openings || []).forEach(function(op) {
          op.marks.filter(on2).forEach(function(m) {
            m.pts.forEach(function(q) {
              var a = P(q);
              ctx.fillStyle = "#fff";
              ctx.fillRect(a[0] - 6, a[1] - 6, 12, 12);
              ctx.strokeStyle = it.color;
              ctx.lineWidth = 2;
              ctx.strokeRect(a[0] - 6, a[1] - 6, 12, 12);
            });
          });
        });
      });
      if (t.showMarkups !== false) (t.markups || []).filter(on2).forEach(function(mk) {
        var a = P(mk.pts[0]), b = P(mk.pts[1] || mk.pts[0]), c = mk.color || "#e53935";
        ctx.setLineDash([]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = c;
        if (mk.type === "highlight") {
          ctx.fillStyle = rgba(c, 0.28);
          ctx.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
        } else if (mk.type === "cloud") {
          ctx.setLineDash([10, 4]);
          ctx.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
          ctx.setLineDash([]);
        } else if (mk.type === "arrow" || mk.type === "dim") {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
          var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          [[b, 1]].concat(mk.type === "dim" ? [[a, -1]] : []).forEach(function(e) {
            var q = e[0], dr = e[1];
            ctx.beginPath();
            ctx.moveTo(q[0] - dr * 14 * Math.cos(ang - 0.4), q[1] - dr * 14 * Math.sin(ang - 0.4));
            ctx.lineTo(q[0], q[1]);
            ctx.lineTo(q[0] - dr * 14 * Math.cos(ang + 0.4), q[1] - dr * 14 * Math.sin(ang + 0.4));
            ctx.stroke();
          });
          if (mk.type === "dim" && scale) text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 12, ftIn(dist(mk.pts[0], mk.pts[1]) * scale));
        } else if (mk.type === "text") {
          ctx.font = "bold 16px Arial, sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#fff";
          ctx.strokeText(mk.text || "", a[0], a[1]);
          ctx.fillStyle = c;
          ctx.fillText(mk.text || "", a[0], a[1]);
        } else if (mk.type === "note") {
          ctx.fillStyle = "#ffe680";
          ctx.fillRect(a[0] - 9, a[1] - 9, 18, 18);
          ctx.strokeRect(a[0] - 9, a[1] - 9, 18, 18);
          ctx.font = "13px Arial, sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#111";
          ctx.fillText(String(mk.text || "").slice(0, 90), a[0] + 14, a[1]);
        }
      });
      if (!scale) return;
      t.items.forEach(function(it) {
        it.marks.filter(on2).forEach(function(m) {
          if (it.kind === "linear") {
            var best = 1, bl = -1;
            for (var i = 1; i < m.pts.length; i++) {
              var l = dist(m.pts[i - 1], m.pts[i]);
              if (l > bl) {
                bl = l;
                best = i;
              }
            }
            var a = P(m.pts[best - 1]), b = P(m.pts[best]);
            text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 10, ftIn(polyLen(m.pts) * scale));
          } else if (it.kind === "area") {
            var cx = 0, cy = 0;
            m.pts.forEach(function(q) {
              cx += q[0];
              cy += q[1];
            });
            text(cx / m.pts.length * k, cy / m.pts.length * k, (m.deduct ? "− " : "") + TK.fixed(polyArea(m.pts) * scale * scale, 0) + " SF");
          }
        });
      });
    }
    function buildReport() {
      if (!t.items.length) {
        TK.toast("Add and measure some takeoff items first.", "error");
        return;
      }
      TK.toast("Preparing the report…");
      var p = d.project || {};
      var rep = h("div", { className: "tk-print tk-report", "data-no-translate": "" });
      rep.appendChild(h("div", { style: "display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:2px solid #144443;padding-bottom:8px;margin-bottom:12px" }, [h("div", {}, [h("h2", { style: "margin:0;color:#144443", text: "Takeoff report" }), h("div", { style: "font-weight:700", text: p.name || "" }), h("div", { text: [p.client, p.address].filter(Boolean).join(" · ") })]), h("div", { style: "text-align:right;font-size:0.9em" }, [h("div", { text: "Date: " + TK.today() }), h("div", { text: "Prepared by: " + (p.preparedBy || "") })])]));
      var tb = h("tbody");
      t.items.forEach(function(it) {
        var a = it.asm ? d.assemblies.filter(function(x) {
          return x.id === it.asm;
        })[0] : null;
        var outs = outputs(t, it), used = pickOutput(it, a);
        var q = totals(t, it), notes = [];
        if (it.kind === "area" && q.deducted > 0) notes.push(TK.fixed(q.gross, 0) + " SF measured − " + TK.fixed(q.deducted, 0) + " SF deducted");
        if (it.kind === "linear" && TK.num(it.height) > 0) notes.push("Height " + TK.fixed(it.height) + " ft" + (q.openings > 0 ? " · openings −" + TK.fixed(q.openings, 0) + " SF (" + it.openings.map(function(op) {
          return openingCount(op) + " × " + op.name + " " + TK.fixed(op.w) + "'×" + TK.fixed(op.h) + "'";
        }).join(", ") + ")" : ""));
        var dm = dimsOf(it);
        if (TK.num(dm.depth) > 0) notes.push((it.kind === "linear" ? TK.fixed(dm.width) + '" × ' : "") + TK.fixed(dm.depth) + '" deep');
        if (TK.num(dm.pitch) > 0) notes.push("Pitch " + TK.fixed(dm.pitch) + "/12");
        if (TK.num(dm.spacing) > 0) notes.push("Spacing " + TK.fixed(dm.spacing) + " ft");
        tb.appendChild(h("tr", {}, [h("td", {}, [h("span", { style: "display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;background:" + it.color }), h("strong", { text: it.name })]), h("td", { text: { linear: "Length", area: "Area", count: "Count" }[it.kind] }), h("td", {}, outs.map(function(o) {
          return h("div", { style: used && used.key === o.key ? "font-weight:700" : "", text: TK.fixed(o.value, o.unit === "EA" ? 0 : 2) + " " + o.unit + " — " + o.label });
        })), h("td", { text: a ? a.name : "Custom line" }), h("td", {}, [h("div", { text: sheetsOf(it).join(", ") }), notes.length ? h("div", { style: "color:#555;font-size:0.9em", text: notes.join(" · ") }) : null])]));
      });
      rep.appendChild(h("table", { className: "tk-rep-table" }, [h("thead", {}, [h("tr", {}, ["Item", "Type", "Quantities (bold = in the BOQ)", "In the BOQ as", "Sheets / notes"].map(function(x) {
        return h("th", { text: x });
      }))]), tb]));
      var pages = [];
      t.files.forEach(function(f) {
        var set = {};
        t.items.forEach(function(it) {
          it.marks.forEach(function(m) {
            if (m.file === f.id) set[m.page] = 1;
          });
          (it.openings || []).forEach(function(op) {
            op.marks.forEach(function(m) {
              if (m.file === f.id) set[m.page] = 1;
            });
          });
        });
        (t.markups || []).forEach(function(m) {
          if (m.file === f.id) set[m.page] = 1;
        });
        Object.keys(set).map(Number).sort(function(a, b) {
          return a - b;
        }).forEach(function(pg) {
          pages.push({ f, page: pg });
        });
      });
      var jobs = pages.map(function(pg) {
        var pdr = pg.f.pageData[pg.page] || {};
        var box = h("section", { className: "tk-rep-sheet" }, [h("h3", { text: pg.f.name + " — Page " + pg.page + (pdr.name ? " (" + pdr.name + ")" : "") + (pdr.scaleLabel ? " · Scale " + pdr.scaleLabel : "") }), pdr.notes ? h("p", { style: "white-space:pre-line;font-size:0.9em;background:#fff8d6;padding:6px 8px;border-radius:4px", text: "Notes: " + pdr.notes }) : null]);
        rep.appendChild(box);
        return loadDoc(pg.f.id).then(function(doc) {
          if (!doc) {
            box.appendChild(h("p", { text: "(This plan file isn't on this device, so the page can't be shown. Quantities above are complete.)" }));
            return;
          }
          return doc.size(pg.page).then(function(sz) {
            var k = Math.min(1700 / sz.w, 3), cv = document.createElement("canvas"), ctx = cv.getContext("2d");
            return doc.render(pg.page, k, cv, ctx).then(function() {
              var sc = pg.f.pageData[pg.page] && pg.f.pageData[pg.page].scale;
              paint(ctx, pg.f.id, pg.page, cv.width / sz.w, sc);
              box.appendChild(h("img", { src: cv.toDataURL("image/jpeg", 0.86), alt: pg.f.name + " page " + pg.page }));
              var legend = t.items.filter(function(it) {
                return it.marks.some(function(m) {
                  return m.file === pg.f.id && m.page === pg.page;
                });
              });
              box.appendChild(h("p", { style: "font-size:0.9em" }, legend.map(function(it) {
                return h("span", { style: "margin-right:14px;white-space:nowrap" }, [h("span", { style: "display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;background:" + it.color }), it.name]);
              })));
            });
          });
        });
      });
      Promise.all(jobs).then(function() {
        document.body.appendChild(rep);
        var done = function() {
          rep.remove();
          window.removeEventListener("afterprint", done);
        };
        window.addEventListener("afterprint", done);
        setTimeout(function() {
          if (rep.isConnected) rep.remove();
        }, 12e4);
        TK.printNow();
      }, function() {
        TK.toast("Couldn't build the report. Try again.", "error");
      });
    }
    function closeCompare() {
      state.cmp = null;
      cmpCanvas.hidden = true;
      cmpBox.hidden = true;
    }
    function openCompare() {
      if (!state.doc) return;
      if (state.cmp) {
        closeCompare();
        drawTools();
        return;
      }
      var opts = [];
      t.files.forEach(function(f) {
        for (var i = 1; i <= (f.pages || 1); i++) if (!(f.id === t.activeFile && i === state.page)) {
          var pd = f.pageData[i] || {};
          opts.push([f.id + "|" + i, (pd.name || T("Page") + " " + i) + (t.files.length > 1 ? " · " + f.name : "")]);
        }
      });
      if (!opts.length) {
        TK.toast(T("Open the other revision first (+ Add files), then compare."), "error");
        return;
      }
      var cur = (pageData().name || "").trim(), pick = opts[0][0];
      if (cur) opts.forEach(function(o) {
        var pp = o[0].split("|"), f = file(pp[0]);
        if (f && f.id !== t.activeFile && ((f.pageData[+pp[1]] || {}).name || "").trim() === cur) pick = o[0];
      });
      state.cmp = { key: pick, mode: "diff", dx: 0, dy: 0 };
      drawCompareBar(opts);
      buildCompare();
      drawTools();
    }
    function drawCompareBar(opts) {
      TK.clear(cmpBox);
      cmpBox.hidden = false;
      var c = state.cmp;
      var sel = TK.cell(c.key, function(v) {
        c.key = v;
        buildCompare();
      }, { label: "Compare with", options: opts });
      var mode = TK.cell(c.mode, function(v) {
        c.mode = v;
        buildCompare();
      }, { label: "Show", options: [["diff", T("Differences")], ["ghost", T("Other sheet see-through")]] });
      var nx = TK.cell(c.dx, function(v) {
        c.dx = TK.num(v);
        buildCompare();
      }, { type: "number", label: "Nudge X" }), ny = TK.cell(c.dy, function(v) {
        c.dy = TK.num(v);
        buildCompare();
      }, { type: "number", label: "Nudge Y" });
      [nx, ny].forEach(function(x) {
        x.style.width = "64px";
      });
      cmpBox.appendChild(h("strong", { text: "⧉ " + T("Compare with") }));
      cmpBox.appendChild(sel);
      cmpBox.appendChild(mode);
      cmpBox.appendChild(h("label", { className: "tk-to-inl" }, ["↔ ", nx]));
      cmpBox.appendChild(h("label", { className: "tk-to-inl" }, ["↕ ", ny]));
      cmpBox.appendChild(h("span", { className: "small" }, [h("b", { style: "color:#1e5bff", text: "■" }), " " + T("only on this sheet") + "  ", h("b", { style: "color:#e53935", text: "■" }), " " + T("only on the other")]));
      cmpBox.appendChild(TK.btn(T("Close"), function() {
        closeCompare();
        drawTools();
      }));
    }
    var cmpSeq = 0;
    function buildCompare() {
      var c = state.cmp;
      if (!c) return;
      var seq = ++cmpSeq, pp = c.key.split("|"), W = 1600;
      var sz = state.size, k1 = W / sz.w, H = Math.round(sz.h * k1);
      var cur = document.createElement("canvas"), c1 = cur.getContext("2d");
      TK.toast(T("Comparing the sheets…"));
      Promise.all([state.doc.render(state.page, k1, cur, c1).then(function() {
        return cur;
      }), loadDoc(pp[0]).then(function(doc) {
        if (!doc) throw new Error(T("That plan file isn't open on this device."));
        return doc.size(+pp[1]).then(function(sz2) {
          var o = document.createElement("canvas");
          return doc.render(+pp[1], W / sz2.w, o, o.getContext("2d")).then(function() {
            return o;
          });
        });
      })]).then(function(cv) {
        if (seq !== cmpSeq || !state.cmp) return;
        cmpCanvas.width = W;
        cmpCanvas.height = H;
        var ctx = cmpCanvas.getContext("2d");
        ctx.clearRect(0, 0, W, H);
        var ox = Math.round(TK.num(c.dx) * k1), oy = Math.round(TK.num(c.dy) * k1);
        if (c.mode === "ghost") {
          ctx.globalAlpha = 0.45;
          ctx.drawImage(cv[1], ox, oy);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-atop";
          ctx.fillStyle = "rgba(229,57,53,0.55)";
          ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = "source-over";
        } else {
          var a = cur.getContext("2d").getImageData(0, 0, W, Math.min(H, cur.height)).data;
          var tmp = document.createElement("canvas");
          tmp.width = W;
          tmp.height = H;
          var tc = tmp.getContext("2d");
          tc.fillStyle = "#fff";
          tc.fillRect(0, 0, W, H);
          tc.drawImage(cv[1], ox, oy);
          var b = tc.getImageData(0, 0, W, H).data, out = ctx.createImageData(W, H), o = out.data, n = Math.min(a.length, b.length);
          for (var i = 0; i < n; i += 4) {
            var da = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11 < 150 && a[i + 3] > 40, db = b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11 < 150;
            if (da && !db) {
              o[i] = 30;
              o[i + 1] = 91;
              o[i + 2] = 255;
              o[i + 3] = 235;
            } else if (db && !da) {
              o[i] = 229;
              o[i + 1] = 57;
              o[i + 2] = 53;
              o[i + 3] = 235;
            }
          }
          ctx.putImageData(out, 0, 0);
        }
        cmpCanvas.hidden = false;
      }).catch(function(e) {
        TK.toast(e.message || T("Couldn't compare the sheets."), "error");
      });
    }
    function emailJob() {
      if (!TK.mailDraft) {
        TK.toast(T("Puente Mail isn't available here."), "error");
        return;
      }
      if (!t.items.length) {
        TK.toast(T("Add and measure some takeoff items first."), "error");
        return;
      }
      TK.toast(T("Preparing the email…"));
      var p = d.project || {}, rows = [["Item", "Type", "Quantity", "Unit", "In the BOQ as", "Sheets"]];
      t.items.forEach(function(it) {
        var a = it.asm ? d.assemblies.filter(function(x) {
          return x.id === it.asm;
        })[0] : null, q = mainQty(t, it);
        rows.push([it.name, it.kind, TK.fixed(q[0], q[1] === "EA" ? 0 : 2), q[1], a ? a.name : "Custom line", sheetsOf(it).join(" / ")]);
      });
      var b64 = function(str) {
        return btoa(unescape(encodeURIComponent(str)));
      };
      var files = [{ name: (p.name || "takeoff").replace(/[^\w\- ]+/g, "").trim() + " - takeoff.csv", type: "text/csv", size: 0, data: b64(TK.csv(rows)) }];
      files[0].size = Math.round(files[0].data.length * 0.75);
      var pages = [];
      t.files.forEach(function(f) {
        var set = {};
        t.items.forEach(function(it) {
          it.marks.forEach(function(m) {
            if (m.file === f.id) set[m.page] = 1;
          });
        });
        (t.markups || []).forEach(function(m) {
          if (m.file === f.id) set[m.page] = 1;
        });
        Object.keys(set).map(Number).sort(function(x, y) {
          return x - y;
        }).forEach(function(pg) {
          pages.push({ f, page: pg });
        });
      });
      pages = pages.slice(0, 8);
      Promise.all(pages.map(function(pg) {
        return loadDoc(pg.f.id).then(function(doc) {
          if (!doc) return null;
          return doc.size(pg.page).then(function(sz) {
            var k = Math.min(1600 / sz.w, 3), cv = document.createElement("canvas"), ctx = cv.getContext("2d");
            return doc.render(pg.page, k, cv, ctx).then(function() {
              paint(ctx, pg.f.id, pg.page, cv.width / sz.w, pg.f.pageData[pg.page] && pg.f.pageData[pg.page].scale);
              var data = cv.toDataURL("image/jpeg", 0.8).split(",")[1], pd = pg.f.pageData[pg.page] || {};
              return { name: (pd.name || pg.f.name.replace(/\.[^.]+$/, "") + " p" + pg.page).replace(/[^\w\- ]+/g, "") + ".jpg", type: "image/jpeg", size: Math.round(data.length * 0.75), data };
            });
          });
        }).catch(function() {
          return null;
        });
      })).then(function(imgs) {
        imgs.filter(Boolean).forEach(function(x) {
          files.push(x);
        });
        var lines = t.items.map(function(it) {
          var q = mainQty(t, it);
          return "- " + it.name + ": " + TK.fixed(q[0], q[1] === "EA" ? 0 : 2) + " " + q[1];
        });
        TK.mailDraft({ to: "", subject: T("Takeoff") + ": " + (p.name || ""), files, text: T("Hello,") + "\n\n" + T("Attached is the takeoff for") + " " + (p.name || "") + (p.address ? " (" + p.address + ")" : "") + ": " + T("the quantities (CSV) and the marked-up sheets.") + "\n\n" + lines.join("\n") + "\n\n" + T("Thank you,") + "\n" + (TK.me() && TK.me().user.full_name || "") });
      });
    }
    function openingsBox(item, q) {
      var wrap = h("div", { className: "tk-to-open" });
      wrap.appendChild(h("p", { className: "tk-label", style: "margin:8px 0 4px", text: "Openings (deducted from the wall)" }));
      item.openings.forEach(function(op, i) {
        var marked = op.marks.reduce(function(n, m) {
          return n + m.pts.length;
        }, 0);
        var placing = state.tool === "opening" && state.opening === op.id;
        wrap.appendChild(h("div", { className: "tk-to-op" + (placing ? " is-on" : "") }, [(function() {
          var n = h("input", { type: "text", "aria-label": "Opening name", className: "tk-to-op-name" });
          n.value = op.name;
          n.addEventListener("input", function() {
            op.name = n.value;
            on();
          });
          return n;
        })(), h("span", { className: "tk-to-inl small" }, [numInput(op.w, function(v) {
          op.w = v;
          changed();
          refreshTotals();
        }, 52, "Width (ft)"), "×", numInput(op.h, function(v) {
          op.h = v;
          changed();
          refreshTotals();
        }, 52, "Height (ft)"), " ft"]), h("span", { className: "tk-to-inl small" }, [h("button", { type: "button", className: "tk-to-btn" + (placing ? " is-on" : ""), title: T("Click each opening on the plan"), text: "📍 " + marked, onclick: function() {
          if (placing) {
            setTool("pan");
            return;
          }
          if (!state.doc) {
            TK.toast("Open the plan file first.", "error");
            return;
          }
          t.active = item.id;
          state.opening = op.id;
          setTool("opening");
        } }), " + ", numInput(op.extra, function(v) {
          op.extra = v;
          changed();
          refreshTotals();
        }, 44, "More not on the plan")]), h("button", { type: "button", className: "tk-x", "aria-label": "Remove opening", text: "×", onclick: function() {
          item.openings.splice(i, 1);
          if (state.opening === op.id) {
            state.opening = null;
            state.tool = "pan";
          }
          changed();
          drawSide();
          drawMarks();
          drawTools();
        } })]));
      });
      var addOp = function(name, w, hgt) {
        item.openings.push({ id: TK.uid().slice(0, 8), name: T(name), w, h: hgt, extra: 0, marks: [] });
        changed();
        drawSide();
      };
      wrap.appendChild(h("div", { className: "tk-to-add", style: "margin:6px 0 0" }, [TK.btn("+ Door 3'×7'", function() {
        addOp("Door", 3, 7);
      }), TK.btn("+ Window 4'×4'", function() {
        addOp("Window", 4, 4);
      }), TK.btn("+ Other", function() {
        addOp("Opening", 0, 0);
      })]));
      var sum = h("p", { className: "small", style: "margin:6px 0 0" });
      function refreshTotals() {
        var qq = totals(t, item);
        sum.textContent = T("Wall:") + " " + TK.fixed(qq.gross, 0) + " SF − " + T("openings") + " " + TK.fixed(qq.openings, 0) + " SF = " + TK.fixed(qq.SF, 0) + " SF";
      }
      refreshTotals();
      wrap.appendChild(sum);
      if (item.openings.length) wrap.appendChild(h("p", { className: "small muted", style: "margin:2px 0 0", text: "📍 = counted on the plan (click it, then click each opening). The box after + is for openings not drawn on these sheets." }));
      return wrap;
    }
  }
})();
