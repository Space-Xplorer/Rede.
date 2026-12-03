(function () {
  var NAV = [
    ["today", "Today"],
    ["opportunities", "Opportunities"],
    ["applications", "Applications"],
    ["tasks", "Tasks"],
    ["habits", "Habits"],
    ["skills", "Skills"],
    ["news", "News"],
    ["calendar", "Calendar"],
    ["profile", "Profile"],
    ["settings", "Settings"]
  ];

  var STAGES = [
    ["saved", "Saved"],
    ["applied", "Applied"],
    ["interview", "Interview"],
    ["offer", "Offer"],
    ["rejected", "Rejected"]
  ];

  var COLUMNS = [
    ["todo", "To do"],
    ["doing", "Doing"],
    ["done", "Done"]
  ];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fmt(iso) {
    if (!iso) return "No date";
    var parts = iso.split("-");
    if (parts.length < 3) return iso;
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function isoFromDate(date) {
    var m = String(date.getMonth() + 1).padStart(2, "0");
    var d = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + m + "-" + d;
  }

  function state() { return window.RedeStore.get(); }
  function seed() { return window.RedeData.seed; }

  function allJobs() {
    return seed().jobs.concat(state().pastedJobs || []);
  }

  function jobById(id) {
    return allJobs().filter(function (job) { return job.id === id; })[0] || null;
  }

  function applicationOf(id) {
    return state().applications[id] || null;
  }

  function stageLabel(status) {
    var found = STAGES.filter(function (pair) { return pair[0] === status; })[0];
    return found ? found[1] : "Not tracked";
  }

  function goalById(id) {
    return seed().goals.filter(function (goal) { return goal.id === id; })[0] || null;
  }

  function route() {
    var raw = (location.hash || "").replace(/^#/, "");
    var path = raw.split("?")[0];
    var parts = path.split("/").filter(Boolean);
    var name = parts[0] || "today";
    if (name === "") name = "today";
    return { name: name, id: parts[1] || null };
  }

  function sampleDateNote() {
    var browser = new Date();
    var same = browser.getFullYear() === 2026 && browser.getMonth() === 10 && browser.getDate() === 29;
    if (same) return "Sample records are written as of this date.";
    var shown = browser.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    return "The date on this computer is " + shown + ". Sample records stay written as of 29 November 2026.";
  }

  function habitStats(days) {
    var counts = { done: 0, missed: 0, paused: 0, open: 0 };
    days.forEach(function (day) { counts[day || "open"] += 1; });
    if (counts.paused > 0) return { withheld: true, streak: null, counts: counts };
    var streak = 0;
    var seen = false;
    for (var i = days.length - 1; i >= 0; i -= 1) {
      var day = days[i] || "";
      if (!seen && day === "") continue;
      seen = true;
      if (day === "done") streak += 1;
      else break;
    }
    return { withheld: false, streak: streak, counts: counts };
  }

  function markClass(mark) {
    var value = String(mark || "").toLowerCase();
    if (value.indexOf("need") >= 0 || value.indexOf("not scored") >= 0) return "mark-open";
    if (value.indexOf("weak") >= 0 || value.indexOf("mismatch") >= 0) return "mark-weak";
    if (value.indexOf("partial") >= 0 || value.indexOf("course") >= 0) return "mark-mid";
    return "mark-strong";
  }

  function chips(job) {
    var app = applicationOf(job.id);
    var stage = app ? stageLabel(app.status) : "Not tracked";
    return '<div class="chips">' +
      '<span class="chip chip-' + esc(job.eligibility) + '">' + esc(job.eligibilityLabel) + "</span>" +
      '<span class="chip">' + esc(stage) + "</span>" +
      '<span class="chip">' + esc(job.levelLabel || "Level not checked") + "</span>" +
      "</div>";
  }

  function scoreBlock(job, large) {
    var num = job.score == null ? "—" : String(job.score);
    return '<div class="score' + (large ? " side-score" : "") + '">' +
      '<span class="score-num">' + esc(num) + "</span>" +
      '<span class="score-cap">Guidance</span></div>';
  }

  function jobCard(job) {
    var deadline = job.deadline ? "Deadline " + fmt(job.deadline) : "Deadline not stated";
    return '<a class="job" href="#/jobs/' + esc(job.id) + '">' +
      "<div><h3>" + esc(job.company) + "</h3>" +
      '<p class="sub">' + esc(job.title) + "</p>" +
      '<p class="meta">' + esc(job.location) + " · " + esc(job.season || "Season not stated") + " · " + esc(deadline) + "</p>" +
      '<p class="reason">' + esc(job.cardReason) + "</p>" +
      chips(job) +
      "</div>" + scoreBlock(job, false) + "</a>";
  }

  function pageHead(title, kicker, lede) {
    return '<header class="page-head">' +
      (kicker ? '<p class="kicker">' + esc(kicker) + "</p>" : "") +
      "<h1>" + esc(title) + "</h1>" +
      (lede ? '<p class="lede">' + esc(lede) + "</p>" : "") +
      "</header>";
  }

  function habitSelect(habit, index, idPrefix) {
    var value = habit.days[index] || "";
    var cls = value ? "state-" + value : "state-open";
    var label = habit.name + " on " + window.RedeData.weekLabels[index];
    return '<select class="' + cls + '" aria-label="' + esc(label) + '" data-action="habit" data-habit="' + esc(habit.id) + '" data-day="' + index + '" id="' + idPrefix + esc(habit.id) + "-" + index + '">' +
      '<option value=""' + (value === "" ? " selected" : "") + ">Open</option>" +
      '<option value="done"' + (value === "done" ? " selected" : "") + ">Done</option>" +
      '<option value="missed"' + (value === "missed" ? " selected" : "") + ">Missed</option>" +
      '<option value="paused"' + (value === "paused" ? " selected" : "") + ">Paused</option>" +
      "</select>";
  }

  function habitAddNote() {
    return state().addHabitNote ? '<p class="note">Adding habits is not available in this prototype. The grid shows the sample set.</p>' : "";
  }

  function streakCell(stats) {
    if (stats.withheld) return "Withheld";
    return String(stats.streak);
  }

  function screenToday() {
    var doneTodayCount = state().tasks.filter(function (task) { return task.today && task.column === "done"; }).length;
    var tasks = state().tasks.filter(function (task) { return task.today && task.column !== "done"; });
    var later = state().tasks.filter(function (task) { return !task.today && task.column !== "done"; }).length;
    var taskHtml = tasks.length ? tasks.map(function (task) {
      var goal = task.goalId ? goalById(task.goalId) : null;
      var job = task.jobId ? jobById(task.jobId) : null;
      var extra = [];
      if (job) extra.push(job.company);
      if (goal) extra.push(goal.title);
      return '<article class="card"><h3>' + esc(task.title) + "</h3>" +
        '<p class="meta">' + esc(task.category) + " · " + esc(stageColumn(task.column)) +
        (extra.length ? " · " + esc(extra.join(" · ")) : "") + "</p></article>";
    }).join("") : '<p class="empty">Nothing unfinished on today\'s list.</p>';

    var habits = state().habits.map(function (habit) {
      var stats = habitStats(habit.days);
      var todayState = habit.days[6] || "open";
      var todayWord = todayState === "done" ? "Done" : todayState === "missed" ? "Missed" : todayState === "paused" ? "Paused" : "Open";
      var todayCls = todayState ? "habit-today state-" + todayState : "habit-today state-open";
      return '<div class="card habit-strip-card"><div class="habit-head"><h3>' + esc(habit.name) + "</h3>" +
        '<span class="chip ' + todayCls + '" title="Today (Sunday)">Sunday: ' + esc(todayWord) + "</span></div>" +
        '<p class="meta">Streak <strong>' + esc(streakCell(stats)) + "</strong> · Done " + stats.counts.done + " · Missed " + stats.counts.missed + " · Paused " + stats.counts.paused + "</p>" +
        '<div class="habit-dots">' + habit.days.map(function (day, index) {
          var cls = day ? "dot dot-" + day : "dot dot-open";
          var stateName = day === "done" ? "Done" : day === "missed" ? "Missed" : day === "paused" ? "Paused" : "Open";
          return '<span class="' + cls + '" title="' + esc(window.RedeData.weekLabels[index]) + ": " + stateName + '" aria-label="' + esc(window.RedeData.weekLabels[index] + ", " + stateName) + '"></span>';
        }).join("") + "</div>" +
        habitSelect(habit, 6, "today-") + "</div>";
    }).join("");

    var followUps = [];
    Object.keys(state().applications).forEach(function (id) {
      var app = state().applications[id];
      var job = jobById(id);
      if (job && app.followUp) followUps.push({ job: job, app: app });
    });
    followUps.sort(function (a, b) { return a.app.followUp < b.app.followUp ? -1 : 1; });
    var followHtml = followUps.length ? followUps.map(function (row) {
      return '<a class="card" href="#/jobs/' + esc(row.job.id) + '"><h3>' + esc(row.job.company) + "</h3>" +
        '<p class="meta">' + esc(fmt(row.app.followUp)) + " · " + esc(stageLabel(row.app.status)) + "</p>" +
        (row.app.note ? '<p class="reason">' + esc(row.app.note) + "</p>" : "") + "</a>";
    }).join("") : '<p class="empty">No follow-up dates on the sample applications.</p>';

    var ranked = allJobs().filter(function (job) { return job.score != null; })
      .slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
    var checking = allJobs().filter(function (job) { return job.eligibility === "needs-checking"; }).length;

    return pageHead("Today", "Sunday 29 November 2026", sampleDateNote()) +
      '<section class="section"><div class="section-head"><h2>Tasks</h2><a class="quiet-link" href="#/tasks">Open the board</a></div>' +
      '<div class="stack">' + taskHtml + "</div>" +
      '<p class="meta">' + (doneTodayCount > 0 ? doneTodayCount + (doneTodayCount === 1 ? " task done today. " : " tasks done today. ") : "") +
      later + (later === 1 ? " other open task is" : " other open tasks are") + " on the board and not on this list.</p></section>" +
      '<section class="section"><div class="section-head"><h2>Habits</h2><a class="quiet-link" href="#/habits">Week grid</a></div>' +
      '<div class="stack">' + habits + "</div>" +
      '<p class="note">Habits are separate from tasks. Sunday starts open. A withheld streak means a paused day is in that habit\'s week.</p></section>' +
      '<section class="section"><div class="section-head"><h2>Follow-ups</h2><a class="quiet-link" href="#/applications">Pipeline</a></div>' +
      '<div class="stack">' + followHtml + "</div></section>" +
      '<section class="section"><div class="section-head"><h2>Top matches</h2><a class="quiet-link" href="#/opportunities">All listings</a></div>' +
      '<p class="note">Guidance scores with the reason beside them. Lower scores stay on Opportunities, including a senior role.</p>' +
      '<div class="stack">' + ranked.map(jobCard).join("") + "</div>" +
      '<p class="callout">' + checking + (checking === 1 ? " listing needs" : " listings need") +
      ' an eligibility check. <a href="#/opportunities">They stay in the list.</a></p></section>';
  }

  function stageColumn(column) {
    var found = COLUMNS.filter(function (pair) { return pair[0] === column; })[0];
    return found ? found[1] : column;
  }

  function filteredJobs() {
    var filters = state().opp;
    var query = (filters.q || "").toLowerCase();
    return allJobs().filter(function (job) {
      if (filters.family !== "all" && job.family !== filters.family) return false;
      if (filters.eligibility === "needs-checking" && job.eligibility !== "needs-checking") return false;
      if (filters.eligibility === "stated" && job.eligibility === "needs-checking") return false;
      var app = applicationOf(job.id);
      var stage = app ? app.status : "untracked";
      if (filters.stage !== "all" && stage !== filters.stage) return false;
      if (query) {
        var hay = (job.company + " " + job.title + " " + job.location + " " + job.cardReason).toLowerCase();
        if (hay.indexOf(query) < 0) return false;
      }
      return true;
    }).sort(function (a, b) { return (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score); });
  }

  function screenOpps() {
    var filters = state().opp;
    var jobs = filteredJobs();
    var families = [["all", "All families"], ["SWE", "SWE"], ["AI", "AI / ML"], ["Other", "Other"]];
    var elig = [["all", "All eligibility"], ["needs-checking", "Needs checking"], ["stated", "Eligibility stated"]];
    var stages = [["all", "All stages"], ["untracked", "Not tracked"]].concat(STAGES);
    return pageHead("Opportunities", "Eight synthetic listings, plus anything you paste", "Fictional companies for a 2027 graduate seeking SWE and AI internships in India. A higher number is a closer fit on the written reasons, not a chance of being hired.") +
      '<div class="filters">' +
      fieldSelect("family", "Family", families, filters.family, "filter") +
      fieldSelect("eligibility", "Eligibility", elig, filters.eligibility, "filter") +
      fieldSelect("stage", "Stage", stages, filters.stage, "filter") +
      '<label class="field">Search<input id="opp-q" type="search" data-action="filter" data-key="q" value="' + esc(filters.q) + '"></label>' +
      "</div>" +
      pastePanel() +
      '<div class="stack">' + (jobs.length ? jobs.map(jobCard).join("") : '<p class="empty">No listings match these filters.</p>') + "</div>";
  }

  function fieldSelect(key, label, options, current, action) {
    var html = '<label class="field">' + esc(label) + '<select data-action="' + action + '" data-key="' + key + '" id="filter-' + key + '">';
    options.forEach(function (pair) {
      html += '<option value="' + esc(pair[0]) + '"' + (pair[0] === current ? " selected" : "") + ">" + esc(pair[1]) + "</option>";
    });
    return html + "</select></label>";
  }

  function pastePanel() {
    var open = state().pasteOpen ? " open" : "";
    var error = state().pasteError ? '<p class="error">' + esc(state().pasteError) + "</p>" : "";
    return '<details class="section" id="paste-panel"' + open + '><summary>Paste a job description</summary>' +
      '<form id="paste-form">' + error +
      '<div class="filters">' +
      '<label class="field">Company<input name="company" type="text" required></label>' +
      '<label class="field">Title<input name="title" type="text" required></label>' +
      '<label class="field">Location<input name="location" type="text"></label>' +
      "</div>" +
      '<label class="field">Description<textarea name="jd" required placeholder="Paste the description. It stays in this browser."></textarea></label>' +
      '<p class="note">The row is saved locally and marked Needs checking. No model reads it, so it gets no guidance score.</p>' +
      '<button class="primary" type="submit">Save pasted listing</button></form></details>';
  }

  function screenJob() {
    var job = jobById(route().id);
    if (!job) {
      return pageHead("Listing", "", "") + '<p class="empty">No listing with that id. <a href="#/opportunities">Back to Opportunities</a></p>';
    }
    var app = applicationOf(job.id);
    var rating = state().ratings[job.id] || { stars: 0, reason: "" };
    var breakdown = (job.breakdown || []).map(function (row) {
      return '<div class="break-row"><div><strong>' + esc(row.label) + '</strong><div><span class="mark ' + markClass(row.mark) + '">' + esc(row.mark) + "</span></div></div><p>" + esc(row.text) + "</p></div>";
    }).join("");
    var gaps = (job.gaps || []).length ? (job.gaps || []).map(function (gap) {
      return "<tr><td>" + esc(gap.skill) + "</td><td>" + esc(gap.ask) + "</td><td>" + esc(gap.reading) + "</td><td>" + esc(gap.detail) + "</td></tr>";
    }).join("") : '<tr><td colspan="4">' + esc(job.gapsNote || "No gap rows.") + "</td></tr>";
    var stars = "";
    for (var n = 1; n <= 5; n += 1) {
      stars += '<button type="button" class="btn" data-action="rate" data-job="' + esc(job.id) + '" data-stars="' + n + '" aria-pressed="' + (rating.stars === n ? "true" : "false") + '" aria-label="' + n + ' star' + (n > 1 ? "s" : "") + '">' + n + "</button>";
    }
    var statusOptions = '<option value="">Not tracked</option>';
    STAGES.forEach(function (pair) {
      statusOptions += '<option value="' + pair[0] + '"' + (app && app.status === pair[0] ? " selected" : "") + ">" + pair[1] + "</option>";
    });
    var track = app
      ? '<label class="field">Stage<select data-action="set-status" data-job="' + esc(job.id) + '">' + statusOptions + "</select></label>"
      : '<button type="button" class="primary" data-action="track" data-job="' + esc(job.id) + '">Track</button>';
    return '<p class="kicker"><a class="quiet-link" href="#/opportunities">Opportunities</a></p>' +
      pageHead(job.company, job.title, "") +
      '<div class="detail"><div>' +
      '<section class="section"><h2>Why this score</h2><p class="reason">' + esc(job.cardReason) + '</p><div class="breakdown">' + breakdown + "</div></section>" +
      '<section class="section"><h2>Skill gap for this role</h2><table class="plain"><thead><tr><th>Skill</th><th>Ask</th><th>Reading</th><th>Detail</th></tr></thead><tbody>' + gaps + "</tbody></table></section>" +
      '<section class="section"><h2>Description</h2><p>' + esc(job.jd || "") + '</p><p class="meta">' + esc(job.source || "Sample") + "</p></section>" +
      "</div><aside class=\"side\">" +
      '<section class="section">' + scoreBlock(job, true) + chips(job) +
      '<p class="meta">Deadline</p><p>' + esc(job.deadlineNote || "Not stated") + "</p>" +
      '<p class="meta">Stipend</p><p>' + esc(job.stipend || "Not stated") + "</p>" +
      '<p class="meta">Applicant metric</p><p>' + esc(job.applicant ? job.applicant.text : "Unavailable.") + "</p></section>" +
      '<section class="section"><h2>Pipeline</h2>' + track +
      '<label class="field">Follow-up<input type="date" data-action="set-followup" data-job="' + esc(job.id) + '" value="' + esc(app && app.followUp || "") + '"></label>' +
      '<p class="note">Tracking records a status on this device. Rede does not submit an application.</p></section>' +
      '<section class="section"><h2>Your rating</h2><div class="stars" role="radiogroup" aria-label="Personal rating">' + stars + "</div>" +
      '<label class="field">Reason<textarea id="rating-reason" data-action="rating-reason" data-job="' + esc(job.id) + '">' + esc(rating.reason || "") + "</textarea></label>" +
      '<p class="note">Stored on this device. The guidance score does not change. Personalization is not built, and a low rating is not a lifetime block.</p></section>' +
      "</aside></div>";
  }

  function screenApps() {
    var columns = STAGES.map(function (pair) {
      var cards = [];
      Object.keys(state().applications).forEach(function (id) {
        var app = state().applications[id];
        if (app.status !== pair[0]) return;
        var job = jobById(id);
        if (!job) return;
        var options = STAGES.map(function (opt) {
          return '<option value="' + opt[0] + '"' + (opt[0] === app.status ? " selected" : "") + ">" + opt[1] + "</option>";
        }).join("") + '<option value="untracked">Remove from pipeline</option>';
        cards.push('<article class="task"><h3><a class="quiet-link" href="#/jobs/' + esc(job.id) + '">' + esc(job.company) + "</a></h3>" +
          '<p class="meta">' + esc(job.title) + "</p>" +
          (app.note ? '<p class="reason">' + esc(app.note) + "</p>" : "") +
          '<label class="field">Stage<select data-action="set-status" data-job="' + esc(job.id) + '">' + options + "</select></label>" +
          '<label class="field">Follow-up<input type="date" data-action="set-followup" data-job="' + esc(job.id) + '" value="' + esc(app.followUp || "") + '"></label>' +
          "</article>");
      });
      var body = cards.length ? cards.join("") : '<p class="empty">No sample application in this stage.</p>';
      return '<section class="column"><h2>' + esc(pair[1]) + "</h2>" + body + "</section>";
    }).join("");
    return pageHead("Applications", "Manual pipeline", "Statuses are notes you keep. Nothing is sent to an employer. Offer starts empty in the sample.") +
      '<div class="pipeline">' + columns + "</div>";
  }

  function screenTasks() {
    var categories = ["All", "Applications", "Learning", "Projects", "Admin"];
    var current = state().taskCategory || "all";
    var filters = categories.map(function (name) {
      var value = name === "All" ? "all" : name;
      return '<button type="button" class="btn" data-action="task-filter" data-category="' + esc(value) + '" aria-pressed="' + (current === value ? "true" : "false") + '">' + esc(name) + "</button>";
    }).join("");
    var columns = COLUMNS.map(function (pair) {
      var cards = state().tasks.filter(function (task) {
        if (task.column !== pair[0]) return false;
        if (current !== "all" && task.category !== current) return false;
        return true;
      }).map(function (task) {
        var goal = task.goalId ? goalById(task.goalId) : null;
        var job = task.jobId ? jobById(task.jobId) : null;
        var moves = COLUMNS.map(function (col) {
          var pressed = task.column === col[0] ? "true" : "false";
          return '<button type="button" data-action="move-task" data-task="' + esc(task.id) + '" data-column="' + col[0] + '" aria-pressed="' + pressed + '">' + esc(col[1]) + "</button>";
        }).join("");
        return '<article class="task" draggable="true" data-task="' + esc(task.id) + '"><h3>' + esc(task.title) + "</h3>" +
          '<p class="meta">' + esc(task.category) + (task.today ? " · On Today" : "") + "</p>" +
          (job ? '<p class="meta"><a class="quiet-link" href="#/jobs/' + esc(job.id) + '">' + esc(job.company) + "</a></p>" : "") +
          (goal ? '<p class="meta"><a class="quiet-link" href="#/skills">' + esc(goal.title) + "</a></p>" : "") +
          '<div class="moves">' + moves + "</div></article>";
      }).join("");
      return '<section class="column" data-column="' + pair[0] + '"><h2>' + esc(pair[1]) + "</h2>" +
        (cards || '<p class="empty">Nothing here.</p>') + "</section>";
    }).join("");
    var addNote = state().addTaskNote ? '<p class="note">Adding tasks is not available in this prototype. The board shows the sample set.</p>' : "";
    return pageHead("Tasks", "To do, Doing, Done", "Drag a card, or use the buttons. Learning tasks link to a goal that already exists on Skills.") +
      '<div class="toolbar" role="group" aria-label="Categories">' + filters +
      '<button type="button" class="btn" data-action="add-task">Add task</button>' +
      "</div>" + addNote +
      '<div class="board">' + columns + "</div>";
  }

  function screenHabits() {
    var labels = window.RedeData.weekLabels;
    var head = labels.map(function (label) { return "<th>" + esc(label) + "</th>"; }).join("");
    var anyWithheld = false;
    var rows = state().habits.map(function (habit) {
      var stats = habitStats(habit.days);
      if (stats.withheld) anyWithheld = true;
      var cells = habit.days.map(function (_, index) {
        return "<td>" + habitSelect(habit, index, "grid-") + "</td>";
      }).join("");
      return "<tr><th>" + esc(habit.name) + "</th>" + cells + "<td>" + esc(streakCell(stats)) +
        '<div class="meta">Done ' + stats.counts.done + " · Missed " + stats.counts.missed + " · Paused " + stats.counts.paused + "</div></td></tr>";
    }).join("");
    var withheldNote = anyWithheld
      ? '<p class="note">Streak stays withheld while any day in that row is Paused. Whether a pause keeps or breaks a streak is undecided, so this prototype does neither.</p>'
      : '<p class="note">No row is paused, so each streak is the run of Done days. The pause rule is still open. It simply does not apply to a week with no Paused day.</p>';
    return pageHead("Habits", "Sample week of 23–29 November 2026", sampleDateNote()) +
      '<div class="legend"><span class="chip">Open means not recorded</span><span class="chip">Done</span><span class="chip">Missed</span><span class="chip">Paused</span></div>' +
      '<div class="section habit-table-wrap"><table class="habits"><thead><tr><th>Habit</th>' + head + "<th>Streak</th></tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<p><button type="button" class="btn" data-action="add-habit">Add habit</button></p>' + habitAddNote() +
      withheldNote +
      '<p class="note">A Missed day ends a counted run. An Open day in the middle ends it too, and is not relabeled as Missed. Trailing Open days, including an unmarked Sunday, wait.</p>' +
      '<p class="note">Habits are not tasks. Changing a cell does not move a board card.</p>';
  }

  function screenSkills() {
    var rows = seed().skills.map(function (skill) {
      return "<tr><td>" + esc(skill.name) + "</td><td>" + esc(skill.status) + "</td><td>" + esc(skill.where) + "</td><td>" + esc(skill.note) + "</td></tr>";
    }).join("");
    var goals = seed().goals.map(function (goal) {
      var linked = state().tasks.filter(function (task) { return task.goalId === goal.id; });
      var list = linked.length ? "<ul>" + linked.map(function (task) {
        return "<li>" + esc(task.title) + " · " + esc(stageColumn(task.column)) + "</li>";
      }).join("") + "</ul>" : '<p class="meta">No task yet.</p>';
      return '<article class="card"><h3>' + esc(goal.title) + '</h3><p class="meta">' + esc(goal.skill) + "</p><p>" + esc(goal.detail) + "</p>" + list +
        '<p><a class="quiet-link" href="#/tasks">Show on the board</a></p></article>';
    }).join("");
    return pageHead("Skills", "Gaps and upskilling", "Written from the sample profile and the eight listings. Missing evidence is not the same as a skill the resume claims.") +
      '<section class="section" style="overflow-x:auto"><table class="plain"><thead><tr><th>Skill</th><th>Status</th><th>Where it shows up</th><th>Note</th></tr></thead><tbody>' + rows + "</tbody></table></section>" +
      '<section class="section"><h2>Goals</h2><div class="stack">' + goals + "</div></section>";
  }

  function screenNews() {
    var cards = seed().news.map(function (item) {
      return '<article class="card"><p class="meta">' + esc(item.source) + " · " + esc(item.date) + "</p><h3>" + esc(item.title) + "</h3><p>" + esc(item.summary) + "</p>" +
        (item.caveat ? '<p class="reason">' + esc(item.caveat) + "</p>" : "") +
        '<p class="meta">Link withheld in this prototype. The page does not open it.</p></article>';
    }).join("");
    return pageHead("News", "Sample selection for 29 November 2026", "Four cards. This is the whole selection.") +
      '<div class="banner"><strong>Not fetched.</strong><p>Sources were not requested. Dates and caveats are part of the sample card.</p></div>' +
      '<div class="stack">' + cards + "</div>" +
      '<p class="note">End of the sample selection. There is no further page.</p>';
  }

  function monthMatrix(cursor) {
    var parts = cursor.split("-");
    var year = Number(parts[0]);
    var month = Number(parts[1]) - 1;
    var first = new Date(year, month, 1);
    var pad = (first.getDay() + 6) % 7;
    var days = new Date(year, month + 1, 0).getDate();
    var cells = [];
    for (var i = 0; i < pad; i += 1) cells.push(null);
    for (var day = 1; day <= days; day += 1) cells.push(new Date(year, month, day));
    return { year: year, month: month, cells: cells };
  }

  function eventsOn(iso) {
    return seed().events.filter(function (event) { return event.date === iso; });
  }

  function screenCalendar() {
    var cal = state().calendar;
    var cursor = cal.cursor || "2026-11-29";
    var mode = cal.mode || "month";
    var parts = cursor.split("-");
    var shown = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    var title = shown.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    var body = mode === "week" ? weekHtml(shown) : monthHtml(shown);
    var note = state().calendarNote ? '<p class="note">Adding and editing events is not available. Google Calendar is not connected, and the sync contract is still open.</p>' : "";
    return pageHead("Calendar", "Month and week placeholder", sampleDateNote()) +
      '<div class="banner"><strong>Google Calendar is not connected.</strong><p>These blocks are sample reminders copied from the same dates as the listings and follow-ups. They are not a synced calendar.</p></div>' +
      '<div class="toolbar">' +
      '<button type="button" class="btn" data-action="cal-mode" data-mode="month" aria-pressed="' + (mode === "month" ? "true" : "false") + '">Month</button>' +
      '<button type="button" class="btn" data-action="cal-mode" data-mode="week" aria-pressed="' + (mode === "week" ? "true" : "false") + '">Week</button>' +
      '<button type="button" class="btn" data-action="cal-shift" data-delta="-1">Previous</button>' +
      '<button type="button" class="btn" data-action="cal-shift" data-delta="1">Next</button>' +
      "<strong>" + esc(title) + "</strong>" +
      '<button type="button" class="btn" data-action="calendar-note">Add event</button>' +
      "</div>" + note + body +
      '<p class="note">Also in the sample set, outside this month switcher: Nila Health deadline 28 February 2027.</p>';
  }

  function monthHtml(shown) {
    var matrix = monthMatrix(isoFromDate(shown));
    var labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (label) {
      return '<div class="dow">' + label + "</div>";
    }).join("");
    var cells = matrix.cells.map(function (date) {
      if (!date) return '<div class="day off"></div>';
      var iso = isoFromDate(date);
      var events = eventsOn(iso).map(function (event) {
        return '<span class="event">' + esc(event.title) + "</span>";
      }).join("");
      return '<div class="day"><strong>' + date.getDate() + "</strong>" + events + "</div>";
    }).join("");
    return '<div class="month">' + labels + cells + "</div>";
  }

  function weekHtml(shown) {
    var day = shown.getDay();
    var mondayOffset = day === 0 ? -6 : 1 - day;
    var monday = new Date(shown.getFullYear(), shown.getMonth(), shown.getDate() + mondayOffset);
    var rows = "";
    for (var i = 0; i < 7; i += 1) {
      var date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      var iso = isoFromDate(date);
      var events = eventsOn(iso);
      var body = events.length ? events.map(function (event) {
        return "<p><strong>" + esc(event.title) + "</strong><br><span class=\"meta\">" + esc(event.detail) + "</span></p>";
      }).join("") : '<p class="empty">No sample reminder.</p>';
      var label = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      rows += '<div class="week-day"><div>' + esc(label) + "</div><div>" + body + "</div></div>";
    }
    return '<div class="section week-list">' + rows + "</div>";
  }

  function screenProfile() {
    var profile = seed().profile;
    var evidence = profile.evidence.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("");
    var resumes = seed().resumes.map(function (resume) {
      var points = resume.points.map(function (point) { return "<li>" + esc(point) + "</li>"; }).join("");
      return '<article class="card"><h3>' + esc(resume.name) + (resume.current ? " · Current" : "") + '</h3><p class="meta">' + esc(resume.date) + "</p><ul>" + points + "</ul></article>";
    }).join("");
    var suggestions = seed().suggestions.map(function (item) {
      var job = jobById(item.jobId);
      return '<article class="card"><h3>' + esc(item.title) + '</h3><p class="meta">' + esc(job ? job.company : item.jobId) + "</p><p>" + esc(item.text) + "</p></article>";
    }).join("");
    return pageHead("Profile", profile.name, profile.fictional) +
      '<section class="section"><h2>Matching profile</h2>' +
      "<p>" + esc(profile.degree) + "</p>" +
      "<p>" + esc(profile.graduation) + " · " + esc(profile.base) + "</p>" +
      "<p>Open to " + esc(profile.openTo) + ".</p>" +
      "<p>" + esc(profile.target) + ".</p>" +
      "<p>" + esc(profile.years) + "</p>" +
      "<p>" + esc(profile.direction) + "</p>" +
      "<ul>" + evidence + "</ul>" +
      '<p class="note">The guidance reasons were written against this profile. They are not a live model judgment.</p></section>' +
      '<section class="section"><h2>Resume versions</h2><div class="stack">' + resumes + "</div></section>" +
      '<section class="section"><h2>Suggestions</h2><p class="note">Sample copy for review. A suggestion may reorder existing evidence. It does not add a skill, an employer, or years of work.</p><div class="stack">' + suggestions + "</div></section>";
  }

  function screenSettings() {
    var model = state().settings.model || "unset";
    var sources = [
      ["Manual paste", "Available in this prototype", "Text stays in this browser."],
      ["Greenhouse job board", "Not connected", "A public API exists in the research notes. No request is made."],
      ["Lever postings", "Not connected", "Not queried."],
      ["Adzuna", "Not connected", "No key is stored."],
      ["Google Calendar", "Not connected", "Sync is a placeholder on Calendar."]
    ].map(function (row) {
      return "<tr><td>" + esc(row[0]) + "</td><td>" + esc(row[1]) + "</td><td>" + esc(row[2]) + "</td></tr>";
    }).join("");
    var radios = [
      ["unset", "No choice yet"],
      ["local", "Local model"],
      ["cloud", "Cloud model"]
    ].map(function (pair) {
      return '<label><input type="radio" name="model" data-action="model" value="' + pair[0] + '"' + (model === pair[0] ? " checked" : "") + "> " + esc(pair[1]) + "</label>";
    }).join("");
    var sourceNote = state().sourceNote ? '<p class="note">Adding a source is not available. Adapters are a target in the requirements, not a control in this prototype.</p>' : "";
    var memory = window.RedeStore.memoryOnly() ? '<p class="note">This browser did not keep local storage. Edits last until you reload.</p>' : "";
    var confirm = state().confirmDelete
      ? '<div class="banner"><strong>Delete prototype edits in this browser?</strong><p>The sample returns. There is no server copy.</p><button type="button" class="primary" data-action="delete-confirm">Delete and restore sample</button> <button type="button" class="btn" data-action="delete-cancel">Cancel</button></div>'
      : '<button type="button" class="btn" data-action="delete-ask">Delete prototype data</button>';
    return pageHead("Settings", "This browser only", "Choices here are stored locally. They do not call a model, a job board, or Google.") +
      memory +
      '<section class="section"><h2>Sources</h2><table class="plain"><thead><tr><th>Source</th><th>State</th><th>Note</th></tr></thead><tbody>' + sources + "</tbody></table>" +
      '<p><button type="button" class="btn" data-action="add-source">Add a source</button></p>' + sourceNote + "</section>" +
      '<section class="section"><h2>Model</h2><div class="radios">' + radios + '</div><p class="note">The choice is remembered on this device. No resume text or job text is sent. No API key is stored. Local use is not a promise of speed or quality.</p></section>' +
      '<section class="section"><h2>Export and delete</h2><p><button type="button" class="btn" data-action="export">Export JSON</button></p>' +
      '<p class="note">Export downloads a file built in this page. It is not uploaded.</p>' + confirm + "</section>";
  }

  function screenUnknown() {
    return pageHead("Not in the prototype", "", "That address is not one of the screens.") +
      '<p><a href="#/today">Go to Today</a></p>';
  }

  function renderScreen() {
    var name = route().name;
    if (name === "jobs") return screenJob();
    var screens = {
      today: screenToday,
      opportunities: screenOpps,
      applications: screenApps,
      tasks: screenTasks,
      habits: screenHabits,
      skills: screenSkills,
      news: screenNews,
      calendar: screenCalendar,
      profile: screenProfile,
      settings: screenSettings
    };
    return (screens[name] || screenUnknown)();
  }

  function renderNav() {
    var name = route().name === "jobs" ? "opportunities" : route().name;
    document.getElementById("nav").innerHTML = NAV.map(function (item) {
      var current = item[0] === name ? ' aria-current="page"' : "";
      return '<a href="#/' + item[0] + '"' + current + ">" + item[1] + "</a>";
    }).join("");
  }

  function render() {
    var active = document.activeElement;
    var restore = null;
    var main = document.getElementById("main");
    if (active && main && main.contains(active) && active.id && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) {
      restore = { id: active.id, start: active.selectionStart, end: active.selectionEnd };
    }
    renderNav();
    main.innerHTML = renderScreen();
    var titles = {
      today: "Today",
      opportunities: "Opportunities",
      jobs: "Job",
      applications: "Applications",
      tasks: "Tasks",
      habits: "Habits",
      skills: "Skills",
      news: "News",
      calendar: "Calendar",
      profile: "Profile",
      settings: "Settings"
    };
    document.title = (titles[route().name] || "Rede") + " · Rede";
    if (restore) {
      var el = document.getElementById(restore.id);
      if (el) {
        el.focus();
        if (restore.start != null && el.setSelectionRange) {
          try { el.setSelectionRange(restore.start, restore.end); } catch (err) { /* date inputs */ }
        }
      }
    }
  }

  function ensureApplication(id) {
    if (!state().applications[id]) {
      state().applications[id] = { status: "saved", followUp: "", note: "" };
    }
    return state().applications[id];
  }

  document.addEventListener("click", function (event) {
    var el = event.target.closest("[data-action]");
    if (!el) return;
    var action = el.dataset.action;
    if (action === "track") {
      window.RedeStore.update(function (draft) {
        draft.applications[el.dataset.job] = draft.applications[el.dataset.job] || { status: "saved", followUp: "", note: "" };
        draft.applications[el.dataset.job].status = "saved";
      });
      render();
    } else if (action === "rate") {
      var stars = Number(el.dataset.stars);
      window.RedeStore.update(function (draft) {
        var current = draft.ratings[el.dataset.job] || { stars: 0, reason: "" };
        current.stars = stars;
        draft.ratings[el.dataset.job] = current;
      });
      render();
    } else if (action === "move-task") {
      window.RedeStore.update(function (draft) {
        var task = draft.tasks.filter(function (item) { return item.id === el.dataset.task; })[0];
        if (task) task.column = el.dataset.column;
      });
      render();
    } else if (action === "task-filter") {
      window.RedeStore.update(function (draft) { draft.taskCategory = el.dataset.category; });
      render();
    } else if (action === "cal-mode") {
      window.RedeStore.update(function (draft) { draft.calendar.mode = el.dataset.mode; });
      render();
    } else if (action === "cal-shift") {
      window.RedeStore.update(function (draft) {
        var parts = (draft.calendar.cursor || "2026-11-29").split("-");
        var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        var delta = Number(el.dataset.delta);
        if (draft.calendar.mode === "week") date.setDate(date.getDate() + delta * 7);
        else date.setMonth(date.getMonth() + delta);
        var min = new Date(2026, 10, 1);
        var max = new Date(2027, 0, 31);
        if (date < min) date = min;
        if (date > max) date = max;
        draft.calendar.cursor = isoFromDate(date);
      });
      render();
    } else if (action === "calendar-note") {
      window.RedeStore.update(function (draft) { draft.calendarNote = true; });
      render();
    } else if (action === "add-task") {
      window.RedeStore.update(function (draft) { draft.addTaskNote = true; });
      render();
    } else if (action === "add-habit") {
      window.RedeStore.update(function (draft) { draft.addHabitNote = true; });
      render();
    } else if (action === "add-source") {
      window.RedeStore.update(function (draft) { draft.sourceNote = true; });
      render();
    } else if (action === "export") {
      var blob = new Blob([JSON.stringify(window.RedeStore.exportPayload(), null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "rede-prototype-export.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } else if (action === "delete-ask") {
      window.RedeStore.update(function (draft) { draft.confirmDelete = true; });
      render();
    } else if (action === "delete-cancel") {
      window.RedeStore.update(function (draft) { draft.confirmDelete = false; });
      render();
    } else if (action === "delete-confirm") {
      window.RedeStore.reset();
      render();
    }
  });

  document.addEventListener("change", function (event) {
    var el = event.target;
    var action = el.dataset.action;
    if (action === "filter") {
      window.RedeStore.update(function (draft) { draft.opp[el.dataset.key] = el.value; });
      render();
    } else if (action === "habit") {
      var index = Number(el.dataset.day);
      window.RedeStore.update(function (draft) {
        var habit = draft.habits.filter(function (item) { return item.id === el.dataset.habit; })[0];
        if (habit) habit.days[index] = el.value;
      });
      render();
    } else if (action === "set-status") {
      window.RedeStore.update(function (draft) {
        if (!el.value || el.value === "untracked") {
          delete draft.applications[el.dataset.job];
        } else {
          var app = draft.applications[el.dataset.job] || { status: el.value, followUp: "", note: "" };
          app.status = el.value;
          draft.applications[el.dataset.job] = app;
        }
      });
      render();
    } else if (action === "set-followup") {
      window.RedeStore.update(function (draft) {
        var app = draft.applications[el.dataset.job] || { status: "saved", followUp: "", note: "" };
        app.followUp = el.value;
        draft.applications[el.dataset.job] = app;
      });
      render();
    } else if (action === "model") {
      window.RedeStore.update(function (draft) { draft.settings.model = el.value; });
    }
  });

  document.addEventListener("input", function (event) {
    var el = event.target;
    if (el.dataset.action === "filter" && el.dataset.key === "q") {
      window.RedeStore.update(function (draft) { draft.opp.q = el.value; });
      render();
    } else if (el.dataset.action === "rating-reason") {
      window.RedeStore.update(function (draft) {
        var current = draft.ratings[el.dataset.job] || { stars: 0, reason: "" };
        current.reason = el.value;
        draft.ratings[el.dataset.job] = current;
      });
    }
  });

  document.addEventListener("submit", function (event) {
    if (event.target.id !== "paste-form") return;
    event.preventDefault();
    var data = new FormData(event.target);
    var company = String(data.get("company") || "").trim();
    var title = String(data.get("title") || "").trim();
    var location = String(data.get("location") || "").trim();
    var jd = String(data.get("jd") || "").trim();
    if (!company || !title || !jd) {
      window.RedeStore.update(function (draft) {
        draft.pasteError = "Company, title, and description are required.";
        draft.pasteOpen = true;
      });
      render();
      return;
    }
    var id = "paste-" + Date.now();
    var job = {
      id: id,
      pasted: true,
      company: company,
      title: title,
      location: location || "Not stated",
      season: "Not stated",
      family: "Other",
      level: "unknown",
      levelLabel: "Level not checked",
      score: null,
      cardReason: "Not scored. No model is connected, so there is no guidance score.",
      eligibility: "needs-checking",
      eligibilityLabel: "Needs checking",
      deadline: null,
      deadlineNote: "No deadline was read from the paste. The listing stays visible. The text was not sent to a model.",
      stipend: "Not stated",
      applicant: { state: "unavailable", text: "Unavailable. A paste has no source metric. Not shown as zero." },
      source: "Pasted in this browser. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Not scored", text: "No ruleset compared years of experience with the profile." },
        { label: "Skill evidence", mark: "Not scored", text: "The description is stored as text. It was not compared with the profile." },
        { label: "Career direction", mark: "Not scored", text: "Direction was not judged." },
        { label: "Eligibility", mark: "Needs checking", text: "Pasted text is not treated as proof that you may apply. Graduation, location, and student rules still need a look." }
      ],
      gaps: [],
      gapsNote: "No per-job gap list. Scoring did not run.",
      jd: jd
    };
    window.RedeStore.update(function (draft) {
      draft.pastedJobs.unshift(job);
      draft.pasteError = "";
      draft.pasteOpen = false;
    });
    location.hash = "#/jobs/" + id;
  });

  document.addEventListener("toggle", function (event) {
    if (event.target.id === "paste-panel") {
      window.RedeStore.update(function (draft) { draft.pasteOpen = event.target.open; });
    }
  }, true);

  document.addEventListener("dragstart", function (event) {
    var card = event.target.closest("[data-task]");
    if (!card) return;
    event.dataTransfer.setData("text/plain", card.dataset.task);
    event.dataTransfer.effectAllowed = "move";
  });

  document.addEventListener("dragover", function (event) {
    if (event.target.closest("[data-column]")) event.preventDefault();
  });

  document.addEventListener("drop", function (event) {
    var column = event.target.closest("[data-column]");
    if (!column) return;
    event.preventDefault();
    var id = event.dataTransfer.getData("text/plain");
    if (!id) return;
    window.RedeStore.update(function (draft) {
      var task = draft.tasks.filter(function (item) { return item.id === id; })[0];
      if (task) task.column = column.dataset.column;
    });
    render();
  });

  window.addEventListener("hashchange", render);
  if (!location.hash) location.replace("#/today");
  render();
})();
