/*
  EVLV Fitness editable content.
  Everything Amina needs to confirm lives here. Leave a value as null or '' until it is confirmed:
  the site then shows a neutral line in production mode and a marked placeholder in preview mode.
  When a database backed CMS is connected (see LAUNCH.md), these values move into the admin dashboard.
*/
window.EVLV_CONTENT = {
  // 'preview' shows development placeholders and notes. Switch to 'production' at launch.
  mode: 'preview',
  siteUrl: 'https://qamar-sites.netlify.app/evlv-fitness/',
  currency: 'AUD',

  brand: {
    name: 'EVLV Fitness',
    coach: 'Amina',
    tagline: 'Train with purpose. Transform for life.',
    instagram: 'ev0lve.fitness',
    instagramUrl: 'https://www.instagram.com/ev0lve.fitness/',
    email: 'amina.evolvefitness@gmail.com',
    affiliation: 'afpunchbowlwest',
    affiliationUrl: 'https://www.instagram.com/afpunchbowlwest/'
  },

  location: {
    gym: null,            // e.g. confirmed gym name for face to face sessions
    suburb: null,         // confirmed suburb and state
    serviceArea: null,    // confirmed local service area for SEO
    mapsUrl: null
  },

  // Real scheduling provider link (Cal.com, Calendly, Acuity or similar). Empty means no live booking.
  bookingUrl: '',

  coach: {
    bio: null,              // Amina's story in her own words
    philosophy: null,       // her coaching philosophy
    qualifications: [],     // verified only, e.g. { title: '', issuer: '', year: '' }
    specialities: [],       // confirmed training specialities
    message: null           // personal message from Amina
  },

  // Prices in AUD. null shows "Pricing shared at your consultation" in production.
  packages: {
    faceToFace: [
      { name: 'Foundation', price: null, unit: 'per week', sessions: null, featured: false,
        includes: ['Personalised programme', 'Technique coaching in every session', 'Progress review at set points'] },
      { name: 'Progress', price: null, unit: 'per week', sessions: null, featured: true,
        includes: ['Everything in Foundation', 'Ongoing programme adjustments', 'Accountability between sessions'] },
      { name: 'Committed', price: null, unit: 'per week', sessions: null, featured: false,
        includes: ['Everything in Progress', 'Most sessions each week', 'Closest coaching support'] }
    ],
    online: [
      { name: 'Online Coaching', price: null, unit: 'per month', featured: true,
        includes: ['Personalised training programme', 'Weekly check ins', 'Programme adjustments', 'Coach communication'] }
    ]
  },

  // Inclusions for online coaching. confirmed:false items are shown as awaiting confirmation in preview.
  onlineInclusions: [
    { title: 'Personalised training programmes', confirmed: false },
    { title: 'Flexible training environments', confirmed: false },
    { title: 'Weekly check ins', confirmed: false },
    { title: 'Progress reviews', confirmed: false },
    { title: 'Coaching communication', confirmed: false },
    { title: 'Goal tracking', confirmed: false },
    { title: 'Exercise guidance', confirmed: false },
    { title: 'Programme adjustments', confirmed: false }
  ],

  // Group classes. Add real sessions here (or through the admin dashboard once connected).
  // { day:'Monday', time:'6:00 am', duration:45, name:'', category:'Strength', level:2, capacity:12, spotsLeft:null, location:'', bookingUrl:'' }
  classes: [],
  classCategories: ['Strength', 'Conditioning', 'Mobility', 'Community'],

  // Eight week challenge. Do not publish dates or prices until confirmed.
  challenge: {
    name: 'The EVLV 8 Week Challenge',
    status: 'interest',      // 'interest' | 'open' | 'closed'
    startDate: null,
    endDate: null,
    registrationCloses: null,
    price: null,
    spots: null,
    structure: null,         // confirmed weekly structure
    requirements: null,
    includes: [],
    registrationUrl: ''
  },

  // Only genuine, client approved results. Each needs consent:true before it shows in production.
  results: [],
  testimonials: [],

  journal: [
    { slug: 'the-evlv-method', title: 'The EVLV Method, explained', category: 'Coaching', minutes: 4, published: true,
      excerpt: 'Understand, build, execute, evolve. How every EVLV coaching relationship is structured, from the first conversation onwards.' }
  ]
};
