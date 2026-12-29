from common import *
from home import token_html, phones

LINK_ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'

def coach(P='../'):
    hero = f'''<section class="page-hero grain" style="padding-bottom:0">
  <div class="bg-word" aria-hidden="true">AMINA</div>
  <div class="wrap page-hero-split">
    <div style="padding-bottom:clamp(40px,6vw,96px)">
      <nav class="crumbs reveal" aria-label="Breadcrumb"><a href="{P}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Meet your coach</span></nav>
      <span class="eyebrow reveal">Meet your coach</span>
      <h1 class="display-xl reveal"><span class="reveal-mask"><span>Hi, I'm</span></span><span class="reveal-mask"><span class="accent">Amina.</span></span></h1>
      <p class="lede reveal d1">Face to face and online coach, personal trainer at <a href="https://www.instagram.com/afpunchbowlwest/" target="_blank" rel="noopener" style="text-decoration:underline;text-underline-offset:3px">@afpunchbowlwest</a>, and the founder of EVLV Fitness.</p>
      <div class="btn-row reveal d2" style="margin-top:28px"><a class="btn btn-primary" href="{P}book/">Book a consultation {ARROW}</a><a class="btn btn-ghost" href="{P}start/">Start your journey</a></div>
    </div>
    <div class="reveal" data-parallax="0.06">{ph('Large portrait of Amina', 'person', 'ar-4-5')}</div>
  </div>
</section>'''
    story = f'''<section class="section" aria-labelledby="story-title">
  <div class="wrap split top">
    <div><span class="eyebrow reveal">My story</span><h2 id="story-title" class="display-l reveal" style="margin-top:24px">Why I<br><span class="accent">coach.</span></h2></div>
    <div class="prose reveal d1">
      <p style="font-size:22px;color:var(--white);line-height:1.5"><span data-field="coach.bio" data-token="AMINA'S STORY, IN HER OWN WORDS" data-fallback="EVLV Fitness began with a simple belief: training should leave you stronger in every part of your life, not just in the gym.">Amina's story</span></p>
      <div class="dev-note dev-only">Add Amina's story in her own words. Her personal history has deliberately not been written for her.</div>
      <p>EVLV stands for evolve. Every client starts somewhere different, and every programme is built around the person in front of me: their goals, their schedule and how they want to feel.</p>
    </div>
  </div>
</section>'''
    approach = f'''<section class="section on-charcoal" aria-labelledby="appr-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">My approach</span><h2 id="appr-title" class="display-l reveal" style="margin-top:24px">How I<br>think about <span class="accent">fitness.</span></h2></div>
    <p class="quote reveal d1" style="max-width:30ch;margin:0"><span data-field="coach.philosophy" data-token="COACHING PHILOSOPHY" data-fallback="Train with purpose. Transform for life.">Philosophy</span></p></div>
    <div class="cards-3">
      <div class="card reveal"><span class="c-num">01</span><h3>Purpose over punishment</h3><p>Every session has a reason. Training is something you do for yourself, never against yourself.</p></div>
      <div class="card reveal d1"><span class="c-num">02</span><h3>Technique before load</h3><p>Moving well comes first. Strength built on good technique is strength that lasts.</p></div>
      <div class="card reveal d2"><span class="c-num">03</span><h3>Habits that fit your life</h3><p>Sustainable progress comes from a plan you can actually follow, week after week.</p></div>
    </div>
  </div>
</section>'''
    creds = f'''<section class="section" aria-labelledby="cred-title" data-section="qualifications">
  <div class="wrap split top">
    <div><span class="eyebrow reveal">Qualifications</span><h2 id="cred-title" class="display-m reveal" style="margin-top:24px">Verified qualifications<br>and specialities.</h2></div>
    <div>
      <ul class="list-lines reveal" data-list="coach.qualifications"></ul>
      <div class="dev-note dev-only">Only verified qualifications will be listed, each with its issuing body. This section is hidden in production until they are supplied.</div>
      <h3 class="caps muted" style="margin-top:40px">Training specialities</h3>
      <div class="filters" style="margin-top:16px" data-chips="coach.specialities"></div>
    </div>
  </div>
</section>'''
    expect = f'''<section class="section on-charcoal" aria-labelledby="exp-title">
  <div class="wrap split top">
    <div><span class="eyebrow reveal">Working together</span><h2 id="exp-title" class="display-l reveal" style="margin-top:24px">What you<br>can <span class="accent">expect.</span></h2></div>
    <ul class="list-lines reveal d1">
      <li><em>01</em><div><b>A conversation first</b><span>We start with your goals, your experience and your week before any training is planned.</span></div></li>
      <li><em>02</em><div><b>A plan made for you</b><span>Your programme is built around you, not copied from a template.</span></div></li>
      <li><em>03</em><div><b>Coaching, not just counting</b><span>Technique guidance, clear cues and honest feedback in every session.</span></div></li>
      <li><em>04</em><div><b>Accountability</b><span>Someone in your corner who notices when you show up, and when you do not.</span></div></li>
      <li><em>05</em><div><b>Progress you can see</b><span>Regular reviews so the plan keeps evolving as you do.</span></div></li>
    </ul>
  </div>
</section>'''
    msg = f'''<section class="section" aria-labelledby="msg-title">
  <div class="wrap" style="max-width:980px">
    <span class="eyebrow reveal">A message from Amina</span>
    <h2 id="msg-title" class="sr-only">A message from Amina</h2>
    <p class="display-m reveal" style="margin-top:28px;line-height:1.18;font-weight:400"><span data-field="coach.message" data-token="PERSONAL MESSAGE FROM AMINA" data-fallback="Wherever you are starting from, you do not have to do it alone. Let us build something that lasts.">Message</span></p>
    <p class="caps muted reveal d1" style="margin-top:28px">Amina, EVLV Fitness</p>
  </div>
</section>'''
    body = hero + story + approach + creds + expect + msg + final_cta(P, ('Ready to', 'meet Amina?'), 'Book a consultation and talk through your goals, your schedule and the right way to start.', 'Book a consultation', 'book/')
    return page('coach/', 'Meet Amina | Your Coach at EVLV Fitness', 'Meet Amina, the face to face and online coach behind EVLV Fitness. Her approach, her coaching philosophy and what you can expect when you train together.', 'coach', body, P, scripts=('pages.js',))

def packages_block(key, title='Packages'):
    return f'<div class="packages reveal" data-packages="{key}"></div>'

def pt(P='../'):
    hero = page_hero('Face to face training', ['One to one.', '<span class="accent">All in.</span>'], 'Personalised in person coaching with Amina: structured workouts, technique development and accountability in every session.', 'ONE TO ONE', 'Face to face training', f'<div class="btn-row reveal d2" style="margin-top:32px"><a class="btn btn-primary" href="{P}book/">Book a consultation {ARROW}</a><a class="btn btn-ghost" href="#packages">View packages</a></div>', P)
    media = f'''<section aria-label="Training photography"><div class="wrap"><div class="cards-2" style="gap:16px"><div class="reveal img-zoom">{ph('Amina coaching technique', 'dumbbell', 'ar-16-10')}</div><div class="reveal d1 img-zoom">{ph('Client mid lift', 'barbell', 'mono ar-16-10')}</div></div></div></section>'''
    who = f'''<section class="section" aria-labelledby="who-title">
  <div class="wrap split top">
    <div><span class="eyebrow reveal">Who it is for</span><h2 id="who-title" class="display-l reveal" style="margin-top:24px">Built for<br>where you <span class="accent">are.</span></h2><p class="lede reveal d1" style="margin-top:24px">Personal training suits anyone who wants a coach beside them, whatever their starting point.</p></div>
    <ul class="list-lines reveal d1">
      <li><em>01</em><div><b>You are new to the gym</b><span>Learn the fundamentals properly, with someone guiding every movement.</span></div></li>
      <li><em>02</em><div><b>You have stalled</b><span>A fresh structure and a coach's eye to get you moving forward again.</span></div></li>
      <li><em>03</em><div><b>You want accountability</b><span>A set time, a set plan and a coach expecting you.</span></div></li>
      <li><em>04</em><div><b>You want to get stronger</b><span>Progressive training built around strength and technique.</span></div></li>
    </ul>
  </div>
</section>'''
    how = f'''<section class="section on-charcoal" aria-labelledby="how-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">How sessions work</span><h2 id="how-title" class="display-l reveal" style="margin-top:24px">Every session,<br><span class="accent">intentional.</span></h2></div></div>
    <div class="cards-4">
      <div class="card reveal"><span class="c-num">01</span><h3>Programme development</h3><p>Your training is planned around your goals, experience and schedule, then refined as you progress.</p></div>
      <div class="card reveal d1"><span class="c-num">02</span><h3>Technique and movement</h3><p>Clear coaching on how to move, so every exercise feels right and works the way it should.</p></div>
      <div class="card reveal d2"><span class="c-num">03</span><h3>Strength development</h3><p>Progressive overload done properly, so you get stronger week by week.</p></div>
      <div class="card reveal d3"><span class="c-num">04</span><h3>Accountability and progression</h3><p>Regular reviews of what is working, what is next and how far you have come.</p></div>
    </div>
  </div>
</section>'''
    where = f'''<section class="section" aria-labelledby="loc-title">
  <div class="wrap split">
    <div class="reveal img-zoom">{ph('The training floor', 'kettlebell', 'ar-5-4')}</div>
    <div>
      <span class="eyebrow reveal">Location and availability</span>
      <h2 id="loc-title" class="display-m reveal" style="margin-top:24px">Where we train.</h2>
      <dl class="kv reveal d1" style="margin-top:28px">
        <div><dt>Gym</dt><dd><span data-field="location.gym" data-token="CONFIRMED GYM" data-fallback="Confirmed at your consultation">Gym</span></dd></div>
        <div><dt>Area</dt><dd><span data-field="location.suburb" data-token="SUBURB, STATE" data-fallback="Confirmed at your consultation">Suburb</span></dd></div>
        <div><dt>Affiliation</dt><dd><a href="https://www.instagram.com/afpunchbowlwest/" target="_blank" rel="noopener">@afpunchbowlwest</a></dd></div>
        <div><dt>Session times</dt><dd>Arranged around your week</dd></div>
      </dl>
      <div class="dev-note dev-only">Amina's Instagram lists her as a personal trainer at @afpunchbowlwest. Confirm the gym name, suburb and session availability before launch.</div>
    </div>
  </div>
</section>'''
    pk = f'''<section class="section on-charcoal" id="packages" aria-labelledby="pk-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">Packages</span><h2 id="pk-title" class="display-l reveal" style="margin-top:24px">Choose your<br><span class="accent">commitment.</span></h2></div><p class="lede reveal d1">Every package starts with a consultation, so the plan fits before you commit. All prices in AUD.</p></div>
    {packages_block('faceToFace')}
    <div class="dev-note dev-only">Package names, inclusions, session counts and prices are draft fields in assets/content.js. Confirm the structure and AUD pricing with Amina.</div>
  </div>
</section>'''
    faqs = faq_items([
      ('Do I need gym experience?', 'No. Sessions are built around your starting point, and technique is coached from the very first session.'),
      ('What happens at the consultation?', 'You talk through your goals, your training history and your schedule, and agree on the right way to start.'),
      ('Can I combine personal training with online coaching?', 'Ask Amina at your consultation. Combinations depend on your goals and her availability.'),
      ('What should I bring?', 'Comfortable training clothes, a water bottle and a towel. Anything else is confirmed when you book.'),
    ], 'ptfaq')
    fq = f'''<section class="section" aria-labelledby="ptfaq-title"><div class="wrap faq-layout"><div><span class="eyebrow reveal">Questions</span><h2 id="ptfaq-title" class="display-m reveal" style="margin-top:24px">Before your<br>first session.</h2></div><div class="reveal d1">{faqs}</div></div></section>'''
    body = hero + media + who + how + where + pk + fq + final_cta(P, ('Your first', 'session starts', 'here.'), 'Book a consultation and plan your first block of training with Amina.', 'Book a consultation', 'book/')
    return page('personal-training/', 'Face to Face Personal Training | EVLV Fitness', 'One to one personal training with Amina at EVLV Fitness: personalised programmes, technique coaching, strength development and accountability. Packages in AUD.', 'pt', body, P, scripts=('pages.js',))

def online(P='../'):
    hero = f'''<section class="page-hero grain" style="overflow:hidden">
  <div class="bg-word" aria-hidden="true">ONLINE</div>
  <div class="wrap showcase">
    <div>
      <nav class="crumbs reveal" aria-label="Breadcrumb"><a href="{P}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Online coaching</span></nav>
      <span class="eyebrow reveal">Online coaching</span>
      <h1 class="display-xl reveal"><span class="reveal-mask"><span>Coaching</span></span><span class="reveal-mask"><span>without</span></span><span class="reveal-mask"><span class="accent">limits.</span></span></h1>
      <p class="lede reveal d1">Flexible, structured coaching designed around your lifestyle, your goals and wherever you train.</p>
      <div class="btn-row reveal d2" style="margin-top:32px"><a class="btn btn-primary" href="{P}start/?type=online">Apply for online coaching {ARROW}</a><a class="btn btn-ghost" href="#how">How it works</a></div>
    </div>
    <div class="devices reveal" aria-hidden="true">{phones()}</div>
  </div>
</section>'''
    feats = [
      ('Personalised training programmes', 'A plan written for you, your goals and the time you actually have.', 'book'),
      ('Flexible training environments', 'Commercial gym, home setup or travelling. Your programme adapts to your equipment.', 'kettlebell'),
      ('Progress reviews', 'Regular reviews of what is working so the next block is even better.', 'spark'),
      ('Weekly check ins', 'A simple weekly check in on training, energy, recovery and wins.', 'calendar'),
      ('Coaching communication', 'Direct access to your coach for questions and feedback.', 'phone'),
      ('Goal tracking', 'Clear goals, tracked over time, so progress is always visible.', 'mountain'),
      ('Exercise guidance', 'Demonstrations and cues so you know exactly how every movement should feel.', 'video'),
      ('Programme adjustments', 'Your plan evolves as you do, based on your check ins and results.', 'dumbbell'),
    ]
    fc = ''.join(f'<div class="card reveal d{i%4}"><span class="icon" aria-hidden="true">{ICONS[ic]}</span><h3>{t}</h3><p>{d}</p><span class="status-pill dev-only" style="margin-top:16px" data-inclusion="{t}">Awaiting confirmation</span></div>' for i, (t, d, ic) in enumerate(feats))
    feat = f'''<section class="section on-charcoal" aria-labelledby="inc-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">What is included</span><h2 id="inc-title" class="display-l reveal" style="margin-top:24px">Everything you<br>need to <span class="accent">progress.</span></h2></div><p class="lede reveal d1">The structure of personal training, the freedom to train on your terms.</p></div>
    <div class="cards-4">{fc}</div>
    <div class="dev-note dev-only">Service inclusions are configurable in assets/content.js (onlineInclusions) and must be confirmed with Amina before publishing.</div>
  </div>
</section>'''
    story_steps = [
      ('Apply', 'Answer a few short questions about your goals, experience and schedule.'),
      ('Consult', 'Talk through your answers with Amina and agree on the right starting point.'),
      ('Receive your programme', 'Your personalised plan, with guidance for every exercise.'),
      ('Train and check in', 'Train on your schedule and check in each week.'),
      ('Review and evolve', 'Your programme is adjusted as you progress.'),
    ]
    ss = ''.join(f'<li><em>0{i+1}</em><div><b>{t}</b><span>{d}</span></div></li>' for i, (t, d) in enumerate(story_steps))
    how = f'''<section class="section" id="how" aria-labelledby="how-title">
  <div class="wrap split top">
    <div><span class="eyebrow reveal">The application process</span><h2 id="how-title" class="display-l reveal" style="margin-top:24px">From first<br>question to<br><span class="accent">first session.</span></h2><a class="btn btn-primary reveal d2" style="margin-top:32px" href="{P}start/?type=online">Start your application {ARROW}</a></div>
    <ul class="list-lines reveal d1">{ss}</ul>
  </div>
</section>'''
    rows = [
      ('Coaching', 'Amina beside you in every session', 'Programme, guidance and feedback, wherever you train'),
      ('Where you train', 'In the gym with Amina', 'Gym, home or on the road'),
      ('Schedule', 'Booked session times', 'Train whenever suits your week'),
      ('Technique', 'Hands on, real time coaching', 'Exercise demonstrations and feedback'),
      ('Accountability', 'Every session, in person', 'Weekly check ins and coach communication'),
      ('Best for', 'Learning, confidence and close support', 'Independence, flexibility and structure'),
    ]
    tr = ''.join(f'<tr><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>' for a, b, c in rows)
    comp = f'''<section class="section on-charcoal" aria-labelledby="cmp-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">Compare</span><h2 id="cmp-title" class="display-l reveal" style="margin-top:24px">Online or<br><span class="accent">in person?</span></h2></div><p class="lede reveal d1">Both are built on the same method. The difference is how you want to be coached.</p></div>
    <div class="table-scroll reveal"><table class="compare-table"><caption class="sr-only">Online coaching compared with face to face training</caption><thead><tr><th scope="col">&nbsp;</th><th scope="col">Face to face</th><th scope="col">Online</th></tr></thead><tbody>{tr}</tbody></table></div>
    <div class="btn-row reveal" style="margin-top:28px"><a class="btn btn-ghost" href="{P}personal-training/">Explore face to face training {ARROW}</a></div>
  </div>
</section>'''
    pk = f'''<section class="section" aria-labelledby="opk-title"><div class="wrap"><div class="section-head"><div><span class="eyebrow reveal">Investment</span><h2 id="opk-title" class="display-m reveal" style="margin-top:24px">Online coaching.</h2></div><p class="lede reveal d1">All prices in AUD.</p></div>{packages_block('online')}</div></section>'''
    body = hero + feat + how + comp + pk + final_cta(P, ('Train anywhere.', 'Progress', 'everywhere.'), 'Apply for online coaching in a few minutes.', 'Apply now', 'start/?type=online')
    return page('online-coaching/', 'Online Fitness Coaching | EVLV Fitness', 'Online fitness coaching with Amina at EVLV Fitness: personalised programmes, weekly check ins, progress reviews and coach communication, wherever you train.', 'online', body, P, scripts=('pages.js',))

def classes(P='../'):
    hero = page_hero('Group classes', ['Stronger', '<span class="accent">together.</span>'], 'Energetic, supportive group training built around movement, community and shared progress.', 'GROUP', 'Group classes', f'<div class="btn-row reveal d2" style="margin-top:32px"><a class="btn btn-primary" href="#schedule">See the schedule {ARROW}</a><a class="btn btn-ghost" href="#faq">Class questions</a></div>', P)
    gal = f'''<section aria-label="Class photography"><div class="wrap"><div class="gallery">
      <figure class="g1 reveal">{ph('Group class warm up', 'group')}</figure>
      <figure class="g2 reveal d1">{ph('Partner work', 'kettlebell', 'mono')}</figure>
      <figure class="g3 reveal d2">{ph('High fives at the end', 'spark')}</figure>
      <figure class="g4 reveal d1">{ph('Coaching the room', 'person', 'mono')}</figure>
      <figure class="g5 reveal d2">{ph('Circuit station', 'dumbbell')}</figure>
      <figure class="g6 reveal">{ph("Member's night", 'group', 'mono')}</figure>
    </div></div></section>'''
    cats = f'''<section class="section" aria-labelledby="cat-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">Class categories</span><h2 id="cat-title" class="display-l reveal" style="margin-top:24px">Find your<br><span class="accent">class.</span></h2></div><p class="lede reveal d1">Every class is coached, scalable and welcoming to all levels. Categories and descriptions are confirmed with each timetable.</p></div>
    <div class="cards-4" data-class-cats></div>
  </div>
</section>'''
    sched = f'''<section class="section on-charcoal" id="schedule" aria-labelledby="sch-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">Upcoming schedule</span><h2 id="sch-title" class="display-l reveal" style="margin-top:24px">This week's<br><span class="accent">classes.</span></h2></div></div>
    <div class="filters" role="group" aria-label="Filter classes" data-class-filters></div>
    <div class="schedule" data-schedule aria-live="polite"></div>
    <div class="dev-note dev-only">No classes are published yet, so the timetable shows its empty state. Add sessions in assets/content.js (classes), or through the coach dashboard once the database is connected. Capacity and live availability need the booking backend; no fake spots are shown.</div>
  </div>
</section>'''
    inst = f'''<section class="section" aria-labelledby="ins-title">
  <div class="wrap coach-grid">
    <div class="coach-portrait reveal">{ph('Amina leading a class', 'person')}</div>
    <div><span class="eyebrow reveal">Your instructor</span><h2 id="ins-title" class="display-l reveal" style="margin-top:24px">Coached by<br><span class="accent">Amina.</span></h2><p class="lede reveal d1" style="margin-top:24px">Every class is coached with the same care as a one to one session: clear demonstrations, options for every level and real energy in the room.</p><a class="btn btn-ghost reveal d2" style="margin-top:28px" href="{P}coach/">Meet Amina {ARROW}</a></div>
  </div>
</section>'''
    faqs = faq_items([
      ('Are classes suitable for beginners?', 'Yes. Every exercise has options, and Amina coaches the room so you can work at the right level for you.'),
      ('How do I book a class?', 'Choose a class from the schedule and press Book. Where online booking is not yet open for a class, you can register your interest and Amina will confirm your place.'),
      ('What if a class is full?', 'Register your interest and you will be contacted if a place opens up.'),
      ('What do I need to bring?', 'Training clothes, a water bottle and a towel.'),
    ], 'clfaq')
    fq = f'''<section class="section on-charcoal" id="faq" aria-labelledby="clfaq-title"><div class="wrap faq-layout"><div><span class="eyebrow reveal">Questions</span><h2 id="clfaq-title" class="display-m reveal" style="margin-top:24px">Class<br>questions.</h2></div><div class="reveal d1">{faqs}</div></div></section>'''
    body = hero + gal + cats + sched + inst + fq + final_cta(P, ('Bring the energy.', '<span class="accent">We will bring</span>', 'the plan.'), 'Register your interest for group classes and be the first to hear when the next timetable opens.', 'Register interest', 'start/?type=classes')
    return page('group-classes/', 'Group Fitness Classes | EVLV Fitness', 'Group fitness classes with Amina at EVLV Fitness: coached sessions for every level, built around movement, community and shared progress.', 'classes', body, P, scripts=('pages.js',))

def challenges(P='../'):
    hero = f'''<section class="page-hero grain" style="padding-bottom:clamp(48px,6vw,88px)">
  <div class="bg-word" aria-hidden="true">8 WEEKS</div>
  <div class="wrap">
    <nav class="crumbs reveal" aria-label="Breadcrumb"><a href="{P}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Fitness challenges</span></nav>
    <span class="eyebrow reveal">Fitness challenges</span>
    <h1 class="display-xxl reveal"><span class="reveal-mask"><span>8 weeks.</span></span><span class="reveal-mask"><span class="accent">Real change.</span></span></h1>
    <p class="lede reveal d1">The EVLV 8 Week Challenge. Train with purpose, transform for life, alongside a group who want the same.</p>
    <div class="btn-row reveal d2" style="margin-top:32px"><a class="btn btn-primary" href="#register" data-challenge-cta>Register your interest {ARROW}</a><a class="btn btn-ghost" href="#structure">See the structure</a></div>
  </div>
</section>'''
    details = f'''<section class="section on-charcoal" aria-labelledby="det-title">
  <div class="wrap">
    <div class="challenge">
      <div class="huge8" aria-hidden="true">8</div>
      <div class="challenge-grid">
        <div><span class="eyebrow">Challenge details</span><h2 id="det-title" class="display-l" style="margin-top:24px">The next<br><span class="accent">intake.</span></h2><p class="lede" style="margin-top:24px" data-challenge-status></p></div>
        <dl class="kv" data-challenge-kv data-full></dl>
      </div>
    </div>
    <div class="dev-note dev-only">Dates, pricing, spots and registration are configurable in assets/content.js (challenge). No dates or availability have been invented. Registration opens when status is set to open and a registration link or payment is connected.</div>
  </div>
</section>'''
    weeks = [('Weeks 1 to 3', 'Foundations', 'Baseline, technique and building the habit of showing up.'), ('Weeks 4 to 6', 'Build', 'Progression, higher intensity and growing confidence.'), ('Weeks 7 and 8', 'Evolve', 'Testing your progress and setting what comes next.')]
    wk = ''.join(f'<div class="card reveal d{i}"><span class="c-num">{a}</span><h3>{b}</h3><p>{c}</p></div>' for i, (a, b, c) in enumerate(weeks))
    struct = f'''<section class="section" id="structure" aria-labelledby="str-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">Programme structure</span><h2 id="str-title" class="display-l reveal" style="margin-top:24px">Eight weeks,<br>three <span class="accent">phases.</span></h2></div><p class="lede reveal d1"><span data-field="challenge.structure" data-token="CONFIRMED WEEKLY STRUCTURE" data-fallback="The full weekly structure is shared with everyone who registers.">Structure</span></p></div>
    <div class="weeks reveal" aria-hidden="true" style="margin-bottom:28px">{''.join(f'<div class="{"phase-3" if i>5 else "phase-2" if i>2 else ""}">Week<b>0{i+1}</b></div>' for i in range(8))}</div>
    <div class="cards-3">{wk}</div>
    <div class="dev-note dev-only">The three phase outline is a suggested framework for the page. Replace it with the confirmed programme structure from Amina's challenge posts.</div>
  </div>
</section>'''
    incl = f'''<section class="section on-charcoal" aria-labelledby="inc-title">
  <div class="wrap split top">
    <div><span class="eyebrow reveal">What is included</span><h2 id="inc-title" class="display-l reveal" style="margin-top:24px">Everything<br>you <span class="accent">get.</span></h2></div>
    <div><ul class="list-lines reveal d1" data-list="challenge.includes"></ul>
      <h3 class="caps muted" style="margin-top:40px">Training requirements</h3>
      <p class="reveal" style="margin-top:12px;color:var(--grey-2)"><span data-field="challenge.requirements" data-token="TRAINING REQUIREMENTS" data-fallback="Open to all levels. Requirements are confirmed when you register.">Requirements</span></p>
    </div>
  </div>
</section>'''
    faqs = faq_items([
      ('Who is the challenge for?', 'Anyone ready to commit to eight weeks of structured training and accountability. Every session can be scaled to your level.'),
      ('When does the next challenge start?', 'Dates are announced on this page and on Instagram. Register your interest to hear first.'),
      ('Is it only about weight loss?', 'No. The challenge focuses on strength, consistency and confidence. Everyone sets the goals that matter to them.'),
      ('What happens after the eight weeks?', 'You review your progress with Amina and choose your next step, whether that is personal training, online coaching or classes.'),
    ], 'chfaq')
    reg = f'''<section class="section" id="register" aria-labelledby="reg-title">
  <div class="wrap faq-layout">
    <div><span class="eyebrow reveal">Register</span><h2 id="reg-title" class="display-m reveal" style="margin-top:24px">Be first<br>for the next<br><span class="accent">intake.</span></h2>
      <p class="muted reveal d1" style="margin-top:20px">Leave your details and you will hear as soon as dates and registration open. No payment is taken here.</p></div>
    <div class="reveal d1">
      <form name="evlv-challenge-interest" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-ajax data-done="reg-done" action="{P}challenges/" novalidate>
        <input type="hidden" name="form-name" value="evlv-challenge-interest">
        <p class="hp" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
        <div class="form-grid">
          <div class="field"><label for="ci-name">Name</label><input id="ci-name" name="name" autocomplete="name" required data-err="Please add your name."><span class="err" id="ci-name-err"></span></div>
          <div class="field"><label for="ci-email">Email</label><input id="ci-email" name="email" type="email" autocomplete="email" required data-err="Please add a valid email address."><span class="err" id="ci-email-err"></span></div>
          <div class="field full"><label for="ci-goal">What would you love to achieve in eight weeks? <span class="opt">(optional)</span></label><textarea id="ci-goal" name="goal" rows="3"></textarea></div>
          <label class="check full"><input type="checkbox" name="consent" value="yes" id="ci-consent" required data-err="Please agree so we can contact you."><span>I agree to EVLV Fitness contacting me about the challenge, as described in the <a href="{P}privacy/">privacy policy</a>.</span></label>
          <span class="err full" id="ci-consent-err" style="font-size:13px;color:#ffb0b0"></span>
        </div>
        <button class="btn btn-primary" type="submit" style="margin-top:24px"><span class="spinner" aria-hidden="true"></span><span class="btn-label">Register interest</span> {ARROW}</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
      <div id="reg-done" hidden class="confirm"><div class="tick">{CHECK}</div><h3 class="display-m">You are on the list.</h3><p class="lede" style="margin-top:16px">Thank you. You will hear about the next challenge as soon as dates are confirmed.</p></div>
      <div style="margin-top:56px">{faqs}</div>
    </div>
  </div>
</section>'''
    body = hero + details + struct + incl + reg + final_cta(P, ('Eight weeks', 'from now,', '<span class="accent">you evolve.</span>'), 'Register your interest and be first to hear when the next challenge opens.', 'Register interest', 'challenges/#register')
    return page('challenges/', 'The EVLV 8 Week Fitness Challenge | EVLV Fitness', 'The EVLV 8 Week Challenge: eight weeks of structured training, accountability and community with Amina. Register your interest for the next intake.', 'challenges', body, P, scripts=('pages.js',))

def results(P='../'):
    hero = page_hero('Client results', ['Real people.', '<span class="accent">Real progress.</span>'], 'Every story here is genuine and shared with permission. Progress at EVLV is measured in strength, consistency and confidence, not one number on a scale.', 'RESULTS', 'Client results', '', P)
    pr = f'''<section class="section on-charcoal" aria-labelledby="pr-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">How we measure success</span><h2 id="pr-title" class="display-l reveal" style="margin-top:24px">More than<br>a <span class="accent">scale.</span></h2></div></div>
    <div class="principles reveal">
      <div><span class="p-num">01</span><h3>Strength</h3><p>Personal records, heavier lifts and better technique.</p></div>
      <div><span class="p-num">02</span><h3>Consistency</h3><p>Weeks trained and habits that hold.</p></div>
      <div><span class="p-num">03</span><h3>Confidence</h3><p>Feeling capable and at home in the gym.</p></div>
    </div>
  </div>
</section>'''
    stories = f'''<section class="section" aria-labelledby="st-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow reveal">Client stories</span><h2 id="st-title" class="display-l reveal" style="margin-top:24px">Transformation<br><span class="accent">stories.</span></h2></div></div>
    <div data-results="full"></div>
    <div class="dev-only">
      <div class="dev-note">Development placeholders showing the layout for genuine, client approved results. Hidden from the production website. Each result in assets/content.js needs consent set to true before it can appear.</div>
      <div class="split" style="margin-top:28px">
        <div class="compare ar-4-5"><div class="c-before">{ph('Before', 'person', 'mono')}<span class="c-label">Week 1</span></div><div class="c-after">{ph('After', 'person')}<span class="c-label">Week 8</span></div><input type="range" min="0" max="100" value="50" aria-label="Compare week one with week eight"><span class="c-handle"></span></div>
        <div><span class="caps muted">Case study</span><h3 class="display-m" style="margin:16px 0">{token_html('CLIENT FIRST NAME')}</h3><p class="muted">{token_html('CLIENT STORY')}</p>
          <dl class="kv" style="margin-top:24px"><div><dt>Programme</dt><dd>{token_html('PROGRAMME')}</dd></div><div><dt>Duration</dt><dd>{token_html('WEEKS')}</dd></div><div><dt>Strength milestone</dt><dd>{token_html('MILESTONE')}</dd></div><div><dt>Consistency</dt><dd>{token_html('SESSIONS TRAINED')}</dd></div></dl></div>
      </div>
      <div class="cards-3" style="margin-top:28px">
        <div class="result-card"><span class="caps muted">Written testimonial</span><p style="font-family:var(--display);font-size:21px;line-height:1.35">{token_html('TESTIMONIAL')}</p><span class="small muted">{token_html('CLIENT NAME')}</span></div>
        <div class="result-card"><span class="caps muted">Video testimonial</span>{ph('Client video, captioned', 'video', 'ar-16-10')}</div>
        <div class="result-card"><span class="caps muted">Milestone</span><span class="metric">{token_html('RESULT')}</span><p class="muted">{token_html('WHAT IT MEANT')}</p></div>
      </div>
    </div>
  </div>
</section>'''
    body = hero + pr + stories + final_cta(P, ('Your story', 'could be', '<span class="accent">next.</span>'))
    return page('results/', 'Client Results and Transformations | EVLV Fitness', 'Genuine client results from EVLV Fitness, shared with permission: strength milestones, consistency and confidence.', 'results', body, P, scripts=('pages.js',))

def journal(P='../'):
    hero = page_hero('Resources and journal', ['Train', '<span class="accent">smarter.</span>'], 'Training guidance, habits, coaching insight and community updates from EVLV Fitness.', 'JOURNAL', 'Journal', '', P)
    lst = f'''<section class="section" style="padding-top:0" aria-label="Articles">
  <div class="wrap">
    <div class="filters" role="group" aria-label="Filter articles" data-journal-filters></div>
    <div class="journal-grid" data-journal></div>
    <div class="dev-note dev-only">Journal entries live in assets/content.js (journal). Every article should be written or approved by Amina. No medical, nutritional or outcome claims are published without verification.</div>
  </div>
</section>'''
    body = hero + lst + final_cta(P)
    return page('journal/', 'Resources and Journal | EVLV Fitness', 'Training guidance, fitness habits, coaching insight and community updates from Amina at EVLV Fitness.', 'journal', body, P, scripts=('pages.js',))

def article(P='../../'):
    body = f'''<article>
  <header class="article-hero grain" style="position:relative">
    <div class="wrap" style="max-width:980px">
      <nav class="crumbs reveal" aria-label="Breadcrumb"><a href="{P}">Home</a><span aria-hidden="true">/</span><a href="{P}journal/">Journal</a></nav>
      <span class="eyebrow reveal">Coaching &middot; 4 minute read</span>
      <h1 class="display-l reveal">The EVLV Method, explained.</h1>
      <p class="lede reveal d1">Understand, build, execute, evolve. How every EVLV coaching relationship is structured, from the first conversation onwards.</p>
    </div>
  </header>
  <div class="wrap" style="max-width:980px"><div class="reveal">{ph('Amina reviewing a programme with a client', 'book', 'ar-16-9')}</div></div>
  <div class="wrap section tight" style="max-width:980px">
    <div class="prose reveal">
      <p>Good coaching is not a stack of random workouts. It is a process. At EVLV Fitness every client, whether they train face to face, online or in a group, moves through the same four stages. Here is what each one means for you.</p>
      <h2>1. Understand</h2>
      <p>Everything starts with listening. Before a single session is planned, the goal is to understand your goals, your lifestyle and your starting point. How often can you realistically train? What has got in the way before? What would progress actually feel like for you?</p>
      <h2>2. Build</h2>
      <p>With that picture, a personalised training approach is built around you. It fits the days you have, the equipment you can access and the experience you bring. A plan you can follow beats a perfect plan you cannot.</p>
      <h2>3. Execute</h2>
      <p>This is where the work happens: training with structure, guidance and accountability. Technique is coached carefully, effort is matched to the day, and someone notices when you show up.</p>
      <h2>4. Evolve</h2>
      <p>Progress is reviewed and the plan adapts over time. As you get stronger and more confident, the programme grows with you. Then the cycle begins again, from a stronger starting point.</p>
      <h2>Where to begin</h2>
      <p>If you are ready to start, the first step is a short application. It takes a few minutes and helps make your first conversation with Amina genuinely useful.</p>
      <p><a href="{P}start/">Start your journey</a></p>
    </div>
    <div class="dev-note dev-only">This article is drafted from the EVLV Method described for the website. Amina should review and approve it before launch.</div>
  </div>
</article>'''
    body += final_cta(P)
    schema = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"The EVLV Method, explained","author":{"@type":"Organization","name":"EVLV Fitness"},"inLanguage":"en-AU"}</script>'
    return page('journal/the-evlv-method/', 'The EVLV Method, Explained | EVLV Fitness Journal', 'Understand, build, execute, evolve: the four stage coaching method behind every EVLV Fitness programme.', 'journal', body, P, schema=schema)

FAQ_GROUPS = [
  ('Getting started', 'start', [
    ('How do I get started?', 'Start your journey with a short application, or book a consultation directly. Amina will contact you to talk through your goals and the right way to begin.'),
    ('Do I need to be fit already?', 'No. Every programme is built around your current starting point, whether you are brand new to training or returning after time away.'),
    ('Which option is right for me?', 'Face to face training suits people who want a coach beside them. Online coaching suits people who want structure with flexibility. Group classes suit people who love energy and community. If you are not sure, choose "Not sure yet" in the application.'),
  ]),
  ('Coaching and training', 'coaching', [
    ('What happens at the consultation?', 'You talk through your goals, training experience and schedule, and agree on a starting point. Health details are discussed privately at this stage, never through the public website.'),
    ('How is progress measured?', 'Through strength milestones, consistency, technique and how you feel, with regular reviews. Weight is never the only measure of success.'),
    ('Can my programme change over time?', 'Yes. Reviewing progress and adapting the plan is a core part of the EVLV Method.'),
  ]),
  ('Online coaching', 'online', [
    ('Do I need a gym membership for online coaching?', 'Not necessarily. Programmes can be designed for a commercial gym, a home setup or a mix, depending on your equipment.'),
    ('How do check ins work?', 'You complete a short weekly check in covering training, energy, recovery and wins, and your programme is adjusted where needed.'),
  ]),
  ('Classes and challenges', 'classes', [
    ('Are group classes suitable for beginners?', 'Yes. Every class has options so you can train at the right level.'),
    ('When is the next 8 week challenge?', 'Dates are announced on the challenges page and on Instagram. Register your interest to hear first.'),
  ]),
  ('Bookings and payments', 'bookings', [
    ('How much does coaching cost?', 'Pricing depends on the programme and is shared at your consultation. All prices are in Australian dollars.'),
    ('What is the cancellation policy?', 'Cancellation and rescheduling terms are explained in the terms and conditions and confirmed when you book.'),
  ]),
]

def faq(P='../'):
    hero = page_hero('Frequently asked questions', ['Good', '<span class="accent">questions.</span>'], 'Everything you might want to know before you start. Still wondering about something? Get in touch.', 'FAQ', 'FAQ', '', P)
    cats = ''.join(f'<a href="#{k}">{t}</a>' for t, k, q in FAQ_GROUPS)
    groups = ''.join(f'<div class="faq-group" id="{k}"><h2>{t}</h2>{faq_items(q, "fq"+k)}</div>' for t, k, q in FAQ_GROUPS)
    body = hero + f'''<section class="section" style="padding-top:0" aria-label="Questions"><div class="wrap faq-layout"><nav class="faq-cats reveal" aria-label="Question categories">{cats}</nav><div class="reveal d1">{groups}
      <div class="dev-note dev-only">Payment and cancellation answers point to policies that Amina needs to confirm in the terms and conditions.</div>
      <div class="card" style="margin-top:56px"><h3 style="margin-top:0">Still have a question?</h3><p style="margin-bottom:20px">Send a message and Amina will get back to you.</p><a class="btn btn-ghost btn-sm" href="{P}contact/">Contact Amina {ARROW}</a></div></div></div></section>'''
    body += final_cta(P)
    import json
    qa = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for t, k, qs in FAQ_GROUPS for q, a in qs]
    schema = '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa}) + '</script>'
    return page('faq/', 'Frequently Asked Questions | EVLV Fitness', 'Answers to common questions about personal training, online coaching, group classes, challenges and bookings at EVLV Fitness.', 'faq', body, P, schema=schema)

def contact(P='../'):
    hero = page_hero('Contact', ["Let's", '<span class="accent">talk.</span>'], 'Questions about coaching, classes or the challenge? Send a message and Amina will be in touch.', 'HELLO', 'Contact', '', P)
    body = hero + f'''<section class="section" style="padding-top:0" aria-label="Contact details and form">
  <div class="wrap contact-grid">
    <div class="contact-lines reveal">
      <a href="mailto:amina.evolvefitness@gmail.com"><span><small>Email</small>amina.evolvefitness@gmail.com</span>{MAIL}</a>
      <a href="https://www.instagram.com/ev0lve.fitness/" target="_blank" rel="noopener"><span><small>Instagram</small>@ev0lve.fitness</span>{IG}</a>
      <a href="{P}book/"><span><small>Consultation</small>Book a consultation</span>{LINK_ARR}</a>
      <div class="dev-note dev-only" style="margin-top:24px">No phone number or street address has been published. Add them here only if Amina wants them public.</div>
    </div>
    <div class="reveal d1">
      <form name="evlv-contact" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-ajax data-done="contact-done" action="{P}contact/" novalidate>
        <input type="hidden" name="form-name" value="evlv-contact">
        <p class="hp" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
        <div class="form-grid">
          <div class="field"><label for="c-name">Name</label><input id="c-name" name="name" autocomplete="name" required data-err="Please add your name."><span class="err" id="c-name-err"></span></div>
          <div class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required data-err="Please add a valid email address."><span class="err" id="c-email-err"></span></div>
          <div class="field full"><label for="c-topic">Topic</label><select id="c-topic" name="topic"><option>Face to face training</option><option>Online coaching</option><option>Group classes</option><option>Fitness challenges</option><option>Something else</option></select></div>
          <div class="field full"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required data-err="Please add a message."></textarea><span class="err" id="c-msg-err"></span><span class="hint">Please do not include health or medical details. These are discussed privately at your consultation.</span></div>
          <label class="check full"><input type="checkbox" name="consent" value="yes" id="c-consent" required data-err="Please agree so Amina can reply."><span>I agree to EVLV Fitness using these details to reply to me, as described in the <a href="{P}privacy/">privacy policy</a>.</span></label>
          <span class="err full" id="c-consent-err" style="font-size:13px;color:#ffb0b0"></span>
        </div>
        <button class="btn btn-primary" type="submit" style="margin-top:24px"><span class="spinner" aria-hidden="true"></span><span class="btn-label">Send message</span> {ARROW}</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
      <div id="contact-done" hidden class="confirm"><div class="tick">{CHECK}</div><h2 class="display-m">Message sent.</h2><p class="lede" style="margin-top:16px">Thank you for getting in touch. Amina will reply by email.</p></div>
    </div>
  </div>
</section>'''
    return page('contact/', 'Contact | EVLV Fitness', 'Contact Amina at EVLV Fitness about personal training, online coaching, group classes or the 8 week challenge.', 'contact', body, P)

def book(P='../'):
    hero = page_hero('Consultation booking', ['Book a', '<span class="accent">consultation.</span>'], 'A relaxed conversation about your goals, your schedule and the right way to start. Choose a consultation type, then pick a time that suits you.', 'BOOK', 'Book a consultation', '', P)
    types = [('Face to face consultation', 'Meet at the gym and talk through your goals in person.', 'dumbbell'), ('Online consultation', 'A video call from wherever you are.', 'phone'), ('Challenge enquiry', 'Questions about the EVLV 8 Week Challenge.', 'calendar')]
    tc = ''.join(f'<div class="card reveal d{i}"><span class="icon" aria-hidden="true">{ICONS[ic]}</span><h3>{t}</h3><p>{d}</p></div>' for i, (t, d, ic) in enumerate(types))
    body = hero + f'''<section class="section" style="padding-top:0" aria-labelledby="bk-title">
  <div class="wrap">
    <h2 id="bk-title" class="sr-only">Consultation types</h2>
    <div class="booking-types">{tc}</div>
    <div class="embed-slot reveal" style="margin-top:28px" data-booking-embed>
      <div class="empty" style="border:0">
        <h3>Online booking is opening soon.</h3>
        <p>Until live booking is connected, start with a short application and Amina will contact you to arrange a consultation time.</p>
        <div class="btn-row" style="justify-content:center"><a class="btn btn-primary" href="{P}start/">Start your application {ARROW}</a><a class="btn btn-ghost" href="{P}contact/">Contact Amina</a></div>
      </div>
    </div>
    <div class="dev-note dev-only">No availability is shown until a real scheduling provider is connected. Add a Cal.com, Calendly or Acuity link as bookingUrl in assets/content.js: it embeds here with live slots, automatic time zone handling, confirmation emails, calendar sync, rescheduling and cancellation.</div>
  </div>
</section>'''
    return page('book/', 'Book a Consultation | EVLV Fitness', 'Book a face to face or online consultation with Amina at EVLV Fitness.', 'book', body, P, scripts=('pages.js',))

def legal(kind, P='../'):
    E = 'amina.evolvefitness@gmail.com'
    if kind == 'privacy':
        title, path, h = 'Privacy Policy', 'privacy/', ['Privacy', '<span class="accent">policy.</span>']
        secs = [
          ('About this policy', f'<p>This policy explains how EVLV Fitness ("we", "us") collects, uses, stores and discloses personal information when you visit this website, apply for coaching, book a consultation or use the client portal. We aim to handle personal information in line with the Australian Privacy Principles in the Privacy Act 1988 (Cth).</p>'),
          ('Information we collect', '<ul><li>Contact details you give us, such as your name, email address, phone number and Instagram handle.</li><li>Coaching application answers, such as the type of coaching you are interested in, your goals, training experience, preferred training location, availability and start date.</li><li>If you become a client: training programmes, session records, check in responses, goals and, only if you choose to provide them, optional measurements and private progress photographs.</li><li>Technical information such as browser type and pages visited, collected through standard website hosting logs.</li></ul><p>We do not ask for health or medical information through public forms on this website. Where health information is relevant to your training, it is discussed privately and collected only with your consent.</p>'),
          ('How we use your information', '<ul><li>To respond to your enquiry or application and arrange a consultation.</li><li>To deliver coaching, programmes, check ins and client portal features.</li><li>To manage bookings, payments and our business records.</li><li>To send you information you have asked for, such as challenge announcements. You can opt out at any time.</li></ul>'),
          ('Progress photographs and results', '<p>Progress photographs and measurements are private to you and your coach. We will never publish your results, photographs, testimonials or story without your separate written consent, which you can withdraw at any time.</p>'),
          ('Storage and security', '<p>Your information is stored with reputable service providers that use encryption and access controls. Client portal information is only accessible to you and your coach. Some providers may store data outside Australia.</p>'),
          ('Disclosure', '<p>We do not sell your personal information. We share it only with service providers who help us run the business (such as website hosting, scheduling, email and payment providers), or where required by law.</p>'),
          ('Access and correction', f'<p>You can ask to access or correct the personal information we hold about you, or ask us to delete it, by emailing <a href="mailto:{E}">{E}</a>.</p>'),
          ('Complaints', f'<p>If you have a concern about how your information has been handled, please contact us first at <a href="mailto:{E}">{E}</a>. If you are not satisfied with our response, you can contact the Office of the Australian Information Commissioner.</p>'),
        ]
    elif kind == 'terms':
        title, path, h = 'Terms and Conditions', 'terms/', ['Terms and', '<span class="accent">conditions.</span>']
        secs = [
          ('Using this website', '<p>These terms apply to your use of the EVLV Fitness website and to coaching services provided by EVLV Fitness. By using the website or booking a service, you agree to these terms.</p>'),
          ('Health and readiness to train', '<p>Exercise involves physical effort. Before starting any programme, you should consider whether to seek advice from a qualified health professional, especially if you have a medical condition, injury or are pregnant. Content on this website is general information and is not medical advice.</p>'),
          ('Bookings, rescheduling and cancellations', '<p><span data-field="terms.cancellation" data-token="CANCELLATION AND RESCHEDULING POLICY" data-fallback="Rescheduling and cancellation terms are confirmed in writing when you book.">Policy</span></p>'),
          ('Payments', '<p>All prices are in Australian dollars (AUD). <span data-field="terms.payments" data-token="PAYMENT TERMS, PACKAGES AND REFUNDS" data-fallback="Payment terms for each programme are confirmed in writing before you commit.">Payment terms</span></p>'),
          ('Results', '<p>Results vary from person to person and depend on many factors, including consistency, sleep, nutrition and health. EVLV Fitness does not guarantee any specific outcome.</p>'),
          ('Client portal', '<p>You are responsible for keeping your login details secure. Portal content is for your personal use and must not be shared.</p>'),
          ('Intellectual property', '<p>Programmes, content and branding on this website belong to EVLV Fitness and may not be reproduced without permission.</p>'),
          ('Your consumer rights', '<p>Nothing in these terms limits any rights you have under the Australian Consumer Law.</p>'),
          ('Contact', f'<p>Questions about these terms can be sent to <a href="mailto:{E}">{E}</a>.</p>'),
        ]
    else:
        title, path, h = 'Accessibility Statement', 'accessibility/', ['Accessibility', '<span class="accent">statement.</span>']
        secs = [
          ('Our commitment', '<p>EVLV Fitness wants everyone to be able to use this website, including people who use assistive technology. The site is being built towards the Web Content Accessibility Guidelines (WCAG) 2.2 at Level AA.</p>'),
          ('What we have done', '<ul><li>Semantic page structure with a logical heading order and a skip to content link.</li><li>Full keyboard navigation with visible focus indicators.</li><li>Text alternatives for images and labelled form fields with clear error messages.</li><li>Colour contrast chosen for readability on dark and light backgrounds.</li><li>Support for reduced motion settings: animations are minimised when your device requests it.</li><li>Captions for meaningful video content.</li></ul>'),
          ('Known limitations', '<p>Some photography and video is still being added, and some features such as live booking and the client portal depend on third party services that are being connected. We test with automated tools and manual checks, and automated results alone do not confirm full compliance.</p>'),
          ('Feedback', f'<p>If you find any part of this website hard to use, please email <a href="mailto:{E}">{E}</a> and tell us the page and the problem. We will do our best to help and to fix it.</p>'),
        ]
    toc = ''.join(f'<a href="#s{i}">{t}</a>' for i, (t, c) in enumerate(secs))
    content = ''.join(f'<h2 id="s{i}">{t}</h2>{c}' for i, (t, c) in enumerate(secs))
    body = page_hero('Legal', h, 'Last updated <span data-year></span>. Written in plain English.', title.split()[0].upper(), title, '', P)
    body += f'''<section class="section" style="padding-top:0"><div class="wrap legal-layout"><nav class="legal-toc" aria-label="On this page">{toc}</nav><div class="prose">{content}<div class="dev-note dev-only">Draft wording for review. Amina should have this checked against her business setup (and by a legal adviser if needed) before launch.</div></div></div></section>'''
    return page(path, f'{title} | EVLV Fitness', f'The EVLV Fitness {title.lower()}.', 'legal', body, P)
