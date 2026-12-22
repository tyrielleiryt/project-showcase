(function() {
  var $ = function(id) {
    return document.getElementById(id);
  };
  var num = function(id) {
    var v = parseFloat($(id).value);
    return isFinite(v) && v > 0 ? v : 0;
  };
  var f1 = function(n) {
    return (Math.round(n * 10) / 10).toLocaleString("en-US");
  };
  var f2 = function(n) {
    return (Math.round(n * 100) / 100).toLocaleString("en-US");
  };
  var show = function(id, rows) {
    var el = $(id);
    if (!rows) {
      el.innerHTML = '<p class="calc-empty">Enter the sizes above. / Escriba las medidas arriba.</p>';
      return;
    }
    el.innerHTML = rows.map(function(r) {
      return '<div class="calc-row"><span>' + r[0] + '<small lang="es">' + r[1] + "</small></span><strong>" + r[2] + "</strong></div>";
    }).join("");
  };
  function concrete() {
    var L = num("c-len"), W = num("c-wid"), D = num("c-dep"), waste = parseFloat($("c-waste").value) || 0;
    if (!L || !W || !D) return show("c-out", null);
    var cf = L * W * (D / 12) * (1 + waste / 100), cy = cf / 27;
    show("c-out", [["Volume", "Volumen", f2(cf) + " cu ft"], ["Cubic yards to order", "Yardas cúbicas a pedir", f2(cy) + " cu yd (" + f2(cy * 0.7646) + " m³)"], ["80 lb bags (0.60 cu ft each)", "Sacos de 80 lb", Math.ceil(cf / 0.6).toLocaleString("en-US")], ["60 lb bags (0.45 cu ft each)", "Sacos de 60 lb", Math.ceil(cf / 0.45).toLocaleString("en-US")], ["40 lb bags (0.30 cu ft each)", "Sacos de 40 lb", Math.ceil(cf / 0.3).toLocaleString("en-US")]]);
  }
  function block() {
    var L = num("b-len"), H = num("b-hei"), open = parseFloat($("b-open").value) || 0;
    if (!L || !H) return show("b-out", null);
    var area = L * H, net = Math.max(0, area - open), blocks = Math.ceil(net * 1.125 * 1.05);
    show("b-out", [["Wall area", "Área del muro", f1(area) + " sq ft"], ["Net area (minus openings)", "Área neta (sin aberturas)", f1(net) + " sq ft"], ["Blocks, 8x16 face, +5% waste", "Bloques, cara 8x16, +5% de desperdicio", blocks.toLocaleString("en-US")], ["Mortar bags (about 3 per 100 blocks)", "Sacos de mortero (aprox. 3 por 100 bloques)", Math.ceil(blocks / 100 * 3).toLocaleString("en-US")]]);
  }
  function brick() {
    var L = num("k-len"), H = num("k-hei"), open = parseFloat($("k-open").value) || 0, waste = parseFloat($("k-waste").value) || 0;
    if (!L || !H) return show("k-out", null);
    var area = L * H, net = Math.max(0, area - open), exact = net * 6.86, bricks = Math.ceil(exact * (1 + waste / 100));
    show("k-out", [["Wall area", "Área del muro", f1(area) + " sq ft"], ["Net area (minus openings)", "Área neta (sin aberturas)", f1(net) + " sq ft"], ["Bricks with no waste", "Ladrillos sin desperdicio", Math.ceil(exact).toLocaleString("en-US")], ["Bricks to order (with waste)", "Ladrillos a pedir (con desperdicio)", bricks.toLocaleString("en-US")]]);
  }
  function machine() {
    var h = parseFloat($("m-hrs").value) || 0, r = parseFloat($("m-rate").value) || 0, mn = parseFloat($("m-min").value) || 0, mob = parseFloat($("m-mob").value) || 0;
    if (!h || !r) return show("m-out", null);
    var billed = Math.max(h, mn), work = billed * r, money = function(n) {
      return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    show("m-out", [["Hours charged", "Horas cobradas", f1(billed)], ["Machine + operator (hours x rate)", "Máquina + operador (horas x tarifa)", money(work)], ["Delivery / mobilization", "Transporte / movilización", money(mob)], ["Total", "Total", money(work + mob)]]);
  }
  function drywall() {
    var L = num("d-len"), W = num("d-wid"), H = num("d-hei"), open = parseFloat($("d-open").value) || 0;
    if (!L || !W || !H) return show("d-out", null);
    var walls = 2 * (L + W) * H, ceil = $("d-ceil").checked ? L * W : 0, net = Math.max(0, walls + ceil - open);
    var withWaste = Math.ceil(net * 1.1), cov = parseFloat($("d-sheet").value);
    show("d-out", [["Wall area", "Área de muros", f1(walls) + " sq ft"], ["Ceiling area", "Área del techo", f1(ceil) + " sq ft"], ["Net area, +10% waste", "Área neta, +10% de desperdicio", withWaste.toLocaleString("en-US") + " sq ft"], ["Sheets needed", "Hojas necesarias", Math.ceil(withWaste / cov).toLocaleString("en-US")]]);
  }
  var groups = { c: concrete, b: block, k: brick, m: machine, d: drywall };
  Object.keys(groups).forEach(function(k) {
    document.querySelectorAll("[data-calc='" + k + "'] input, [data-calc='" + k + "'] select").forEach(function(el) {
      el.addEventListener("input", groups[k]);
      el.addEventListener("change", groups[k]);
    });
    groups[k]();
  });
})();
