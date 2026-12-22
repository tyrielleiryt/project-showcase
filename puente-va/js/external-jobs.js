(function() {
  "use strict";
  fetch("/api/external-jobs", { credentials: "same-origin" }).then(function(r) {
    return r.ok ? r.json() : { jobs: [] };
  }).then(function(d) {
    var jobs = (d.jobs || []).filter(function(j) {
      return j.url;
    });
    if (!jobs.length) return;
    window.PVExtJobs = jobs;
    window.PVExtSources = d.sources || [];
    window.dispatchEvent(new Event("pv-ext-jobs"));
  }).catch(function() {
  });
})();
document.addEventListener("click", function(e) {
  var a = e.target.closest && e.target.closest(".careers-easy");
  if (!a) return;
  try {
    localStorage.setItem("pv_apply_job", JSON.stringify({ title: a.getAttribute("data-job-title"), company: a.getAttribute("data-job-company"), url: a.getAttribute("data-job-url"), source: a.getAttribute("data-job-company"), location: "Philippines (remote)", tags: [], blurb: "", at: Date.now() }));
  } catch (err) {
  }
});
