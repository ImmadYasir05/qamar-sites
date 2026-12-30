/* ------------------------------------------------------------------
   CAPTURED BY EIMAN: everything you edit lives in this file.
   Prices, words, photographs, stories, FAQs and what is switched on.
   ------------------------------------------------------------------ */
globalThis.SITE = {
  name: 'Captured by Eiman',
  place: 'Bucks County, Pennsylvania',
  instagram: { handle: '@capturedbyeiman', url: 'https://www.instagram.com/capturedbyeiman/' },

  // Leave empty until Eiman supplies them. Empty fields are never shown.
  email: '',
  phone: '',

  // Pages and services that wait for approval. Turn on when confirmed.
  show: { portraits: false, kindWords: false, clientGallery: false, anniversaries: false },

  // true while the pictures are drawn stand-ins. Set to false after replacing them.
  standInArtwork: true,

  // Link to the gallery service Eiman already uses, for example Pixieset or Pic-Time.
  galleryServiceUrl: '',

  packages: [
    { id: 'little', name: 'The Little Moments', price: 250, starting: false, hours: '2 hours', short: '2 hours', photo: 'stems',
      for: 'A shorter session, for one place and one feeling.', best: 'Couples, small families, portraits of a season',
      includes: ['Two hours of photography coverage', 'Unlimited edited photos delivered', 'Session details discussed individually'] },
    { id: 'storytelling', name: 'The Storytelling Collection', price: 350, starting: false, hours: '3–4 hours', short: '3–4 hours', photo: 'path',
      for: 'Longer sessions and meaningful celebrations, with room to wander.', best: 'Engagements, larger families, showers and birthdays',
      includes: ['Three to four hours of photography coverage', 'Unlimited edited photos delivered', 'Session details discussed individually'] },
    { id: 'heirloom', name: 'The Heirloom Collection', price: 400, starting: true, hours: 'Half day or full day, 5+ hours', short: '5+ hours', photo: 'lights',
      for: 'Extended coverage, for days with a beginning, a middle and an end.', best: 'Events, celebrations, all-day stories',
      includes: ['Five or more hours of photography coverage', 'Unlimited edited photos delivered', 'Final pricing discussed according to event requirements'] },
  ],
  travel: { min: 20, max: 40 },

  // Photographs. file = name inside /img. Each needs file.webp and file-800.webp.
  // focal = the point to protect when cropping (left%, top%).
  photos: {
    dock:    { w: 1800, h: 1125, focal: '66% 50%', cat: 'couples',  caption: 'End of the dock',        alt: 'Two people sit close together at the end of a dock, looking over a lake at sunset' },
    meadow:  { w: 1800, h: 1125, focal: '63% 60%', cat: 'couples',  caption: 'Long grass, late light', alt: 'A couple stands in tall golden grass as the sun sets behind them' },
    path:    { w: 1200, h: 1600, focal: '52% 70%', cat: 'couples',  caption: 'The way back',           alt: 'A couple walks hand in hand down a woodland path toward the light' },
    letter:  { w: 1200, h: 1600, focal: '45% 60%', cat: 'couples',  caption: 'Kept in a drawer',       alt: 'A handwritten letter, a wax seal, dried stems and a small print of a couple in a field' },
    ridge:   { w: 1800, h: 1125, focal: '45% 62%', cat: 'families', caption: 'All four of them',       alt: 'Two parents and two small children hold hands in a field at golden hour' },
    balloon: { w: 1200, h: 1600, focal: '60% 55%', cat: 'families', caption: 'Holding on',             alt: 'A small child in a field holds a red balloon up to the evening sky' },
    bridge:  { w: 1800, h: 1125, focal: '50% 50%', cat: 'families', caption: 'The covered bridge',     alt: 'A red covered bridge reflected in a still creek between autumn trees' },
    window:  { w: 1200, h: 1600, focal: '40% 70%', cat: 'families', caption: 'Morning, indoors',       alt: 'Window light falls across a wall behind a vase of dried stems' },
    lights:  { w: 1800, h: 1125, focal: '50% 60%', cat: 'events',   caption: 'After the toasts',       alt: 'Friends raise glasses at a long candlelit table beneath string lights' },
    coupes:  { w: 1200, h: 1600, focal: '50% 40%', cat: 'events',   caption: 'To the two of you',      alt: 'Two champagne glasses meet in a toast against warm lights' },
    cake:    { w: 1200, h: 1600, focal: '50% 60%', cat: 'events',   caption: 'Before the wish',        alt: 'A two-tier cake with rose details and five lit candles' },
    stems:   { w: 1200, h: 1600, focal: '55% 45%', cat: 'couples',  caption: 'The hour before dusk',   alt: 'Dried grasses glow with the sun behind them' },
    curtain: { w: 1200, h: 1600, focal: '55% 50%', cat: 'motion',   caption: 'Linen and light',        alt: 'Window light moves across linen curtains' },
    camera:  { w: 1200, h: 1600, focal: '50% 65%', cat: 'about',    caption: 'Eiman’s portrait goes here', alt: 'A silver and black camera on a wooden sill beside a linen curtain' },
  },

  categories: {
    couples:  { name: 'Couples & Engagements', line: 'For the love that feels like home.', photo: 'meadow' },
    families: { name: 'Families', line: 'The little things become the big things.', photo: 'ridge' },
    events:   { name: 'Events & Celebrations', line: 'Be present. I’ll remember the rest.', photo: 'lights' },
    portraits:{ name: 'Portraits', line: 'A quiet hour that belongs to you.', photo: 'window', needs: 'portraits' },
  },

  // Photography stories. Copy a block to add one. sample: true prints a small note on the page.
  stories: [
    { slug: 'the-long-way-home', title: 'The long way home', cat: 'couples', cover: 'dock', place: '', pack: 'storytelling', sample: true,
      intro: 'No plan beyond the walk. We followed the light through the trees and let the evening decide where it ended.',
      layout: [ ['wide', 'meadow'], ['text', 'The best frames came between the poses: a hand reached for without looking, a joke only one of them heard.'], ['pair', 'path', 'stems'], ['quote', 'Nobody remembers the pose. Everybody remembers the walk.'], ['tall', 'letter'] ] },
    { slug: 'a-field-of-our-own', title: 'A field of our own', cat: 'families', cover: 'ridge', place: '', pack: 'little', sample: true,
      intro: 'Children don’t sit still, and they shouldn’t have to. This one is about running ahead and being waited for.',
      layout: [ ['pair', 'balloon', 'window'], ['text', 'We gave the afternoon a loose shape. A field, a balloon, and enough time for everyone to forget about the camera.'], ['wide', 'bridge'], ['quote', 'Small hands, held for a little while.'], ['tall', 'stems'] ] },
    { slug: 'until-the-candles-burn-low', title: 'Until the candles burn low', cat: 'events', cover: 'lights', place: '', pack: 'heirloom', sample: true,
      intro: 'A table set for everyone who mattered. The details first, then the noise, then the quiet at the end.',
      layout: [ ['trio', 'cake', 'coupes', 'letter'], ['text', 'Event photography is mostly listening. You hear the laugh coming half a second before it arrives.'], ['quote', 'You were there for all of it. These are for the parts you missed.'], ['tall', 'window'] ] },
  ],

  films: [
    { file: 'dock',   poster: 'dock',   title: 'Still water', note: 'Six seconds at the end of a dock.', chapter: 'Atmosphere' },
    { file: 'lights', poster: 'lights', title: 'The table, after dark', note: 'Candles, string lights, one more toast.', chapter: 'Event snippet' },
    { file: 'stems',  poster: 'stems',  title: 'Wind in the grass', note: 'What the field does when no one is posing.', chapter: 'In between' },
  ],

  // Only real, approved reviews. { words, from, session } then set show.kindWords to true.
  testimonials: [],

  faqs: [
    ['Booking', [
      ['How do I book a session?', 'Send an inquiry through the booking page, or message @capturedbyeiman on Instagram. Tell me the kind of session, a date you have in mind and roughly where. A requested date is held only once I’ve confirmed it with you.'],
      ['Can I reschedule my session?', null, 'rescheduling'],
    ]],
    ['Pricing', [
      ['What photography packages do you offer?', 'There are three. Two hours is $250. Three to four hours is $350. Half-day and full-day sessions of five hours or more start at $400. All prices are in US dollars.'],
      ['How many edited photos will I receive?', 'Every package is advertised with unlimited edited photos delivered. There’s no set number to choose from or pay extra to unlock.'],
    ]],
    ['Photography sessions', [
      ['Do you photograph couples and families?', 'Yes. Couples, families and events are what I photograph most. If yours doesn’t fit neatly into one of those, choose “Something else” when you inquire and describe it.'],
      ['What happens if the weather is unfavorable?', null, 'weather plans'],
    ]],
    ['Locations and travel', [
      ['Where are you based?', 'Bucks County, Pennsylvania.'],
      ['Is there a travel fee?', 'Travel fees range from $20 to $40 depending on location. I’ll confirm the exact amount before you book.'],
      ['Can you help me choose a location?', 'Yes. Pick “Help me choose a location” in the booking form and describe the feeling you want. Open fields, water, woods, a town street and your own kitchen all photograph beautifully.'],
    ]],
    ['Editing and delivery', [
      ['When will I receive my photographs?', null, 'delivery times'],
      ['How are photographs delivered?', null, 'how your photographs are delivered'],
    ]],
    ['Events', [
      ['Do you cover private events?', 'Yes, events are one of my specialties. Share the type of event, the guest count and the schedule in your inquiry so we can work out the right coverage.'],
    ]],
    ['Preparation', [
      ['What should I wear?', 'Something you already love and can move in. Soft, earthy tones sit well in warm light, and small patterns or large logos tend to pull the eye. The session guides on the Experience page go further.'],
    ]],
  ],
};
