from common import *

Q = [
  ('type', 'radio', 'What type of coaching are you interested in?', 'Choose the one that feels closest. You can change your mind later.', [
     ('Face to face training', 'One to one in the gym with Amina'), ('Online coaching', 'A structured programme, wherever you train'),
     ('Group classes', 'Coached sessions with the EVLV community'), ('Fitness challenge', 'The EVLV 8 Week Challenge'), ('Not sure yet', 'Amina can help you decide')]),
  ('goals', 'checkbox', 'What are your primary fitness goals?', 'Choose as many as you like.', [
     ('Build strength', ''), ('Feel more confident', ''), ('Improve fitness and energy', ''), ('Build consistent habits', ''),
     ('Learn proper technique', ''), ('Change my body composition', ''), ('Train for an event or challenge', ''), ('Something else', '')]),
  ('experience', 'radio', 'What is your current training experience?', '', [
     ('New to training', 'Just getting started'), ('Some experience', 'I have trained on and off'),
     ('Train regularly', 'Most weeks, for a while now'), ('Experienced', 'I train consistently and know the basics well')]),
  ('location', 'radio', 'Where do you prefer to train?', '', [
     ('In the gym with Amina', ''), ('My own gym', ''), ('At home', ''), ('A mix of places', '')]),
  ('frequency', 'radio', 'How often can you realistically train?', 'Be honest. A plan you can keep beats an ambitious one.', [
     ('Once a week', ''), ('Twice a week', ''), ('Three times a week', ''), ('Four or more times a week', '')]),
  ('challenges', 'checkbox', 'What challenges have you experienced?', 'Choose any that apply. Please leave health details for your private consultation.', [
     ('Staying consistent', ''), ('Knowing what to do in the gym', ''), ('Confidence in the gym', ''), ('Finding the time', ''),
     ('Staying motivated', ''), ('Not seeing progress', ''), ('None of these', '')]),
  ('start', 'radio', 'When would you like to begin?', '', [
     ('As soon as possible', ''), ('Within the next month', ''), ('In one to three months', ''), ('Just exploring for now', '')]),
  ('contactMethod', 'radio', 'What is your preferred contact method?', '', [
     ('Email', ''), ('Phone call', ''), ('Text message', ''), ('Instagram message', '')]),
]

def start(P='../'):
    screens = []
    for i, (name, kind, title, sub, opts) in enumerate(Q):
        o = []
        for j, (label, small) in enumerate(opts):
            oid = f'q-{name}-{j}'
            nm = f'name="{name}"' if kind == 'radio' else f'data-group="{name}"'
            sm = f'<small>{small}</small>' if small else ''
            o.append(f'<div class="opt"><input type="{kind}" id="{oid}" {nm} value="{label}"><label for="{oid}"><span class="mark" aria-hidden="true"></span><span>{label}{sm}</span></label></div>')
        hidden = f'<input type="hidden" name="{name}" value="">' if kind == 'checkbox' else ''
        screens.append(f'''<section class="q-screen" data-step="{i}" data-name="{name}" data-kind="{kind}" aria-labelledby="qt-{i}">
  <fieldset><legend id="qt-{i}">{title}</legend>{f'<p class="q-sub">{sub}</p>' if sub else '<p class="q-sub">&nbsp;</p>'}
  <div class="options{' one' if len(opts) < 4 else ''}">{''.join(o)}</div>{hidden}</fieldset>
  <p class="err" role="alert" data-err style="color:#ffb0b0;margin-top:16px;font-size:14px"></p>
</section>''')
    n = len(Q)
    screens.append(f'''<section class="q-screen" data-step="{n}" data-name="details" aria-labelledby="qt-details">
  <h2 class="q-title" id="qt-details">Last step. How can Amina reach you?</h2><p class="q-sub">Your details are only used to respond to your application.</p>
  <div class="form-grid">
    <div class="field"><label for="a-first">First name</label><input id="a-first" name="firstName" autocomplete="given-name" required data-err="Please add your first name."><span class="err" id="a-first-err"></span></div>
    <div class="field"><label for="a-last">Last name</label><input id="a-last" name="lastName" autocomplete="family-name" required data-err="Please add your last name."><span class="err" id="a-last-err"></span></div>
    <div class="field"><label for="a-email">Email</label><input id="a-email" name="email" type="email" autocomplete="email" inputmode="email" required data-err="Please add a valid email address."><span class="err" id="a-email-err"></span></div>
    <div class="field"><label for="a-phone">Phone <span class="opt" data-phone-opt>(optional)</span></label><input id="a-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" data-err="Please add a phone number so Amina can call or text you."><span class="err" id="a-phone-err"></span></div>
    <div class="field full"><label for="a-ig">Instagram handle <span class="opt">(optional)</span></label><input id="a-ig" name="instagram" autocomplete="off" placeholder="@yourhandle"></div>
    <div class="field full"><label for="a-note">Anything else Amina should know? <span class="opt">(optional)</span></label><textarea id="a-note" name="note" rows="3"></textarea><span class="hint">Please leave out medical or health details. These are discussed privately at your consultation.</span></div>
    <label class="check full"><input type="checkbox" id="a-consent" name="consent" value="yes" required data-err="Please agree so Amina can contact you."><span>I agree to EVLV Fitness using my answers to respond to my application, as described in the <a href="{P}privacy/" target="_blank">privacy policy</a>.</span></label>
    <span class="err full" id="a-consent-err" style="font-size:13px;color:#ffb0b0"></span>
  </div>
</section>''')
    screens.append(f'''<section class="q-screen" data-step="{n+1}" data-name="review" aria-labelledby="qt-review">
  <h2 class="q-title" id="qt-review">Review your answers.</h2><p class="q-sub">Make any changes, then send your application.</p>
  <dl class="review-list" data-review></dl>
  <p class="form-status" role="status" aria-live="polite"></p>
</section>''')
    body = f'''<div class="apply-shell wrap">
  <div class="apply-top"><span class="eyebrow">Start your journey</span><span class="caps muted" data-step-label aria-live="polite">Question 1 of {n+1}</span></div>
  <div class="apply-progress" role="progressbar" aria-label="Application progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
  <form class="apply-stage" name="evlv-coaching-application" method="POST" action="{P}start/" data-netlify="true" netlify-honeypot="bot-field" novalidate>
    <input type="hidden" name="form-name" value="evlv-coaching-application">
    <p class="hp" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <div class="q-intro q-screen active" data-step="intro">
      <span class="eyebrow">Coaching application</span>
      <h1 class="display-xl" style="margin:24px 0 24px">Your next chapter<br><span class="accent">starts here.</span></h1>
      <p class="lede">A few short questions, one at a time. It takes about two minutes and helps Amina understand where you are starting from.</p>
      <ul class="list-lines" style="max-width:560px;margin-top:36px"><li><em>01</em><div><b>Nine short questions</b><span>Tap an answer to keep moving.</span></div></li><li><em>02</em><div><b>Review before you send</b><span>Go back and change anything.</span></div></li><li><em>03</em><div><b>Amina gets in touch</b><span>Using the contact method you choose.</span></div></li></ul>
      <div class="btn-row" style="margin-top:36px"><button class="btn btn-primary" type="button" data-begin>Begin {ARROW}</button><a class="btn btn-ghost" href="{P}book/">Book a consultation instead</a></div>
    </div>
    {''.join(screens)}
    <div class="apply-nav" data-apply-nav hidden>
      <button type="button" class="btn-back" data-prev><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>Back</button>
      <button type="button" class="btn btn-primary" data-next><span class="spinner" aria-hidden="true"></span><span class="btn-label">Continue</span> {ARROW}</button>
    </div>
  </form>
  <div class="apply-stage confirm" id="apply-done" hidden tabindex="-1">
    <div class="tick">{CHECK}</div>
    <span class="eyebrow">Application received</span>
    <h2 class="display-xl" style="margin:24px 0" data-thanks>Thank you.</h2>
    <p class="lede">Your application is with Amina. She will be in touch using your preferred contact method to arrange a consultation.</p>
    <ul class="list-lines" style="max-width:620px;margin-top:36px"><li><em>01</em><div><b>Amina reviews your answers</b><span>So your first conversation starts in the right place.</span></div></li><li><em>02</em><div><b>You arrange a consultation</b><span>Face to face or online.</span></div></li><li><em>03</em><div><b>Your programme begins</b><span>Train with purpose.</span></div></li></ul>
    <div class="btn-row" style="margin-top:36px"><a class="btn btn-primary" href="{P}">Back to home {ARROW}</a><a class="btn btn-ghost" href="https://www.instagram.com/ev0lve.fitness/" target="_blank" rel="noopener">Follow on Instagram</a></div>
  </div>
</div>'''
    return page('start/', 'Start Your Journey | EVLV Fitness Coaching Application', 'Apply for personal training, online coaching, group classes or the 8 week challenge with Amina at EVLV Fitness. Nine short questions, about two minutes.', 'apply', body, P, scripts=('apply.js',), mobile_cta=False, body_cls='apply-page')
