// Donor wall on the home page.
//
// Names come from a Google Sheet that Zapier fills from Stripe (one row per
// completed checkout). The sheet is published to the web as CSV, and this file
// reads it. Columns, found by their header names, in any order:
//   Date | Public name | Type | Show | Display as
// - Every row is shown unless "Show" says No (manual exclusion).
// - "Display as" replaces the public name when filled in (manual edit).
// - Blank names and "Anonymous", "N/A" and the like are counted, not shown.
// - Type containing "sub" or "month" marks a monthly donor.
// While DONORS_CSV is empty, or the sheet can't be read, the section stays hidden.
(function () {
  // File > Share > Publish to web > (the public tab) > Comma-separated values (.csv)
  var DONORS_CSV = "";
  // Names shown before "Show all names": fewer on phones, where names stack.
  var FIRST_BATCH = window.matchMedia && window.matchMedia("(max-width: 600px)").matches ? 20 : 60;
  var REFRESH_MS = 5 * 60 * 1000; // Google refreshes published sheets about every 5 minutes

  var section = document.querySelector("[data-donors]");
  if (!section || !DONORS_CSV) return;

  var list = section.querySelector("[data-donor-list]");
  var summary = section.querySelector("[data-donor-summary]");
  var anonLine = section.querySelector("[data-donor-anon]");
  var empty = section.querySelector("[data-donor-empty]");
  var more = section.querySelector("[data-donor-more]");
  var legend = section.querySelector("[data-donor-legend]");
  var showAll = false;

  var ANON = /^(anon(ymous)?|n\/?a|none|no|no name|private|-+|\.+|x|prefer not.*|do not (show|list).*|don'?t (show|list).*)$/i;
  var HIDE = /^(no|n|false|0|hide|hidden|remove)$/i;

  // Small CSV parser: quoted fields, commas and line breaks inside quotes.
  function parseCSV(text) {
    var rows = [], row = [], field = "", i = 0, q = false;
    for (; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
        } else field += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += ch;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function donorsFrom(rows) {
    if (!rows.length) return null;
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function col(re) { for (var c = 0; c < head.length; c++) if (re.test(head[c])) return c; return -1; }
    var cName = col(/public name|^name/), cDisplay = col(/display/), cShow = col(/^show|^visible/),
        cType = col(/type|frequency|mode/), cDate = col(/date|created|time/);
    if (cName === -1 && cDisplay === -1) return null;

    var byName = {}, named = [], anon = 0, monthly = 0, total = 0;
    rows.slice(1).forEach(function (r, idx) {
      function v(c) { return c === -1 ? "" : String(r[c] || "").trim(); }
      if (!r.join("").trim()) return;               // empty line
      if (HIDE.test(v(cShow))) return;              // excluded by hand
      var isMonthly = /sub|month/i.test(v(cType));
      var name = (v(cDisplay) || v(cName)).replace(/\s+/g, " ");
      total++;
      if (isMonthly) monthly++;
      if (!name || ANON.test(name)) { anon++; return; }
      var key = name.toLowerCase();
      var when = Date.parse(v(cDate)) || idx;       // fall back to sheet order
      if (byName[key]) {                            // same family gave twice: list once
        byName[key].monthly = byName[key].monthly || isMonthly;
        byName[key].when = Math.max(byName[key].when, when);
        return;
      }
      byName[key] = { name: name, monthly: isMonthly, when: when };
      named.push(byName[key]);
    });
    named.sort(function (a, b) { return b.when - a.when; }); // newest first
    return { named: named, anon: anon, monthly: monthly, total: total };
  }

  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

  function render(d) {
    section.hidden = false;
    if (!d.total) {
      summary.textContent = "";
      list.textContent = "";
      anonLine.hidden = true;
      more.hidden = true;
      legend.hidden = true;
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    legend.hidden = false;
    summary.textContent = plural(d.total, "family has", "families and friends have") + " given so far" +
      (d.monthly ? ", " + (d.monthly === d.total && d.total > 1 ? "all" : d.monthly) + " of them every month." : ".");
    if (d.total === 1) summary.textContent = "The first gift is in. Thank you!";

    var shown = showAll ? d.named : d.named.slice(0, FIRST_BATCH);
    list.textContent = "";
    shown.forEach(function (p, i) {
      var li = document.createElement("li");
      li.textContent = p.name;
      li.style.setProperty("--i", Math.min(i, 30));
      if (p.monthly) { li.className = "monthly"; li.title = "Gives monthly"; }
      list.appendChild(li);
    });

    anonLine.hidden = !d.anon;
    anonLine.textContent = d.anon ? (d.named.length ? "and " : "") + plural(d.anon, "donor", "donors") + " who gave anonymously" : "";

    more.hidden = showAll || d.named.length <= FIRST_BATCH;
    more.textContent = "Show all " + d.named.length + " names";
  }

  var last = null;
  function load() {
    fetch(DONORS_CSV, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) {
        var d = donorsFrom(parseCSV(t));
        if (!d) return;
        last = d;
        render(d);
      })
      .catch(function () { /* keep whatever is showing; hidden if nothing loaded */ });
  }

  more.addEventListener("click", function () { showAll = true; if (last) render(last); });
  load();
  setInterval(load, REFRESH_MS);
})();
