(function() {
  var KEY = "puenteva.planner.v1";
  function sample() {
    var d = /* @__PURE__ */ new Date();
    d.setHours(0, 0, 0, 0);
    var s = function(n) {
      var x = new Date(d);
      x.setDate(x.getDate() + n);
      return x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2) + "-" + ("0" + x.getDate()).slice(-2) + " 00:00";
    };
    return { data: [{ id: 1, text: "Permits / Permisos", start_date: s(0), duration: 5, progress: 1 }, { id: 2, text: "Excavation / Excavación", start_date: s(5), duration: 4, progress: 0.5 }, { id: 3, text: "Footings / Zapatas", start_date: s(9), duration: 3, progress: 0 }, { id: 4, text: "Slab pour / Colado de losa", start_date: s(12), duration: 2, progress: 0 }, { id: 5, text: "Framing / Estructura", start_date: s(16), duration: 10, progress: 0 }, { id: 6, text: "Rough-in / Instalaciones", start_date: s(26), duration: 7, progress: 0 }, { id: 7, text: "Punch list / Lista de pendientes", start_date: s(40), duration: 3, progress: 0 }], links: [{ id: 1, source: 1, target: 2, type: "0" }, { id: 2, source: 2, target: 3, type: "0" }, { id: 3, source: 3, target: 4, type: "0" }, { id: 4, source: 4, target: 5, type: "0" }, { id: 5, source: 5, target: 6, type: "0" }] };
  }
  gantt.config.date_format = "%Y-%m-%d %H:%i";
  gantt.config.columns = [{ name: "text", label: "Task / Tarea", tree: true, width: 220 }, { name: "start_date", label: "Start", align: "center", width: 90 }, { name: "duration", label: "Days", align: "center", width: 50 }, { name: "add", width: 44 }];
  gantt.init("gantt-here");
  var saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {
  }
  gantt.parse(saved && saved.data ? saved : sample());
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(gantt.serialize()));
    } catch (e) {
    }
  }
  ["onAfterTaskAdd", "onAfterTaskUpdate", "onAfterTaskDelete", "onAfterLinkAdd", "onAfterLinkDelete", "onAfterTaskDrag"].forEach(function(ev) {
    gantt.attachEvent(ev, save);
  });
  document.getElementById("pl-reset").addEventListener("click", function() {
    if (!confirm("Reset to the sample schedule? / ¿Restablecer al ejemplo?")) return;
    gantt.clearAll();
    gantt.parse(sample());
    save();
  });
  document.getElementById("pl-clear").addEventListener("click", function() {
    if (!confirm("Delete every task? / ¿Borrar todas las tareas?")) return;
    gantt.clearAll();
    save();
  });
  document.getElementById("pl-json").addEventListener("click", function() {
    var blob = new Blob([JSON.stringify(gantt.serialize(), null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "schedule.json";
    a.click();
  });
  document.getElementById("pl-print").addEventListener("click", function() {
    window.print();
  });
})();
