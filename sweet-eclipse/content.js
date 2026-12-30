/* SWEET ECLIPSE: everything the owner edits lives in this one file.
   sample:true  = not confirmed yet. The site labels it "Sample" while preview is on.
   Turn preview off only when every sample below is replaced or removed. */
const SITE = {
  preview: true,
  name: 'Sweet Eclipse',
  url: 'https://www.example.com',           // the final domain, used for canonical links and the sitemap
  logo: 'refined',                          // 'refined' or 'original'
  announcement: 'Now booking coffee experiences across the Bay Area.',
  instagram: { handle: '@sweet_eclipse_cafe', url: 'https://www.instagram.com/sweet_eclipse_cafe/', dm: 'https://ig.me/m/sweet_eclipse_cafe' },
  contact: { email: '', phone: '' },        // shown across the site as soon as they are filled in
  area: 'Bay Area and surrounding communities',

  // Leave endpoint empty for demonstration mode. Set to '/api/inquiry' once the function in the README is configured.
  forms: { endpoint: '' },

  booking: {
    types: [
      ['wedding', 'Wedding', 'rings'], ['corporate', 'Corporate Event', 'desk'], ['brand', 'Brand Activation', 'spark'], ['birthday', 'Birthday', 'cake'],
      ['baby-shower', 'Baby Shower', 'moon'], ['community', 'Community Event', 'lights'], ['private', 'Private Gathering', 'cup'], ['other', 'Something else', 'orbit']
    ],
    durations: ['2 hours', '3 hours', '4 hours', 'More than 4 hours', 'Not sure yet'],
    interests: [
      ['Espresso bar', 'Pulled, steamed and poured to order'], ['Signature drinks', 'House recipes, hot or iced'], ['Matcha', 'Whisked fresh at the cart'],
      ['Bottled lattes', 'Chilled and ready to hand out'], ['Personalized menus', 'A menu written for your day'], ['Custom branding', 'Cups, stickers and signage'], ['Seasonal beverages', 'Whatever the month is asking for']
    ],
    contactBy: ['Email', 'Phone call', 'Text message', 'Instagram']
  },

  menu: {
    downloadUrl: '',                        // add a PDF path here and a download button appears
    note: 'The cart serves espresso drinks and matcha. The exact drinks below are samples until the final menu is confirmed.',
    categories: [
      { id: 'espresso', name: 'Espresso', image: 'drink-espresso', line: 'The quiet classics, pulled to order.', items: [
        { name: 'Espresso', text: 'A short, concentrated pour. Nothing added.', temp: 'Hot', sample: true },
        { name: 'Cortado', text: 'Espresso softened with an equal pour of warm milk.', temp: 'Hot', sample: true },
        { name: 'Cappuccino', text: 'Espresso under a deep, airy layer of foam.', temp: 'Hot', sample: true },
        { name: 'Latte', text: 'Espresso and silky steamed milk, finished by hand.', temp: 'Hot or iced', sample: true }] },
      { id: 'iced', name: 'Iced Coffee', image: 'drink-iced', line: 'Clear cups, slow swirls, plenty of ice.', items: [
        { name: 'Iced Latte', text: 'Espresso poured over cold milk and ice.', temp: 'Iced', sample: true },
        { name: 'Iced Americano', text: 'Espresso and cold water. Clean and bright.', temp: 'Iced', sample: true }] },
      { id: 'signature', name: 'Signature Lattes', image: 'pour', line: 'The drinks people come back to the cart for.', items: [
        { name: 'House Signature No. 1', text: 'Reserved for the first Sweet Eclipse signature.', temp: 'Hot or iced', sample: true },
        { name: 'House Signature No. 2', text: 'Reserved for the second Sweet Eclipse signature.', temp: 'Hot or iced', sample: true }] },
      { id: 'matcha', name: 'Matcha', image: 'matcha', line: 'Whisked with bamboo, right in front of you.', items: [
        { name: 'Matcha Latte', text: 'Whisked matcha over milk.', temp: 'Hot or iced', sample: true },
        { name: 'Flavored Matcha', text: 'Reserved for a house flavor.', temp: 'Iced', sample: true }] },
      { id: 'seasonal', name: 'Seasonal', image: 'drink-season', line: 'Here for a phase, then gone.', items: [
        { name: 'This Season', text: 'Reserved for the current seasonal drink.', temp: 'Hot or iced', season: 'Changes through the year', sample: true }] },
      { id: 'non-coffee', name: 'Without Coffee', image: 'private', line: 'Something lovely for everyone else.', items: [
        { name: 'Iced Refresher', text: 'A bright, fruit forward iced drink.', temp: 'Iced', sample: true },
        { name: 'Hot Chocolate', text: 'Steamed milk and chocolate.', temp: 'Hot', sample: true }] },
      { id: 'bottled', name: 'Bottled Lattes', image: 'drink-bottle', line: 'The cart, in a bottle.', items: [
        { name: 'Bottled Latte', text: 'A chilled latte, sealed and ready to go.', temp: 'Chilled', sample: true },
        { name: 'Bottled Matcha Latte', text: 'A chilled matcha latte, sealed and ready to go.', temp: 'Chilled', sample: true }] }
    ]
  },

  bottled: {
    ordersOpen: false,                      // true shows availability per flavor and opens pickup requests
    flavors: [
      { name: 'Classic Latte', text: 'Espresso and milk, chilled.', color: '#8a5332', status: 'To be confirmed', sample: true },
      { name: 'Matcha Latte', text: 'Matcha and milk, chilled.', color: '#8a9d52', status: 'To be confirmed', sample: true },
      { name: 'Caramel Latte', text: 'A sweeter, golden latte.', color: '#c08a55', status: 'To be confirmed', sample: true }
    ],
    size: '', storage: '', pickup: ''       // printed on the page once filled in
  },

  // Public pop-ups. Upcoming and past sort themselves by date.
  events: [
    { id: 'work-out-and-sip', title: 'Stop, Work Out & Sip', date: '2026-12-13', start: '09:00', end: '14:00', city: 'Walnut Creek', address: '1645 Mt Diablo Blvd, Walnut Creek, CA 94596', text: 'A Sunday morning pop-up in Walnut Creek. Movement first, coffee after.', source: 'Announced on Instagram' },
    { id: 'mothers-day-weekend', title: "Mother's Day Weekend Pop Up", date: '2026-05-10', start: '15:00', end: '', until: 'until sell out', city: 'Newark', address: '5632 Thornton Ave, Newark, CA 94560', with: 'Drip Dessert House', text: "Sweet Eclipse and Drip Dessert House, together for Mother's Day weekend.", source: 'Announced on Instagram' }
  ],

  // Only real, approved reviews: { quote:'', name:'', event:'', approved:true }. The section stays hidden while this is empty.
  testimonials: [],

  gallery: [
    { img: 'real-cart', cat: ['pop-ups', 'scenes'], cap: 'The cart, set and ready', alt: 'The Sweet Eclipse cart with a wood counter, steel espresso machine, coffee grinder and a small Sweet Eclipse nameplate on its cream front.', real: true },
    { img: 'wedding', cat: ['weddings'], cap: 'Reception bar, in ivory', alt: 'Three layered iced lattes and matchas on a white plinth beneath cream arches, with white flowers and eucalyptus.' },
    { img: 'corporate', cat: ['corporate'], cap: 'One hundred morning coffees', alt: 'Rows of identical cream coffee cups seen from above, with a single teal cup carrying crescent moon latte art.' },
    { img: 'pour', cat: ['coffee', 'scenes'], cap: 'The pour', alt: 'Milk streaming from a steel pitcher into a cup of coffee against a dark background.' },
    { img: 'matcha', cat: ['coffee'], cap: 'Matcha on marble', alt: 'An iced matcha latte beside a bamboo whisk and a bowl of matcha on green and white checkered marble.' },
    { img: 'cart', cat: ['weddings', 'private', 'scenes'], cap: 'The cart with arches', alt: 'A cream fluted coffee cart with a wood counter and Sweet Eclipse nameplate in front of teal and sand arches.' },
    { img: 'real-sign', cat: ['pop-ups'], cap: 'Follow the moon', alt: 'A mirrored sidewalk sign with the round Sweet Eclipse logo standing on a tiled floor.', real: true },
    { img: 'private', cat: ['private'], cap: 'A small celebration', alt: 'A two tier cake, iced drinks and a balloon column in blue, green and cream in front of tall arches.' },
    { img: 'table', cat: ['private', 'coffee'], cap: 'Five for the table', alt: 'A round cream table from above with five coffees around a small bunch of white flowers.' },
    { img: 'bottles', cat: ['coffee'], cap: 'Bottled lattes', alt: 'Three bottled lattes with round Sweet Eclipse labels on low cream plinths against deep teal.' },
    { img: 'cartclose', cat: ['scenes', 'corporate'], cap: 'Behind the counter', alt: 'A steel espresso machine, grinder and iced drinks on a warm wood counter.' },
    { img: 'brand', cat: ['corporate'], cap: 'Launch day', alt: 'A large iced latte on a teal block in front of a teal disc, with a cup and an iced matcha on cream blocks.' }
  ],
  galleryFilters: [['all', 'Everything'], ['coffee', 'Coffee'], ['weddings', 'Weddings'], ['corporate', 'Corporate'], ['private', 'Private Celebrations'], ['pop-ups', 'Pop-Ups'], ['scenes', 'Behind the Scenes']],

  story: {                                  // the owner's own words go here. Empty answers show an elegant holding note.
    founder: '', portrait: '',
    questions: [
      ['Where did the name come from?', ''], ['What was the first drink you fell for?', ''], ['What does a good event feel like from behind the cart?', '']
    ]
  },

  loyalty: { active: false, reward: '', signupUrl: '' },

  faqs: [
    { group: 'Booking', items: [
      ['How do I book Sweet Eclipse?', 'Send an inquiry through the booking page or message us on Instagram. Tell us the date, the place and roughly how many people. We reply with availability and a proposal.'],
      ['Does sending an inquiry confirm my date?', 'No. An inquiry starts the conversation. Your date is confirmed only once we have agreed the details with you in writing.'],
      ['How far ahead should I reach out?', 'As early as you can, especially for weekends. If your date is close, ask anyway.'],
      ['How much does it cost?', 'Every event is quoted individually, based on guest count, hours, location and menu.']] },
    { group: 'The day itself', items: [
      ['Can you set up indoors and outdoors?', 'Tell us which you are planning and share any venue rules. We will confirm the space, surface and power needs with you before the day.'],
      ['What do you need from the venue?', 'We go through access, space and power with you before anything is confirmed, so there are no surprises on the day.'],
      ['How far do you travel?', 'We serve the Bay Area and surrounding communities. Travel is confirmed individually, so send us the city and we will let you know.']] },
    { group: 'Drinks', items: [
      ['Can we choose the menu?', 'Yes, that is part of the planning. Tell us what your guests love and we will suggest a menu to match.'],
      ['Do you serve matcha?', 'Yes, matcha is part of what we do at the cart.'],
      ['What about allergies and dietary needs?', 'Tell us in your inquiry. We will talk through ingredients with you directly, because we do not want to guess about something that matters.']] },
    { group: 'Pop-Ups and bottles', items: [
      ['Where can I find you this week?', 'Upcoming public pop-ups are listed on the Pop-Ups page, and announced first on Instagram.'],
      ['How do I order bottled lattes?', 'Message us on Instagram for now. Online pickup requests will open here once they are ready.']] }
  ]
};
if (typeof module !== 'undefined') module.exports = SITE;
