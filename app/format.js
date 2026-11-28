// HouseLedger formatting and totals: every number the site shows passes
// through here, so rupiah formatting and month arithmetic stay consistent.
(function () {
  'use strict';

  // "Rp 3.500.000" — Indonesian grouping with dots, no decimals.
  function rp(amount) {
    var sign = amount < 0 ? '-' : '';
    var digits = String(Math.round(Math.abs(amount)));
    var grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return sign + 'Rp ' + grouped;
  }

  // Short form for chart axes and tight cards: "Rp 3,5 jt" (jt = juta/million).
  function rpShort(amount) {
    if (Math.abs(amount) >= 1000000) {
      var v = amount / 1000000;
      var s = (Math.round(v * 10) / 10).toString().replace('.', ',');
      return 'Rp ' + s + ' jt';
    }
    return rp(amount);
  }

  function pct(part, whole) {
    if (!whole) return 0;
    return Math.round((part / whole) * 1000) / 10;
  }

  function sum(rows, field) {
    return rows.reduce(function (total, row) { return total + (row[field] || 0); }, 0);
  }

  // All the totals a month page needs, derived from the raw rows in data.js.
  function monthTotals(month) {
    var income = sum(month.income, 'amount');
    var planned = sum(month.categories, 'planned');
    var actual = sum(month.categories, 'actual');
    var groups = {};
    month.categories.forEach(function (c) {
      if (!groups[c.group]) groups[c.group] = { planned: 0, actual: 0 };
      groups[c.group].planned += c.planned;
      groups[c.group].actual += c.actual;
    });
    return {
      income: income,
      planned: planned,
      actual: actual,
      unallocated: income - planned,
      leftToSpend: income - actual,
      savingsRate: pct(groups.Savings ? groups.Savings.actual : 0, income),
      groups: groups,
    };
  }

  function categoryState(cat) {
    if (cat.actual === 0 && cat.planned > 0) return { key: 'not-started', label: 'Not started' };
    if (cat.actual > cat.planned) return { key: 'over', label: 'Over budget' };
    if (cat.actual >= cat.planned * 0.9) return { key: 'close', label: 'Nearly used up' };
    return { key: 'ok', label: 'On track' };
  }

  window.HB_FMT = {
    rp: rp,
    rpShort: rpShort,
    pct: pct,
    sum: sum,
    monthTotals: monthTotals,
    categoryState: categoryState,
  };
})();
