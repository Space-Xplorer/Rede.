(function () {
  var KEY = "rede-prototype-v1";
  var memoryOnly = false;

  function fresh() {
    var seed = window.RedeData.seed;
    return {
      version: 1,
      applications: structuredClone(seed.applications),
      ratings: {},
      tasks: structuredClone(seed.tasks),
      habits: structuredClone(seed.habits),
      pastedJobs: [],
      settings: { model: "unset" },
      calendar: { mode: "month", cursor: "2026-11-29" },
      opp: { q: "", family: "all", eligibility: "all", stage: "all" },
      taskCategory: "all",
      pasteError: "",
      confirmDelete: false,
      sourceNote: false,
      calendarNote: false,
      addTaskNote: false,
      addHabitNote: false
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return fresh();
      var base = fresh();
      Object.keys(base).forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(parsed, key)) base[key] = parsed[key];
      });
      base.version = 1;
      return base;
    } catch (err) {
      memoryOnly = true;
      return fresh();
    }
  }

  var state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      memoryOnly = true;
    }
  }

  function update(fn) {
    fn(state);
    save();
  }

  function reset() {
    state = fresh();
    save();
  }

  function exportPayload() {
    return {
      prototype: "rede",
      version: 1,
      notice: "Browser export from the local prototype. Not a backup service.",
      exportedAt: new Date().toISOString(),
      state: state
    };
  }

  window.RedeStore = {
    key: KEY,
    get: function () { return state; },
    update: update,
    reset: reset,
    exportPayload: exportPayload,
    memoryOnly: function () { return memoryOnly; }
  };
})();
