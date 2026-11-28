// HouseLedger views: one render function per page, all reading the same
// data through format.js so every page agrees. Interactive controls keep
// their changes in HB_STATE (added expenses, goal contributions, paid
// bills) and re-render the current page, so every button does what it says.
(function () {
  'use strict';
  var D = window.HB_DATA;
  var F = window.HB_FMT;
  var C = window.HB_CHARTS;

  var state = {
    month: '2026-11',
    added: {},      // category id -> extra actual spending added on the Budget page
    addedTx: [],    // transactions created by the add-expense form, newest first
    goalAdded: {},  // goal id -> extra contributions added on the Goals page
    billPaid: {},   // bill index -> paid flag once the reader toggles it
  };
  window.HB_STATE = state;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function month() { return D.months[state.month]; }

  // Categories with the reader's added expenses folded into actuals.
  function categories() {
    return month().categories.map(function (c) {
      var extra = state.added[c.id] || 0;
      if (!extra) return c;
      var copy = Object.assign({}, c);
      copy.actual = c.actual + extra;
      return copy;
    });
  }

  function totals() {
    var m = Object.assign({}, month(), { categories: categories() });
    return F.monthTotals(m);
  }

  function bar(pctUsed, stateKey) {
    var w = Math.min(100, Math.max(0, pctUsed));
    return '<div class="bar bar-' + stateKey + '"><span style="width:' + w + '%"></span></div>';
  }

  function monthSwitcher(id) {
    var opts = Object.keys(D.months).map(function (key) {
      var sel = key === state.month ? ' selected' : '';
      return '<option value="' + key + '"' + sel + '>' + D.months[key].label + '</option>';
    }).join('');
    return '<label class="switcher">Month <select id="' + id + '" data-action="month">' + opts + '</select></label>';
  }

  // ---------------- Dashboard ----------------

  function viewDashboard() {
    var m = month(), t = totals(), cats = categories();
    var byUse = cats.slice().sort(function (a, b) {
      return (b.planned ? b.actual / b.planned : 0) - (a.planned ? a.actual / a.planned : 0);
    }).slice(0, 6);
    var healthRows = byUse.map(function (c) {
      var st = F.categoryState(c), used = F.pct(c.actual, c.planned);
      return '<li><div class="row-between"><span>' + esc(c.name) + '</span><span class="muted">' + F.rp(c.actual) + ' of ' + F.rp(c.planned) + '</span></div>'
        + bar(used, st.key)
        + '<div class="row-between small"><span class="tag tag-' + st.key + '">' + st.label + '</span><span class="muted">' + used + '% used</span></div></li>';
    }).join('');
    var unpaid = D.bills.map(function (b, i) { return { b: b, i: i }; })
      .filter(function (x) { return !billIsPaid(x.i); }).slice(0, 3);
    var billRows = unpaid.map(function (x) {
      return '<li><div class="row-between"><span>' + esc(x.b.name) + '</span><strong>' + F.rp(x.b.amount) + '</strong></div><div class="small muted">Due ' + esc(x.b.due) + ' · ' + esc(x.b.note) + '</div></li>';
    }).join('');
    var tx = state.addedTx.concat(m.transactions).slice(0, 5).map(function (row) {
      return '<li><div class="row-between"><span>' + esc(row.name) + '</span><span class="' + (row.amount < 0 ? 'neg' : 'pos') + '">' + (row.amount < 0 ? '−' : '+') + F.rp(Math.abs(row.amount)) + '</span></div><div class="small muted">' + esc(row.date) + ' · ' + esc(row.category) + '</div></li>';
    }).join('');
    var goalCards = D.goals.slice(0, 2).map(function (g) { return goalCard(g, true); }).join('');
    return ''
      + '<section class="hero"><div><h2>' + esc(m.label) + ' at a glance</h2>'
      + '<p>' + esc(D.household.name) + ' · ' + esc(D.household.place) + '<br>' + esc(D.household.members) + '. ' + esc(m.status) + '.</p></div>'
      + monthSwitcher('month-select') + '</section>'
      + '<section class="cards">'
      + statCard('Income received', F.rp(t.income), 'Three income sources, all in by 18 Nov')
      + statCard('Spent so far', F.rp(t.actual), F.pct(t.actual, t.income) + '% of income · plan was ' + F.rp(t.planned))
      + statCard('Left to spend', F.rp(t.leftToSpend), 'Includes ' + F.rp(t.unallocated) + ' not yet allocated to any category')
      + statCard('Saved this month', F.rp(t.groups.Savings ? t.groups.Savings.actual : 0), 'Savings rate ' + t.savingsRate + '% of income')
      + '</section>'
      + '<section class="panel story"><h3>The story of this month</h3>'
      + '<p>November had one surprise and one save. The surprise: <strong>shopping ran Rp 112.400 over plan</strong>, almost all of it one pair of school shoes for Nadia that could not wait for a sale. The save: Sari\'s online shop paid out Rp 1.350.000, half again its usual month, and the extra went where the family rule sends windfalls — the buffer swallowed the shoes, groceries stayed Rp 352.500 under plan, and no savings transfer was touched. October\'s lesson is still on the fridge: eating out crept 20% over plan during the birthday weeks, which is why December\'s eating-out envelope is written down before the month begins, not after.</p></section>'
      + '<section class="grid-2"><div class="panel"><h3>Budget health — closest to the line</h3><ul class="clean">' + healthRows + '</ul>'
      + '<p><a href="#/budget">Open the full budget planner →</a></p></div>'
      + '<div class="panel center"><h3>Where the money went</h3>' + C.groupDonut(t.groups, t.actual)
      + '<p class="chart-legend">' + legend(t.groups) + '</p>'
      + '<p><a href="#/insights">See the six-month picture →</a></p></div></section>'
      + '<section class="grid-2"><div class="panel"><h3>Bills still to pay</h3><ul class="clean">' + billRows + '</ul>'
      + '<p><a href="#/bills">All bills and due dates →</a></p></div>'
      + '<div class="panel"><h3>Recent activity</h3><ul class="clean">' + tx + '</ul></div></section>'
      + '<section class="panel"><h3>Savings goals</h3><div class="grid-2">' + goalCards + '</div>'
      + '<p><a href="#/goals">All four goals →</a></p></section>';
  }

  function legend(groups) {
    return ['Needs', 'Wants', 'Savings'].map(function (g) {
      var v = groups[g] ? groups[g].actual : 0;
      var color = g === 'Needs' ? C.COLORS.needs : g === 'Wants' ? C.COLORS.wants : C.COLORS.savings;
      return '<span class="swatch" style="background:' + color + '"></span> ' + g + ' ' + F.rpShort(v);
    }).join('&nbsp;&nbsp;');
  }

  function statCard(label, value, sub) {
    return '<div class="card"><div class="card-label">' + label + '</div><div class="card-value">' + value + '</div><div class="small muted">' + sub + '</div></div>';
  }

  // ---------------- Budget planner ----------------

  function viewBudget() {
    var m = month(), t = totals(), cats = categories();
    var groups = ['Needs', 'Wants', 'Savings'].map(function (g) {
      var rows = cats.filter(function (c) { return c.group === g; }).map(function (c) {
        var st = F.categoryState(c), used = F.pct(c.actual, c.planned);
        var left = c.planned - c.actual;
        return '<tr><td>' + esc(c.name) + '<div class="small"><span class="tag tag-' + st.key + '">' + st.label + '</span></div></td>'
          + '<td class="num">' + F.rp(c.planned) + '</td><td class="num">' + F.rp(c.actual) + '</td>'
          + '<td class="num ' + (left < 0 ? 'neg' : '') + '">' + F.rp(left) + '</td>'
          + '<td class="barcell">' + bar(used, st.key) + '<span class="small muted">' + used + '%</span></td></tr>';
      }).join('');
      var gt = t.groups[g] || { planned: 0, actual: 0 };
      return '<h3>' + g + ' — ' + F.rp(gt.actual) + ' of ' + F.rp(gt.planned) + ' planned</h3>'
        + '<div class="tablewrap"><table><thead><tr><th>Category</th><th class="num">Planned</th><th class="num">Actual</th><th class="num">Left</th><th>Used</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }).join('');
    var catOptions = cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    var tx = state.addedTx.concat(m.transactions).map(function (row) {
      return '<li><div class="row-between"><span>' + esc(row.name) + '</span><span class="' + (row.amount < 0 ? 'neg' : 'pos') + '">' + (row.amount < 0 ? '−' : '+') + F.rp(Math.abs(row.amount)) + '</span></div><div class="small muted">' + esc(row.date) + ' · ' + esc(row.category) + '</div></li>';
    }).join('');
    return '<section class="hero"><div><h2>Budget planner — ' + esc(m.label) + '</h2>'
      + '<p>Planned ' + F.rp(t.planned) + ' against income of ' + F.rp(t.income) + '. '
      + (t.unallocated > 0 ? '<strong>' + F.rp(t.unallocated) + ' is not allocated yet</strong> — the family rule is to give it a job (extra savings) before the month ends.' : 'Every rupiah of income has a job.')
      + '</p></div>' + monthSwitcher('month-select') + '</section>'
      + groups
      + '<section class="panel"><h3>Add an expense</h3>'
      + '<form id="add-expense" class="form-row">'
      + '<label>Category <select name="category">' + catOptions + '</select></label>'
      + '<label>Amount (Rp) <input name="amount" type="number" min="1000" step="500" required placeholder="50000"></label>'
      + '<label>Note <input name="note" type="text" maxlength="60" placeholder="What was it for?"></label>'
      + '<button type="submit">Add expense</button></form>'
      + '<p class="small muted">Adding an expense updates the table above, the dashboard totals and the recent activity list straight away.</p></section>'
      + '<section class="panel"><h3>Transactions — ' + esc(m.label) + '</h3>'
      + (tx ? '<ul class="clean">' + tx + '</ul>' : '<p class="muted">No transactions recorded for this month yet. December is planned only — its first entries will appear here.</p>')
      + '</section>';
  }

  // ---------------- Bills ----------------

  function billIsPaid(i) {
    if (Object.prototype.hasOwnProperty.call(state.billPaid, i)) return state.billPaid[i];
    return D.bills[i].paid;
  }

  function viewBills() {
    var dueTotal = 0, paidCount = 0;
    var rows = D.bills.map(function (b, i) {
      var paid = billIsPaid(i);
      if (paid) paidCount++; else dueTotal += b.amount;
      return '<li class="bill"><label class="bill-check"><input type="checkbox" data-action="bill" data-index="' + i + '"' + (paid ? ' checked' : '') + '> <span>' + (paid ? 'Paid' : 'Mark as paid') + '</span></label>'
        + '<div class="bill-main"><div class="row-between"><strong>' + esc(b.name) + '</strong><span>' + F.rp(b.amount) + '</span></div>'
        + '<div class="small muted">Due ' + esc(b.due) + ' · ' + esc(b.note) + '</div></div></li>';
    }).join('');
    return '<section class="hero"><div><h2>Bills &amp; due dates</h2>'
      + '<p>' + paidCount + ' of ' + D.bills.length + ' November bills are paid. <strong>' + F.rp(dueTotal) + ' is still due</strong>, and the internet bill lands this weekend — it is the one to pay first.</p></div></section>'
      + '<section class="panel"><ul class="clean bills">' + rows + '</ul>'
      + '<p class="small muted">Ticking a bill updates this page and the dashboard. Rent is always paid on the 1st by standing transfer; the PLN token is bought before the meter alarm sounds.</p></section>'
      + '<section class="panel"><h3>How this household keeps bills boring</h3>'
      + '<p>Every bill is listed the day it is known, not the day it arrives. Auto-debit covers BPJS and the phone lines; rent and school fees go by scheduled transfer; the two manual bills — internet and water — are paid in the same week as the market run, so there is one money errand a week, not five.</p></section>';
  }

  // ---------------- Goals ----------------

  function goalCard(g, compact) {
    var added = state.goalAdded[g.id] || 0;
    var saved = g.saved + added;
    var pctDone = F.pct(saved, g.target);
    var monthsLeft = Math.max(0, Math.ceil((g.target - saved) / g.monthly));
    return '<div class="goal"><div class="row-between"><strong>' + esc(g.name) + '</strong><span class="tag tag-ok">' + pctDone + '%</span></div>'
      + bar(pctDone, 'ok')
      + '<div class="row-between small"><span>' + F.rp(saved) + ' saved</span><span class="muted">target ' + F.rp(g.target) + '</span></div>'
      + (compact ? '' : '<p class="small">' + esc(g.note) + '</p><p class="small muted">' + esc(g.due) + '</p>')
      + '<div class="row-between small"><span class="muted">' + F.rp(g.monthly) + ' a month · about ' + monthsLeft + ' months to go</span>'
      + '<button type="button" data-action="contribute" data-goal="' + g.id + '">Add Rp 250.000</button></div></div>';
  }

  function viewGoals() {
    var cards = D.goals.map(function (g) { return goalCard(g, false); }).join('');
    var totalSaved = D.goals.reduce(function (s, g) { return s + g.saved + (state.goalAdded[g.id] || 0); }, 0);
    var totalTarget = D.goals.reduce(function (s, g) { return s + g.target; }, 0);
    return '<section class="hero"><div><h2>Savings goals</h2>'
      + '<p>' + F.rp(totalSaved) + ' saved across four goals, against ' + F.rp(totalTarget) + ' of targets. Goals are funded by standing transfers on the 12th, the day after both salaries land — saving is a bill this household pays itself.</p></div></section>'
      + '<section class="grid-2">' + cards + '</section>'
      + '<section class="panel"><h3>The rules the Hartonos save by</h3>'
      + '<p>1. The emergency fund fills first and is never spent on a sale, a holiday or a gadget. 2. A goal is bought only when its fund reaches the target — no installments, no pay-later. 3. A windfall (like a good online-shop month) is split the day it arrives: half to the emergency fund, half shared between the other goals. 4. Every goal has a date and a reason written on this page; a goal without a reason gets dropped at the yearly review, not quietly starved.</p></section>';
  }

  // ---------------- Insights ----------------

  function viewInsights() {
    var m = month(), t = totals();
    var needsShare = F.pct(t.groups.Needs ? t.groups.Needs.planned : 0, t.income);
    var wantsShare = F.pct(t.groups.Wants ? t.groups.Wants.planned : 0, t.income);
    var saveShare = F.pct(t.groups.Savings ? t.groups.Savings.planned : 0, t.income);
    var cats = categories();
    var over = cats.filter(function (c) { return c.actual > c.planned; });
    var under = cats.filter(function (c) { return c.planned - c.actual >= 300000 && c.actual > 0; })
      .sort(function (a, b) { return (b.planned - b.actual) - (a.planned - a.actual); }).slice(0, 3);
    var overRows = over.map(function (c) {
      return '<li><strong>' + esc(c.name) + '</strong> is ' + F.rp(c.actual - c.planned) + ' over its ' + F.rp(c.planned) + ' plan — mostly one purchase of school shoes (' + F.rp(349000) + '). It is covered by the buffer, so nothing else has to shrink.</li>';
    }).join('');
    var underRows = under.map(function (c) {
      return '<li><strong>' + esc(c.name) + '</strong> has ' + F.rp(c.planned - c.actual) + ' left of its plan.</li>';
    }).join('');
    return '<section class="hero"><div><h2>Insights — the six-month picture</h2>'
      + '<p>Spending peaked in October (school term costs) and November is tracking lower, even with one category over budget. The savings transfers have not been missed once in six months.</p></div></section>'
      + '<section class="panel"><h3>Income vs spending</h3>' + C.trendChart(D.trend) + '</section>'
      + '<section class="grid-2"><div class="panel"><h3>The 50 / 30 / 20 check — November plan</h3>'
      + '<table><tbody>'
      + '<tr><td>Needs</td><td class="num">' + needsShare + '%</td><td class="muted">guide: about 50%</td></tr>'
      + '<tr><td>Wants</td><td class="num">' + wantsShare + '%</td><td class="muted">guide: about 30%</td></tr>'
      + '<tr><td>Savings</td><td class="num">' + saveShare + '%</td><td class="muted">guide: about 20%</td></tr>'
      + '</tbody></table>'
      + '<p class="small">Rent in the Depok–Jakarta corridor keeps needs above the textbook 50%. The household answers that by holding wants near 11% instead of 30% — the rule is a compass, not a verdict.</p></div>'
      + '<div class="panel"><h3>What November is telling us</h3>'
      + '<ul>' + overRows + underRows + '</ul>'
      + '<p class="small">Three moves for December, already in its plan: groceries rise to ' + F.rp(3400000) + ' for the holiday month, the holiday fund steps up to ' + F.rp(800000) + ', and shopping gets a hard ' + F.rp(900000) + ' envelope that includes gifts — once it is gone, it is gone.</p></div></section>';
  }

  // ---------------- About ----------------

  function viewAbout() {
    return '<section class="hero"><div><h2>About the Hartonos — and how they budget</h2>'
      + '<p>Bima (36) coordinates logistics for a distribution company; Sari (34) teaches part-time and runs a small online shop from the kitchen table. Nadia is 9, Rizky is 6. They rent a two-bedroom house in Depok and commute into Jakarta. Two salaries and one side income: ' + F.rp(18750000) + ' in a good month, less when the shop is quiet.</p></div></section>'
      + '<section class="grid-2"><div class="panel"><h3>The method: pay yourself first, on paper</h3>'
      + '<p>The Hartonos run a simple envelope budget with one twist: savings are treated as bills. On the 12th, the day after both salaries land, standing transfers pay the emergency fund, the education fund and the holiday fund before any spending money is touched. What is left is divided into the envelopes on the planner page — these days they live in one spreadsheet and this site, not in paper envelopes.</p>'
      + '<p>Two habits keep it working. Every bill is written down the day it is known, not the day it arrives. And the last Sunday of the month is a 20-minute money meeting: last month\'s misses, next month\'s plan, one decision each. October\'s decision was December\'s eating-out envelope; November\'s was sending the shop\'s extra payout to the buffer instead of upgrading a phone.</p></div>'
      + '<div class="panel"><h3>Start this at your own kitchen table</h3>'
      + '<p>1. Write down every income, exactly when it lands. 2. List the bills you already know for the next 3 months — rent, school, insurance, subscriptions. 3. Give savings a transfer date, like a bill. 4. Split what is left into a handful of envelopes you can name. 5. Meet once a month, briefly, and write the one decision down. The Hartonos\' first budget in 2021 had nine categories and lasted eleven days; this one has seventeen and has run for five years. Start smaller than you think.</p>'
      + '<p class="small muted">A note on the figures: HouseLedger is an illustrative case study. The Hartonos are a composite family and every number is a realistic example built from typical Depok–Jakarta costs — not a real household\'s private records.</p></div></section>';
  }

  window.HB_VIEWS = {
    dashboard: viewDashboard,
    budget: viewBudget,
    bills: viewBills,
    goals: viewGoals,
    insights: viewInsights,
    about: viewAbout,
    billIsPaid: billIsPaid,
  };
})();
