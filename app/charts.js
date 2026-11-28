// HouseLedger charts: hand-drawn SVG, no library. Two charts only —
// a grouped bar chart for the six-month trend and a donut for one month's
// spending by group — each built as a string the views drop into the page.
(function () {
  'use strict';
  var F = window.HB_FMT;

  var COLORS = {
    needs: '#256d4a',
    wants: '#d97b29',
    savings: '#2f5d8a',
    income: '#9db8a4',
    spent: '#256d4a',
    grid: '#e3e0d8',
    ink: '#5a564d',
  };

  // Grouped bars: income (pale) vs spent (green) per month, with a value
  // label over each spent bar so the chart reads without hovering.
  function trendChart(trend) {
    var w = 680, h = 300, padL = 8, padB = 28, padT = 22;
    var max = 0;
    trend.forEach(function (t) { max = Math.max(max, t.income, t.spent); });
    max = Math.ceil(max / 5000000) * 5000000;
    var innerW = w - padL * 2, innerH = h - padB - padT;
    var slot = innerW / trend.length;
    var barW = Math.min(34, slot / 3);
    var parts = [];
    parts.push('<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Income and spending for the last six months" class="chart">');
    for (var g = 0; g <= 4; g++) {
      var gy = padT + innerH - (innerH * g / 4);
      parts.push('<line x1="' + padL + '" y1="' + gy + '" x2="' + (w - padL) + '" y2="' + gy + '" stroke="' + COLORS.grid + '" stroke-width="1"/>');
    }
    trend.forEach(function (t, i) {
      var cx = padL + slot * i + slot / 2;
      var ih = innerH * t.income / max, sh = innerH * t.spent / max;
      var base = padT + innerH;
      parts.push('<rect x="' + (cx - barW - 3) + '" y="' + (base - ih) + '" width="' + barW + '" height="' + ih + '" rx="4" fill="' + COLORS.income + '"/>');
      parts.push('<rect x="' + (cx + 3) + '" y="' + (base - sh) + '" width="' + barW + '" height="' + sh + '" rx="4" fill="' + COLORS.spent + '"/>');
      parts.push('<text x="' + (cx + 3 + barW / 2) + '" y="' + (base - sh - 6) + '" text-anchor="middle" class="chart-value">' + F.rpShort(t.spent) + '</text>');
      parts.push('<text x="' + cx + '" y="' + (base + 18) + '" text-anchor="middle" class="chart-axis">' + t.month + '</text>');
    });
    // Gridline values are drawn last, with a paper halo, so the first month's
    // bars can never paint over them.
    for (var g2 = 0; g2 <= 4; g2++) {
      var gy2 = padT + innerH - (innerH * g2 / 4);
      parts.push('<text x="' + padL + '" y="' + (gy2 - 4) + '" class="chart-axis chart-gridlabel">' + F.rpShort(max * g2 / 4) + '</text>');
    }
    parts.push('</svg>');
    parts.push('<p class="chart-legend"><span class="swatch" style="background:' + COLORS.income + '"></span> Income&nbsp;&nbsp;<span class="swatch" style="background:' + COLORS.spent + '"></span> Spent (labelled)</p>');
    return parts.join('');
  }

  // Donut of one month's actual spending by group, with the month's total
  // in the hole. Segments are stroke-dasharray arcs on one circle.
  function groupDonut(groups, total) {
    var order = [
      { key: 'Needs', color: COLORS.needs },
      { key: 'Wants', color: COLORS.wants },
      { key: 'Savings', color: COLORS.savings },
    ];
    var r = 74, c = 2 * Math.PI * r, offset = 0;
    var parts = [];
    parts.push('<svg viewBox="0 0 200 200" role="img" aria-label="Spending by group" class="donut">');
    parts.push('<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="#efece4" stroke-width="30"/>');
    order.forEach(function (seg) {
      var value = groups[seg.key] ? groups[seg.key].actual : 0;
      if (!value || !total) return;
      var frac = value / total;
      parts.push('<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="' + seg.color + '" stroke-width="30" stroke-dasharray="' + (frac * c) + ' ' + c + '" stroke-dashoffset="' + (-offset * c) + '" transform="rotate(-90 100 100)"/>');
      offset += frac;
    });
    parts.push('<text x="100" y="96" text-anchor="middle" class="donut-total">' + F.rpShort(total) + '</text>');
    parts.push('<text x="100" y="116" text-anchor="middle" class="chart-axis">spent so far</text>');
    parts.push('</svg>');
    return parts.join('');
  }

  window.HB_CHARTS = { trendChart: trendChart, groupDonut: groupDonut, COLORS: COLORS };
})();
