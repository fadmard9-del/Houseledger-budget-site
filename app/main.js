// HouseLedger routing and events: hash routes pick the view, one delegated
// listener handles every control (month switcher, bill checkboxes, goal
// contributions, the add-expense form), and each change re-renders the
// current page from the same state the views read.
(function () {
  'use strict';
  var V = window.HB_VIEWS;
  var S = window.HB_STATE;
  var app = document.getElementById('app');

  var ROUTES = {
    '': 'dashboard',
    '/': 'dashboard',
    '/budget': 'budget',
    '/bills': 'bills',
    '/goals': 'goals',
    '/insights': 'insights',
    '/about': 'about',
  };

  function currentRoute() {
    var hash = window.location.hash.replace(/^#/, '');
    return ROUTES[hash] || 'dashboard';
  }

  function render() {
    var route = currentRoute();
    app.innerHTML = V[route]();
    var links = document.querySelectorAll('.site-nav a');
    links.forEach(function (a) {
      if (a.getAttribute('data-route') === route) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.getAttribute('data-action') === 'month') {
      S.month = el.value;
      render();
    }
    if (el.getAttribute('data-action') === 'bill') {
      S.billPaid[Number(el.getAttribute('data-index'))] = el.checked;
      render();
    }
  });

  document.addEventListener('click', function (ev) {
    var el = ev.target;
    if (el.getAttribute('data-action') === 'contribute') {
      var id = el.getAttribute('data-goal');
      S.goalAdded[id] = (S.goalAdded[id] || 0) + 250000;
      render();
    }
  });

  document.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'add-expense') return;
    ev.preventDefault();
    var form = ev.target;
    var catId = form.elements.category.value;
    var amount = Math.round(Number(form.elements.amount.value));
    var note = form.elements.note.value.trim();
    if (!catId || !(amount > 0)) return;
    var cat = window.HB_DATA.months[S.month].categories.find(function (c) { return c.id === catId; });
    S.added[catId] = (S.added[catId] || 0) + amount;
    S.addedTx.unshift({
      date: window.HB_DATA.months[S.month].label.replace(' 2026', '').slice(0, 3) + ' · new',
      name: note || 'Expense added on the planner',
      category: cat ? cat.name : catId,
      amount: -amount,
    });
    render();
  });

  window.addEventListener('hashchange', render);
  render();
})();
