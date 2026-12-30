/* Hala site settings. Edit these values; no build step needed. */
window.HALA = {
  mode: 'preview',              // 'launch' hides preview labels, proposed tags and the preview note
  pricing: {
    display: 'quote',           // 'quote' (Personalized quotation), 'starting' (From $X) or 'hidden'
    currency: 'USD',
    prices: {}                  // e.g. { 'bridal-hijab-styling': 350 } only once Hala confirms
  },
  testimonials: [],             // { quote: '...', name: 'First name', detail: 'Nikah, Maryland', consent: true }
  analytics: { ga4: '' },       // GA4 measurement ID, e.g. 'G-XXXXXXX'. Empty = no analytics loaded
  instagram: 'https://www.instagram.com/halaveildesigner/'
};
