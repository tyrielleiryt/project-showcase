(function() {
  "use strict";
  var NICHES = [["eC", "Ecommerce VA", "Shopify, Amazon and Etsy store owners", ["Store owner, suppliers and brands, product photographers", "Product list or supplier sheet, brand rules, store login, current sales numbers", "Upload and optimise listings, process and track orders, answer customer messages, update stock, run promotions", "Live listings, an order tracker, a weekly sales and stock report, answered inbox", "Store owner and their shoppers"], ["Listings have no typos, correct prices and complete fields", "Orders are shipped or flagged the same day", "Customer messages answered within one business day", "Weekly report shows sales, stock and problems in plain words"]], ["SM", "Social Media VA", "Brands that need to post often without a full team", ["Brand owner, designer, photographer", "Brand voice notes, content ideas, photos and videos, posting calendar", "Plan the month, write captions, schedule posts, reply to comments and DMs, track results", "A scheduled content calendar, posted content, engagement replies, a monthly results summary", "The brand's followers and the owner"], ["Posts go out on the agreed days and times", "Captions match the brand voice and have no errors", "Comments and DMs answered within a day", "Monthly summary shows what worked and what to do next"]], ["EA", "Executive & Admin VA", "Busy owners and executives who need a right hand", ["Executive, their team, vendors", "Calendar and inbox access, priorities, travel and meeting preferences, standing rules", "Triage the inbox, schedule and prepare meetings, book travel, file documents, chase follow-ups", "A clean inbox, a conflict-free calendar, meeting briefs, a daily or weekly summary", "The executive and the people who meet them"], ["No double bookings and no missed meetings", "Inbox triaged by the agreed time each day", "Meeting briefs and follow-ups ready before they are needed", "Confidential information is handled with care"]], ["CW", "Content Writing VA", "Businesses that need blogs, newsletters and web copy", ["Client, subject experts, editor", "Brief, keywords, audience, brand voice, examples they like", "Research, outline, draft, edit, fact-check, format and upload", "Finished articles or emails, a content calendar, edited drafts", "The client's readers and customers"], ["Copy is original, accurate and fact-checked", "Matches the brief and the brand voice", "Delivered on the agreed date, with few rounds of changes", "Clean grammar and clear structure"]], ["RE", "Real Estate VA", "Agents, brokers and property managers", ["Agent or broker, MLS or listing portals, photographers, lenders", "Property details, photos, client lists, showing requests, transaction paperwork", "Create and update listings, schedule showings, follow up on leads, track transaction deadlines, prepare paperwork", "Live listings, a lead follow-up log, a transaction checklist, a showing calendar", "Buyers, sellers and tenants"], ["Listings are accurate and live on every portal", "New leads contacted within the agreed time", "No missed transaction deadlines", "Client details are kept organised and private"]], ["BF", "Bookkeeping & Finance VA", "Small businesses that need their books in order", ["Business owner, bank and card feeds, accountant, vendors", "Bank statements, receipts, invoices, chart of accounts, accounting software access", "Categorise transactions, reconcile accounts, send invoices, chase payments, prepare month-end reports", "Reconciled books, a monthly profit and loss, aged-invoice list, tax-ready records", "The owner and their accountant"], ["Accounts reconcile to the bank each month", "Transactions are categorised correctly", "Reports delivered by the agreed day", "Financial data is kept confidential and access is limited"]], ["CS", "Customer Service VA", "Businesses that answer customers by email, chat or phone", ["Business owner, product or support team, helpdesk software", "Help-centre articles, reply templates, escalation rules, customer messages", "Read each ticket, answer from the knowledge base, escalate what you cannot solve, log issues, update templates", "Resolved tickets, an issue log, improved templates, a weekly summary of common problems", "The business's customers"], ["First reply within the agreed time", "Customers' problems are solved, not just answered", "Tone is warm, clear and on brand", "Escalations include everything the next person needs"]], ["MD", "Medical VA", "Clinics, practices and health businesses", ["Practice manager, doctors, insurers, scheduling system", "Appointment requests, patient records access (only as allowed), insurance details, clinic procedures", "Schedule and confirm appointments, send reminders, verify insurance, prepare paperwork, follow up on results as instructed", "A full schedule, fewer no-shows, ready charts, completed forms", "Patients and clinic staff"], ["Patient privacy rules are followed exactly", "Appointments are accurate and confirmed", "Insurance and forms are complete the first time", "Clear, kind communication with patients"]], ["LG", "Legal VA", "Law firms and solo attorneys", ["Attorney, clients, courts, document system", "Case files, templates, deadlines, client messages, billing records", "Draft routine documents from templates, organise files, track deadlines, schedule meetings, prepare invoices, research as directed", "Organised case files, a deadline calendar, draft documents, billing records", "The attorney and their clients"], ["Confidentiality is never broken", "Deadlines are tracked and reminded early", "Documents are accurate and formatted correctly", "Does not give legal advice; stays inside the assigned tasks"]], ["CM", "Course Management VA", "Course creators and online educators", ["Course creator, learning platform, email tool, students", "Course content, student list, schedules, support inbox, community platform", "Upload lessons, manage enrolments, answer student questions, run live-call logistics, send reminders, track completion", "A working course site, answered students, session recordings posted, a completion report", "The students and the course creator"], ["Lessons and links work before students see them", "Student questions answered within a day", "Live sessions run smoothly with reminders sent", "Reports show enrolment, completion and issues"]], ["PM", "Project Management VA", "Teams that need someone to keep work moving", ["Project owner, team members, clients, project tool", "Goals, tasks, deadlines, owners, meeting notes", "Break work into tasks, assign owners, run stand-ups, chase updates, update the board, report status", "An up-to-date project board, meeting notes, risk list, a weekly status report", "The project owner, team and client"], ["Tasks have an owner and a date", "The board always matches reality", "Risks are raised early, not at the deadline", "Status reports are short and honest"]], ["TA", "Tech & Automation VA", "Businesses that want their tools connected", ["Business owner, software vendors, current tools", "A list of tools in use, the manual steps that waste time, access to each tool", "Map the manual steps, choose the simplest fix, build the connection or workflow, test it, document it, fix it when it breaks", "Working automations, written instructions, an error check, a list of tools and logins", "The business owner and their team"], ["Automations run without mistakes", "Every workflow is documented so someone else can fix it", "Access to tools is limited to what the work needs", "Time saved is measured and reported"]], ["AI", "AI Automation VA", "Businesses adding AI to daily work", ["Business owner, AI tools, data sources", "The task to speed up, example inputs and ideal outputs, rules about client data", "Pick the right AI tool, write and test prompts, build the workflow, add a human review step, measure results", "A tested AI workflow, a prompt library, a review checklist, a results summary", "The business team using the workflow"], ["Outputs are checked by a person before they reach customers", "Private data is never put in tools it should not go in", "Prompts are saved and reusable", "Shows clearly how much time or cost was saved"]], ["HT", "High-Ticket Sales VA", "Coaches, consultants and agencies selling premium services", ["Founder or closer, lead sources, CRM, calendar", "Lead list, offer details, qualifying questions, scripts, objection notes", "Reach out to leads, qualify them, book calls, send reminders, follow up, update the CRM, hand off warm leads", "A booked calendar, a clean CRM, a follow-up log, a weekly pipeline report", "The founder or closer and their prospects"], ["Booked calls are with qualified people who show up", "Follow-up is on time and polite", "The CRM is always up to date", "Honest, never pushy or misleading about the offer"]], ["DM", "Digital Marketing VA", "Businesses that run ads, email and websites", ["Marketing lead, ad platforms, email tool, designers", "Campaign goals, budgets, audience, creative, tracking links", "Set up and monitor campaigns, build email sends, update landing pages, report numbers, test small changes", "Live campaigns, scheduled emails, updated pages, a weekly results report", "The marketing lead and the business's customers"], ["Campaigns launch on schedule and within budget", "Tracking is correct before money is spent", "Reports explain what the numbers mean", "Tests are recorded so the team learns from them"]]];
  var AI = [["Foundation", "AI Literacy for VAs", ["What AI can and cannot do", "Choosing tools and keeping accounts safe", "Protecting client data and confidentiality", "Checking AI work before it goes out"]], ["Core skill", "Prompt Engineering for Client Work", ["Giving clear instructions: role, task, format", "Using examples to get the style you want", "Fixing a weak answer step by step", "Building a saved prompt library", "Testing prompts on real client tasks"]], ["Executive track", "AI-Powered Inbox & Calendar", ["Sorting and summarising email with AI", "Drafting replies in the executive's voice", "Meeting notes and follow-up lists", "Rules for what AI may never send alone"]], ["Operations track", "No-Code Automation: Make & Zapier", ["Triggers, actions and how a workflow runs", "Your first automation: form to spreadsheet to email", "Handling errors and retries", "Connecting AI inside a workflow", "Documenting a workflow for the client"]], ["Social track", "Content at Scale: AI for Social Media VAs", ["Turning one idea into a week of posts", "Keeping the brand voice with AI drafts", "Repurposing long content into short posts", "Editing, fact-checking and approvals"]], ["Advanced", "Your Niche AI Stack", ["Open any niche in the Niches tab, then pick one repeating task from its process column", "Choose the simplest AI tool or automation for that task", "Test it on one real example and keep a person's review step", "Write down the time saved and add it to your profile"]]];
  var BIZ = [["Income foundation", "Rate Architecture", ["Work out the monthly income you need", "Turn it into an hourly and a project rate", "Add a rate for tools, taxes and unpaid time", "When and how to raise your rates", "Writing your rate card"]], ["Growth engine", "Client Acquisition Playbook", ["Who you help and what you promise", "Finding clients: job boards, referrals, outreach", "A short application message that gets replies", "Running a discovery call"]], ["Stability system", "Retainer Builder", ["Why a monthly retainer beats hourly", "Packaging your services into a retainer", "Setting hours, scope and response times", "Invoicing, renewals and how to end well"]], ["Team building", "Scale System", ["Writing the steps of your work down", "Finding and trusting a second specialist", "Quality checks and handover", "Pricing work you hand off"]], ["Career transition", "VA to OBM", ["What an online business manager does", "Moving from tasks to results", "Managing a client's team and projects", "Pricing and pitching a manager role"]], ["Market presence", "Proof & Positioning Kit", ["Your one-line positioning", "Turning past work into case studies", "Asking clients for testimonials", "A profile and portfolio that sells"]]];
  var $ = function(s) {
    return document.querySelector(s);
  };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function two(n) {
    return n < 10 ? "0" + n : String(n);
  }
  function slug(s) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function item(head, build, id) {
    var li2 = el("li", "vl-item");
    if (id) li2.id = id;
    var btn = el("button", "vl-head");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    head(btn);
    btn.appendChild(el("span", "vl-plus", "+"));
    var body = el("div", "vl-body");
    body.hidden = true;
    build(body);
    btn.addEventListener("click", function() {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      body.hidden = open;
      li2.classList.toggle("is-open", !open);
      btn.lastChild.textContent = open ? "+" : "−";
    });
    li2.appendChild(btn);
    li2.appendChild(body);
    return li2;
  }
  function nicheList() {
    var ul = el("ul", "vl-list");
    NICHES.forEach(function(n, i) {
      ul.appendChild(item(function(b) {
        b.appendChild(el("span", "vl-num", two(i + 1)));
        b.appendChild(el("span", "vl-badge", n[0]));
        var t = el("span", "vl-title");
        t.appendChild(el("strong", null, n[1]));
        t.appendChild(el("small", null, "SIPOC · 4 evaluation criteria"));
        b.appendChild(t);
      }, function(body) {
        body.appendChild(el("p", "vl-lead", n[2]));
        var grid = el("div", "vl-sipoc");
        ["Suppliers", "Inputs", "Process", "Outputs", "Customers"].forEach(function(label, k) {
          var c = el("div", "vl-cell");
          c.appendChild(el("h4", null, label));
          c.appendChild(el("p", null, n[3][k]));
          grid.appendChild(c);
        });
        body.appendChild(grid);
        body.appendChild(el("h4", "vl-sub", "How a client will judge your work"));
        var ol = el("ol", "vl-eval");
        n[4].forEach(function(x) {
          ol.appendChild(el("li", null, x));
        });
        body.appendChild(ol);
      }, "niche-" + slug(n[1].replace(/ VA$/, ""))));
    });
    return ul;
  }
  function trackList(rows, unit) {
    var ul = el("ul", "vl-list");
    rows.forEach(function(r) {
      var steps = r[2];
      ul.appendChild(item(function(b) {
        var t = el("span", "vl-title");
        t.appendChild(el("small", null, r[0] + " · " + (r[1] === "Your Niche AI Stack" ? "15 niches" : steps.length + " " + unit)));
        t.appendChild(el("strong", null, r[1]));
        b.appendChild(t);
      }, function(body) {
        var ol = el("ol", "vl-steps");
        steps.forEach(function(s) {
          ol.appendChild(el("li", null, s));
        });
        body.appendChild(ol);
      }, slug(r[1])));
    });
    return ul;
  }
  var PANELS = { niches: nicheList(), ai: trackList(AI, "lessons"), business: trackList(BIZ, "modules") };
  var host = $("[data-vl]"), tabs = Array.prototype.slice.call(document.querySelectorAll("[data-vl-tab]"));
  Object.keys(PANELS).forEach(function(k) {
    var d = el("div");
    d.hidden = true;
    d.setAttribute("data-vl-panel", k);
    d.appendChild(PANELS[k]);
    host.appendChild(d);
  });
  function show(name) {
    if (!PANELS[name]) name = "niches";
    tabs.forEach(function(t) {
      var on = t.getAttribute("data-vl-tab") === name;
      t.classList.toggle("is-current", on);
      t.setAttribute("aria-current", on ? "true" : "false");
    });
    Array.prototype.forEach.call(host.children, function(d) {
      d.hidden = d.getAttribute("data-vl-panel") !== name;
    });
  }
  tabs.forEach(function(t) {
    t.addEventListener("click", function() {
      var n = t.getAttribute("data-vl-tab");
      show(n);
      history.replaceState(null, "", "#" + n);
    });
  });
  var h = location.hash.replace("#", "");
  if (/^niche-/.test(h)) {
    show("niches");
    var li = document.getElementById(h);
    if (li) {
      li.querySelector(".vl-head").click();
      li.scrollIntoView();
    }
  } else if (h === "ai" || h === "business" || h === "niches") show(h);
  else {
    var tgt = document.getElementById(h);
    var inAi = AI.some(function(r) {
      return slug(r[1]) === h;
    }), inBiz = BIZ.some(function(r) {
      return slug(r[1]) === h;
    });
    show(inAi ? "ai" : inBiz ? "business" : "niches");
    if (tgt && (inAi || inBiz)) {
      tgt.querySelector(".vl-head").click();
      tgt.scrollIntoView();
    }
  }
})();
