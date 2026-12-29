from common import *

def home(P=''):
    hero = f'''<section class="hero" aria-labelledby="hero-title">
  <div class="hero-media" data-parallax="0.12" aria-hidden="true">
    <div class="beams">
      <div class="glow"></div>
      <div class="ceiling"></div>
      <div class="figure">{ph('Amina coaching on the gym floor', 'person', 'mono')}</div>
      <div class="floor"></div>
    </div>
  </div>
  <div class="wrap hero-content">
    <span class="eyebrow fade-in">Personal training &middot; Online coaching &middot; Group classes</span>
    <h1 id="hero-title" class="display-xxl"><span class="line"><span>Train with</span></span><span class="line"><span>purpose.</span></span><span class="line"><span class="accent">Transform</span></span><span class="line"><span class="accent">for life.</span></span></h1>
    <div class="hero-foot">
      <div>
        <p class="lede fade-in d2">Personalised coaching designed to build strength, confidence and sustainable habits that extend far beyond the gym.</p>
        <div class="btn-row fade-in d3" style="margin-top:30px"><a class="btn btn-primary" href="{P}start/">Start your journey {ARROW}</a><a class="btn btn-ghost" href="#coaching">Explore coaching</a></div>
      </div>
      <div class="hero-meta fade-in d3"><span>Coached by Amina</span><span>Face to face and online</span></div>
    </div>
  </div>
  <a class="scroll-cue" href="#manifesto" aria-label="Scroll to the next section">Scroll <i></i></a>
</section>'''

    marquee_items = ['Strength', 'Confidence', 'Consistency', 'Discipline', 'Community', 'Purpose']
    mi = ''.join(f'<span{" class=o" if i%2 else ""}>{w}</span><i></i>' for i, w in enumerate(marquee_items))
    marquee = f'<div class="marquee" aria-hidden="true"><div class="marquee-track"><div>{mi}</div><div>{mi}</div></div></div>'

    manifesto = f'''<section class="section" id="manifesto" aria-labelledby="man-title">
  <div class="wrap manifesto-grid">
    <div class="manifesto-head">
      <span class="eyebrow reveal">The EVLV philosophy</span>
      <h2 id="man-title" class="display-xxl reveal" style="margin-top:28px"><span class="reveal-mask"><span>More than</span></span><span class="reveal-mask"><span>a workout.</span></span><span class="reveal-mask"><span class="accent-line">A stronger you.</span></span></h2>
    </div>
    <div class="manifesto-photos">
      <div class="reveal" data-parallax="0.04">{ph('Black and white: lifting', 'barbell', 'mono ar-3-4')}</div>
      <div class="reveal d2" data-parallax="-0.04">{ph('Black and white: focus', 'person', 'mono ar-3-4')}</div>
    </div>
    <div class="manifesto-body reveal d1">
      <p class="lede" style="max-width:none;color:var(--white)">EVLV Fitness is about more than how you look at the end of a programme. It is about who you become along the way.</p>
      <p class="muted" style="margin-top:22px">Coaching here builds the qualities that last: confidence in your own ability, consistency you can sustain, the discipline to show up on the hard days, and a healthier relationship with movement. The name says it all. You evolve.</p>
      <div class="pillars">
        <div><b>Confidence</b><span>Feel capable in the gym and outside it.</span></div>
        <div><b>Consistency</b><span>Habits built around your real life.</span></div>
        <div><b>Discipline</b><span>Structure that keeps you moving forward.</span></div>
        <div><b>Movement</b><span>Training you enjoy and understand.</span></div>
      </div>
    </div>
  </div>
</section>'''

    svc = [
      ('01', 'Face to Face Training', 'personal-training/', 'Personalised in person coaching, structured workouts, technique development and ongoing accountability.', 'Amina coaching a one to one session', 'dumbbell'),
      ('02', 'Online Coaching', 'online-coaching/', 'Flexible, structured coaching designed around your lifestyle, your goals and your training environment.', 'Online coaching app on a phone', 'phone'),
      ('03', 'Group Classes', 'group-classes/', 'An energetic, supportive training environment built around movement, community and shared progress.', 'A group class in full flow', 'group'),
    ]
    rows = ''.join(f'''<article class="service reveal">
      <span class="s-num">{n}</span>
      <div><h3><a class="stretched" href="{P}{h}">{t}</a></h3><p>{d}</p><span class="link-arrow">Explore {t.lower()} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span></div>
      <div class="s-media">{ph(c, i)}</div>
    </article>''' for n, t, h, d, c, i in svc)
    services = f'''<section class="section on-charcoal" id="coaching" aria-labelledby="svc-title">
  <div class="wrap">
    <div class="services-head">
      <div><span class="eyebrow reveal">Coaching experiences</span><h2 id="svc-title" class="display-l reveal" style="margin-top:24px">Three ways<br>to train with Amina.</h2></div>
      <p class="lede reveal d1" style="max-width:38ch">Whether you want a coach beside you, a programme in your pocket or a room full of people pushing in the same direction, there is a place to start.</p>
    </div>
    <div class="service-list">{rows}</div>
  </div>
</section>'''

    steps = [
      ('01', 'Understand', 'Identify your goals, your lifestyle and your starting point. Every programme begins with an honest conversation about where you are and where you want to go.', ['Goals', 'Lifestyle', 'Starting point']),
      ('02', 'Build', 'Develop a personalised training approach that fits your schedule, your experience and the environment you train in.', ['Personalised plan', 'Realistic schedule', 'Clear structure']),
      ('03', 'Execute', 'Train with structure, guidance and accountability. Technique first, effort always, with a coach who notices.', ['Coaching', 'Technique', 'Accountability']),
      ('04', 'Evolve', 'Review your progress and adapt over time. As you get stronger, the plan grows with you.', ['Progress reviews', 'Adjustments', 'Next goals']),
    ]
    st = ''.join(f'''<article class="method-step" id="step-{i}"><div class="big" aria-hidden="true">{n}</div><h3>{t}</h3><p>{d}</p><ul>{''.join(f'<li>{x}</li>' for x in tags)}</ul></article>''' for i, (n, t, d, tags) in enumerate(steps))
    pg = ''.join(f'<button type="button"><small>{n}</small>{t}</button>' for n, t, d, tags in steps)
    method = f'''<section class="section method" aria-labelledby="method-title">
  <div class="wrap method-layout">
    <div class="method-sticky">
      <span class="eyebrow reveal">The EVLV Method</span>
      <h2 id="method-title" class="display-l reveal" style="margin-top:24px">A process<br>you can <span class="accent">trust.</span></h2>
      <p class="lede reveal d1" style="margin-top:24px">Four stages, repeated with purpose. Simple to follow, built to last.</p>
      <div class="method-progress" aria-label="Method stages">{pg}</div>
    </div>
    <div class="method-steps">{st}</div>
  </div>
</section>'''

    coach = f'''<section class="section on-charcoal" aria-labelledby="coach-title">
  <div class="wrap coach-grid">
    <div class="coach-portrait reveal">
      <div data-parallax="0.05">{ph('Portrait of Amina', 'person', '')}</div>
      <div class="tag"><b>Amina</b><span class="muted">Face to face and online coach</span></div>
    </div>
    <div>
      <span class="eyebrow reveal">Meet your coach</span>
      <h2 id="coach-title" class="display-l reveal" style="margin-top:24px">Your coach.<br><span class="accent">Your support system.</span></h2>
      <p class="lede reveal d1" style="margin-top:28px"><span data-field="coach.bio" data-token="AMINA'S INTRODUCTION" data-fallback="Amina is the coach behind EVLV Fitness, working with clients face to face, online and through group classes and challenges.">Amina's introduction</span></p>
      <p class="quote reveal d2"><span data-field="coach.philosophy" data-token="COACHING PHILOSOPHY, IN AMINA'S WORDS" data-fallback="Train with purpose. Transform for life.">Coaching philosophy</span></p>
      <div class="dev-note dev-only">Amina's biography, philosophy and verified qualifications are editable fields in assets/content.js. Nothing about her history has been written for her.</div>
      <a class="btn btn-ghost reveal d3" href="{P}coach/">Get to know Amina {ARROW}</a>
    </div>
  </div>
</section>'''

    results = f'''<section class="section" aria-labelledby="res-title">
  <div class="wrap">
    <div class="section-head">
      <div><span class="eyebrow reveal">Results and transformations</span><h2 id="res-title" class="display-l reveal" style="margin-top:24px">Progress,<br>measured <span class="accent">properly.</span></h2></div>
      <p class="lede reveal d1">Success at EVLV is not one number on a scale. It is the lift you could not do in week one, the session you showed up for anyway, and the confidence that follows.</p>
    </div>
    <div class="principles reveal">
      <div><span class="p-num">01</span><h3>Strength milestones</h3><p>New personal records, better technique and heavier lifts, tracked session by session.</p></div>
      <div><span class="p-num">02</span><h3>Consistency</h3><p>Weeks trained, habits kept and routines that finally stick.</p></div>
      <div><span class="p-num">03</span><h3>Confidence</h3><p>Walking into the gym knowing exactly what to do, and why.</p></div>
    </div>
    <div id="home-results" data-results="home" style="margin-top:28px"></div>
    <div class="dev-only" style="margin-top:28px">
      <div class="dev-note">Development placeholder. Only genuine, client approved results will appear here, and this block is hidden from the production website until they are supplied.</div>
      <div class="cards-3">
        <div class="compare"><div class="c-before">{ph('Before', 'person', 'mono')}<span class="c-label">Before</span></div><div class="c-after">{ph('After', 'person')}<span class="c-label">After</span></div><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"><span class="c-handle"></span></div>
        <div class="result-card"><span class="caps muted">Strength milestone</span><span class="metric">{token_html('RESULT')}</span><p class="muted">Client story and milestone, shared with written permission.</p></div>
        <div class="result-card"><span class="caps muted">Testimonial</span><p style="font-family:var(--display);font-size:22px;line-height:1.35">{token_html('CLIENT TESTIMONIAL')}</p><span class="small muted">{token_html('CLIENT NAME')}</span></div>
      </div>
    </div>
    <div class="btn-row reveal" style="margin-top:40px"><a class="btn btn-ghost" href="{P}results/">See client results {ARROW}</a></div>
  </div>
</section>'''

    online = f'''<section class="section on-charcoal" style="overflow:hidden" aria-labelledby="online-title">
  <div class="wrap showcase">
    <div>
      <span class="eyebrow reveal">Online coaching</span>
      <h2 id="online-title" class="display-l reveal" style="margin-top:24px">Your coach,<br>in your <span class="accent">pocket.</span></h2>
      <p class="lede reveal d1" style="margin-top:24px">Structured programmes, weekly check ins and direct coaching support, built around your schedule and wherever you train.</p>
      <ul class="feature-list reveal d2">
        <li>{CHECK}Personalised workout plans</li><li>{CHECK}Weekly check ins</li>
        <li>{CHECK}Progress tracking</li><li>{CHECK}Exercise demonstrations</li>
        <li>{CHECK}Goal setting</li><li>{CHECK}Coach communication</li>
        <li>{CHECK}Habit tracking</li><li>{CHECK}Programme adjustments</li>
      </ul>
      <div class="dev-note dev-only">The phone screens show an example coaching experience. The client app is a concept awaiting integration (see the client portal demo). Confirm online coaching inclusions with Amina before publishing.</div>
      <div class="btn-row reveal d3" style="margin-top:32px"><a class="btn btn-primary" href="{P}online-coaching/">Explore online coaching {ARROW}</a><span class="status-pill">Example screens</span></div>
    </div>
    <div class="devices reveal" aria-hidden="true">{phones()}</div>
  </div>
</section>'''

    challenge = f'''<section class="section" aria-labelledby="ch-title">
  <div class="wrap">
    <div class="challenge reveal">
      <div class="huge8" aria-hidden="true">8</div>
      <div class="challenge-grid">
        <div>
          <span class="eyebrow">Fitness challenges</span>
          <h2 id="ch-title" class="display-l" style="margin-top:24px">The EVLV<br>8 Week <span class="accent">Challenge.</span></h2>
          <p class="lede" style="margin-top:24px">Eight weeks of structured training, accountability and community. Train with purpose, transform for life.</p>
          <div class="weeks" aria-hidden="true">{''.join(f'<div class="{"phase-3" if i>5 else "phase-2" if i>2 else ""}">Week<b>0{i+1}</b></div>' for i in range(8))}</div>
        </div>
        <div>
          <dl class="kv" data-challenge-kv></dl>
          <div class="btn-row" style="margin-top:24px"><a class="btn btn-primary" href="{P}challenges/">View the challenge {ARROW}</a></div>
        </div>
      </div>
    </div>
  </div>
</section>'''

    community = f'''<section class="section on-charcoal" aria-labelledby="com-title">
  <div class="wrap">
    <div class="section-head">
      <div><span class="eyebrow reveal">Community</span><h2 id="com-title" class="display-xl reveal" style="margin-top:24px">Stronger<br><span class="accent">together.</span></h2></div>
      <p class="lede reveal d1">Member nights, group sessions, adventures outside the gym and plenty of laughs in between. EVLV is a team as much as a programme.</p>
    </div>
    <div class="gallery">
      <figure class="g1 reveal">{ph("Member's night", 'group')}</figure>
      <figure class="g2 reveal d1">{ph('Group class', 'kettlebell', 'mono')}</figure>
      <figure class="g3 reveal d2">{ph('One to one PT session', 'dumbbell')}</figure>
      <figure class="g4 reveal d1">{ph('EVLV adventures', 'mountain', 'mono')}</figure>
      <figure class="g5 reveal d2">{ph('Training together', 'barbell')}</figure>
      <figure class="g6 reveal">{ph('Gym floor moments', 'spark', 'mono')}</figure>
    </div>
    <div class="btn-row reveal" style="margin-top:32px"><a class="link-arrow" href="https://www.instagram.com/ev0lve.fitness/" target="_blank" rel="noopener">Follow @ev0lve.fitness <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></div>
  </div>
</section>'''

    body = hero + marquee + manifesto + services + method + coach + results + online + challenge + community + final_cta(P)
    schema = '''<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"HealthAndBeautyBusiness","@id":"https://qamar-sites.netlify.app/evlv-fitness/#business","name":"EVLV Fitness","slogan":"Train with purpose. Transform for life.","url":"https://qamar-sites.netlify.app/evlv-fitness/","email":"amina.evolvefitness@gmail.com","image":"https://qamar-sites.netlify.app/evlv-fitness/assets/og-image.png","sameAs":["https://www.instagram.com/ev0lve.fitness/"],"founder":{"@type":"Person","name":"Amina","jobTitle":"Personal trainer and online coach"},"makesOffer":[{"@type":"Offer","itemOffered":{"@type":"Service","name":"Face to face personal training"}},{"@type":"Offer","itemOffered":{"@type":"Service","name":"Online fitness coaching"}},{"@type":"Offer","itemOffered":{"@type":"Service","name":"Group fitness classes"}},{"@type":"Offer","itemOffered":{"@type":"Service","name":"8 week fitness challenge"}}]},{"@type":"WebSite","name":"EVLV Fitness","url":"https://qamar-sites.netlify.app/evlv-fitness/","inLanguage":"en-AU"}]}</script>'''
    return page('', 'EVLV Fitness | Personal Training and Online Coaching with Amina', 'Personal training, online fitness coaching, group classes and 8 week challenges with Amina at EVLV Fitness. Train with purpose. Transform for life.', 'home', body, P, scripts=('pages.js',), schema=schema)

def token_html(label):
    return f'<span class="field-token">{label}</span>'

def phones():
    p1 = f'''<div class="phone p1" data-drift="-40"><div class="screen"><span class="notch"></span><div class="app">
      <div class="a-top"><span>Today</span><span>Example</span></div>
      <h4>Good morning.<br>Lower body strength</h4>
      <div class="card hl"><div class="row"><span style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.8">This week</span><span>3 of 4</span></div><div class="bars"><i class="on" style="height:60%"></i><i class="on" style="height:80%"></i><i class="on" style="height:70%"></i><i style="height:40%"></i><i style="height:20%"></i><i style="height:20%"></i><i style="height:20%"></i></div></div>
      <div class="card">
        <div class="ex"><span class="chk on"></span><span style="flex:1">Goblet squat</span><span style="color:var(--grey)">3 x 10</span></div>
        <div class="ex"><span class="chk on"></span><span style="flex:1">Romanian deadlift</span><span style="color:var(--grey)">3 x 8</span></div>
        <div class="ex"><span class="chk"></span><span style="flex:1">Walking lunge</span><span style="color:var(--grey)">3 x 12</span></div>
        <div class="ex"><span class="chk"></span><span style="flex:1">Glute bridge</span><span style="color:var(--grey)">3 x 15</span></div>
      </div>
      <div class="card"><div class="row"><span>Coach note</span><span style="color:var(--lavender)">New</span></div><p style="margin:6px 0 0;color:var(--grey);font-size:10.5px;line-height:1.45">Focus on control on the way down today.</p></div>
      <div class="tabbar"><b>Today</b><span>Plan</span><span>Progress</span><span>Check in</span></div>
    </div></div></div>'''
    p2 = f'''<div class="phone p2" data-drift="50"><div class="screen"><span class="notch"></span><div class="app">
      <div class="a-top"><span>Weekly check in</span><span>Example</span></div>
      <h4>How did this<br>week feel?</h4>
      <div class="card"><div class="row"><span>Energy</span><span style="color:var(--lavender)">4 / 5</span></div><div class="bars" style="height:8px;margin-top:8px"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div></div>
      <div class="card"><div class="row"><span>Recovery</span><span style="color:var(--lavender)">3 / 5</span></div><div class="bars" style="height:8px;margin-top:8px"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i></div></div>
      <div class="card"><div class="row"><span>Sessions</span><span>4 of 4</span></div></div>
      <div class="card"><span style="color:var(--grey);font-size:10px;letter-spacing:.12em;text-transform:uppercase">Habit streak</span><div class="row" style="margin-top:6px">{''.join('<span class="chk on" style="width:18px;height:18px"></span>' for _ in range(5))}<span class="chk" style="width:18px;height:18px"></span><span class="chk" style="width:18px;height:18px"></span></div></div>
      <div class="card hl" style="text-align:center;font-weight:600">Send to Amina</div>
      <div class="tabbar"><span>Today</span><span>Plan</span><span>Progress</span><b>Check in</b></div>
    </div></div></div>'''
    return p1 + p2
