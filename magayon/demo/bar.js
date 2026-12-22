// Demo bar: says this is a demo and switches between the sample accounts.
const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
const now = page === "main" ? "owner" : page === "order" ? "cashier" : "login";
const bar = document.createElement("div");
bar.className = "demo-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Demo");
bar.innerHTML = `<span><strong>Demo</strong> <span class="demo-long">Sample data. Changes reset when you close this tab.</span></span><span class="demo-views" role="group" aria-label="View the demo as">${[["owner", "Owner"], ["cashier", "Cashier"]].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join("")}</span><a href="../index.html">All projects</a>`;
bar.addEventListener("click", e => { const v = e.target.dataset?.v; if (!v) return; location.href = v === "owner" ? "main.html" : "order.html"; });
document.body.prepend(bar);
if (page === "index") for (const [id, v] of [["email", "sample@example.com"], ["password", "sample"]]) { const i = document.getElementById(id); i.value = v; i.readOnly = true; i.autocomplete = "off"; }
