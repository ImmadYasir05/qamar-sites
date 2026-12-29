/* Guided coaching application: one question per screen */
(function () {
  'use strict';
  var U = window.EVLV_UTIL, $ = U.$, $$ = U.$$;
  var form = $('form[name="evlv-coaching-application"]');
  if (!form) return;
  var screens = $$('.q-screen[data-step]', form).filter(function (s) { return s.getAttribute('data-step') !== 'intro'; });
  var intro = $('.q-intro', form);
  var nav = $('[data-apply-nav]', form);
  var next = $('[data-next]', form), prev = $('[data-prev]', form);
  var label = $('[data-step-label]'), bar = $('.apply-progress'), fill = $('.apply-progress i');
  var total = screens.length; // questions + details + review
  var idx = -1;
  var fromReview = false;
  var reviewIdx = total - 1, detailsIdx = total - 2;

  // Preselect from ?type=
  var map = { online: 'Online coaching', pt: 'Face to face training', classes: 'Group classes', challenge: 'Fitness challenge' };
  var qp = new URLSearchParams(location.search).get('type');
  if (qp && map[qp]) { var r = $('input[name="type"][value="' + map[qp] + '"]', form); if (r) r.checked = true; }

  function answer(s) {
    var kind = s.getAttribute('data-kind'), name = s.getAttribute('data-name');
    if (kind === 'radio') { var c = $('input[name="' + name + '"]:checked', s); return c ? c.value : ''; }
    if (kind === 'checkbox') return $$('input[data-group="' + name + '"]:checked', s).map(function (c) { return c.value; }).join(', ');
    return '';
  }
  function show(i, dir) {
    if (idx === -1 && intro) intro.classList.remove('active');
    screens.forEach(function (s, j) { s.classList.toggle('active', j === i); s.classList.toggle('back', dir < 0); });
    idx = i;
    nav.hidden = false;
    var pct = Math.round((i / (total - 1)) * 100);
    fill.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', pct);
    label.textContent = i === reviewIdx ? 'Review' : 'Question ' + (i + 1) + ' of ' + (total - 1);
    $('.btn-label', next).textContent = i === reviewIdx ? 'Send application' : i === detailsIdx ? 'Review answers' : 'Continue';
    if (i === reviewIdx) buildReview();
    var title = $('legend, .q-title', screens[i]);
    if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0, behavior: 'auto' });
    try { sessionStorage.setItem('evlv-apply-step', i); } catch (e) {}
  }
  function validate(i) {
    var s = screens[i], err = $('[data-err]', s);
    if (i < detailsIdx) {
      var ok = !!answer(s);
      if (err) err.textContent = ok ? '' : 'Please choose an answer to continue.';
      return ok;
    }
    if (i === detailsIdx) {
      var good = true;
      var phoneNeeded = /Phone|Text/.test(answer(screens[7]) || '');
      var phone = $('#a-phone');
      phone.required = phoneNeeded;
      $('[data-phone-opt]').textContent = phoneNeeded ? '(needed for calls and texts)' : '(optional)';
      $$('input[required], textarea[required]', s).forEach(function (f) {
        var v = f.type === 'checkbox' ? f.checked : f.value.trim() !== '';
        if (v && f.type === 'email') v = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim());
        if (v && f.type === 'tel') v = /^[0-9 +()]{8,}$/.test(f.value.trim());
        f.setAttribute('aria-invalid', !v);
        var e = document.getElementById(f.id + '-err');
        if (e) e.textContent = v ? '' : f.getAttribute('data-err');
        if (!v && good) { f.focus(); good = false; }
      });
      return good;
    }
    return true;
  }
  function buildReview() {
    var dl = $('[data-review]');
    var rows = screens.slice(0, detailsIdx).map(function (s, i) {
      return [$('legend', s).textContent, answer(s) || 'No answer', i];
    });
    var name = ($('#a-first').value + ' ' + $('#a-last').value).trim();
    var contact = [$('#a-email').value, $('#a-phone').value, $('#a-ig').value].filter(Boolean).join(' \u00b7 ');
    rows.push(['Your details', name + (contact ? ' \u00b7 ' + contact : ''), detailsIdx]);
    dl.innerHTML = rows.map(function (r) {
      return '<div><dt>' + U.esc(r[0]) + '</dt><dd>' + U.esc(r[1]) + '</dd><button type="button" data-edit="' + r[2] + '">Edit<span class="sr-only"> ' + U.esc(r[0]) + '</span></button></div>';
    }).join('');
  }
  form.addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]');
    if (ed) { fromReview = true; show(parseInt(ed.getAttribute('data-edit'), 10), -1); }
  });
  $('[data-begin]', form).addEventListener('click', function () { show(0, 1); });
  prev.addEventListener('click', function () { if (idx <= 0) { screens.forEach(function (s) { s.classList.remove('active'); }); intro.classList.add('active'); nav.hidden = true; idx = -1; fill.style.width = '0%'; label.textContent = 'Question 1 of ' + (total - 1); return; } show(idx - 1, -1); });
  next.addEventListener('click', function () {
    if (!validate(idx)) return;
    if (idx < reviewIdx) { if (fromReview) { fromReview = false; show(reviewIdx, 1); return; } show(idx + 1, 1); return; }
    submit();
  });
  // Auto advance on single choice
  $$('input[type=radio]', form).forEach(function (r) {
    r.addEventListener('change', function () {
      var err = $('[data-err]', screens[idx]); if (err) err.textContent = '';
      setTimeout(function () { if (screens[idx] && screens[idx].contains(r)) { if (fromReview) { fromReview = false; show(reviewIdx, 1); } else show(idx + 1, 1); } }, 320);
    });
  });
  $$('input[data-group]', form).forEach(function (c) {
    c.addEventListener('change', function () {
      var g = c.getAttribute('data-group');
      // "None of these" clears the others and the reverse
      if (c.checked && /None of these/.test(c.value)) $$('input[data-group="' + g + '"]', form).forEach(function (o) { if (o !== c) o.checked = false; });
      else if (c.checked) { var none = $('input[data-group="' + g + '"][value="None of these"]', form); if (none) none.checked = false; }
      var err = $('[data-err]', screens[idx]); if (err) err.textContent = '';
    });
  });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && idx >= 0) { e.preventDefault(); next.click(); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  function submit() {
    var data = {};
    screens.slice(0, detailsIdx).forEach(function (s) { data[s.getAttribute('data-name')] = answer(s); });
    ['firstName', 'lastName', 'email', 'phone', 'instagram', 'note'].forEach(function (n) { data[n] = form.elements[n].value.trim(); });
    data.consent = 'yes';
    data['bot-field'] = form.elements['bot-field'].value;
    var status = $('.form-status', screens[reviewIdx]);
    next.classList.add('loading'); next.disabled = true; prev.disabled = true;
    status.textContent = 'Sending your application\u2026'; status.classList.remove('error');
    window.EVLV_SUBMIT(form, data, function () {
      try { sessionStorage.removeItem('evlv-apply-step'); } catch (e) {}
      form.hidden = true;
      $('.apply-top').hidden = true; bar.hidden = true;
      var done = $('#apply-done');
      $('[data-thanks]', done).textContent = 'Thank you, ' + data.firstName + '.';
      done.hidden = false; done.focus();
      window.scrollTo(0, 0);
    }, function () {
      next.classList.remove('loading'); next.disabled = false; prev.disabled = false;
      status.classList.add('error');
      status.textContent = 'Your application could not be sent just now. Nothing was submitted. Please try again in a moment, or email ' + window.EVLV_CONTENT.brand.email + '.';
    });
  }
})();
