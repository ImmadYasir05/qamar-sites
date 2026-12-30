# Editable content for the Hala site.
# Every service is marked confirmed=False until Hala confirms she offers it.
# Unconfirmed services show a "Proposed" label in preview, and can be hidden at launch
# by setting SHOW_UNCONFIRMED = False in build.py.

SERVICES = [
  dict(slug='bridal-hijab-styling', n='01', name='Bridal Hijab Styling', fold='f1', home=True, confirmed=False,
       short='Personalized styling that complements your features, your dress and the feeling of your wedding.',
       overview='Your hijab frames your face in every photograph of the day. This styling is built around you: the shape of your face, the neckline and detailing of your dress, the fabric you love and how secure you need to feel from the first embrace to the last dance.',
       includes=['A conversation about your dress, your inspiration and how you like to wear your hijab', 'Guidance on fabric, color and drape so everything works together', 'Styling, shaping and pinning on the day, set for comfort and movement', 'Placement of your veil, headpiece or accessories over the finished hijab', 'A final look before photographs, with small adjustments as needed'],
       prep=['Share photographs of your dress, including the neckline and back', 'Bring the hijab, underscarf and pins you plan to wear, or ask about options', 'Arrive with hair prepared the way you usually wear it under your hijab', 'Tell us about anything that affects comfort, such as heat or long ceremonies'],
       faq=[('Can you work with the hijab I already have?', 'Yes, the intention is to style what you love. If a fabric is likely to slip or crease, you will hear about it early so there is time to plan.'), ('Will my styling stay in place all day?', 'The look is built for a full day of hugs, prayer and movement. How long it holds also depends on fabric and pins, which is why preparation matters.'), ('Do you coordinate with my makeup artist?', 'Coordination with your other vendors can be arranged so timings and the order of styling are clear on the day.')],
       shots=['Hijab profile, soft window light', 'Pinning detail at the temple', 'Finished look, three quarter view']),
  dict(slug='bridal-veil-styling', n='02', name='Bridal Veil Styling', fold='f2', home=True, confirmed=False,
       short='Thoughtful veil arrangement, draping and placement for a refined bridal silhouette.',
       overview='A veil changes the whole line of a bridal look. Placement, length and how the fabric falls over the shoulders all decide whether it feels soft and romantic or regal and dramatic. This service sets and drapes your veil so it moves beautifully and photographs as intended.',
       includes=['Advice on veil length, width and edge to suit your dress and venue', 'Placement and securing over your hijab or hairstyle', 'Draping across the shoulders and train for a balanced silhouette', 'Guidance for walking, sitting and turning without disturbing the veil', 'Arrangement of the veil for key portraits'],
       prep=['Share the length and edge of your veil, or the options you are deciding between', 'Bring the veil steamed and ready, with any combs or clips attached', 'Let us know your venue layout, including stairs, aisles or outdoor wind'],
       faq=[('Can you help me choose a veil?', 'Guidance on length and style can be part of a consultation, so the veil you choose suits your dress and the way you plan to move through the day.'), ('Do you style cathedral length veils?', 'Long veils need extra care for placement and walking. Share your veil details in your inquiry so the right time is planned.')],
       shots=['Cathedral veil, back view', 'Veil edge detail on silk', 'Veil lifted in the wind']),
  dict(slug='bridal-consultation', n='03', name='Personalized Bridal Consultation', fold='f3', home=True, confirmed=False,
       short='Time to explore inspiration, styling preferences and the full vision for your wedding.',
       overview='A consultation is a quiet hour to talk through your wedding: the dress, the setting, the moments that matter most to you and how you want to feel. It is where a direction is shaped before any styling begins.',
       includes=['A conversation about your wedding vision, events and timeline', 'Review of your dress, veil and inspiration images', 'Recommendations on hijab and veil styling directions', 'A clear outline of next steps and what to prepare'],
       prep=['Gather a small set of images that feel like you', 'Have photographs of your dress, or the shortlist you are considering', 'Note your event dates, venues and timings if known'],
       faq=[('Is the consultation in person or online?', 'The format is confirmed when you book. Share your preference in your inquiry.'), ('Do I need my dress before the consultation?', 'No. Photographs of the dress or your shortlist are enough to begin.')],
       shots=['Inspiration laid out on linen', 'Fabric swatches and pins', 'Consultation in the atelier']),
  dict(slug='wedding-day-styling', n='04', name='Wedding Day Styling', fold='f4', home=True, confirmed=False,
       short='Dedicated styling on your wedding day, subject to availability.',
       overview='On the day itself, styling becomes part of the calm. Your hijab and veil are set with care, adjusted between moments and checked before the photographs that matter most, so you can stay present with the people you love.',
       includes=['Styling at your getting ready location at an agreed time', 'Hijab styling and veil placement for the main event', 'Adjustments before key portraits, as agreed in your plan', 'A clear timeline shared with your other vendors'],
       prep=['Confirm your getting ready location and timeline', 'Have your hijab, veil and accessories steamed and laid out', 'Share contact details for your planner or coordinator'],
       faq=[('Do you stay for the whole wedding?', 'Coverage is agreed in your plan. Share the moments you would like support for in your inquiry.'), ('How far ahead should I inquire?', 'Wedding dates are limited, so it is best to inquire as soon as your date is set.')],
       shots=['Getting ready, morning light', 'Final veil placement', 'The quiet moment before the aisle']),
  dict(slug='styling-trial', n='05', name='Styling Trial', fold='f5', home=False, confirmed=False,
       short='A rehearsal of your look before the wedding, so every detail is decided early.',
       overview='A trial is a full rehearsal of your hijab and veil styling with your real fabrics and accessories. It is the moment to try ideas, see them in photographs and settle on the look you will wear.',
       includes=['Styling with your own hijab, veil and accessories', 'One or two directions explored and compared', 'Photographs for your reference', 'Notes on the final look for the wedding day'],
       prep=['Bring everything you plan to wear on your head and around your face', 'Wear a top with a similar neckline to your dress', 'Bring your inspiration images'],
       faq=[('When should the trial happen?', 'Usually some weeks before the wedding, once your dress and veil are chosen. Timing is confirmed when you book.')],
       shots=['Trial in progress, mirror view', 'Two styling directions side by side']),
  dict(slug='nikah-styling', n='06', name='Nikah Styling', fold='f6', home=False, confirmed=False,
       short='Graceful, modest styling for your Nikah, considered for the ceremony and its setting.',
       overview='Your Nikah may be intimate or grand, at a masjid, at home or in a hall. Styling is shaped around the ceremony itself, its modesty considerations and the way you want to feel as you begin your marriage.',
       includes=['Styling suited to the ceremony setting and its customs', 'Hijab and veil styling that stays secure for prayer and seating', 'Coordination with your Nikah timing'],
       prep=['Share your ceremony location and any guidelines from the venue', 'Let us know if your Nikah and reception are on the same day'],
       faq=[('Can my Nikah and reception looks differ?', 'Yes. A change of styling between events can be planned with timings in mind.')],
       shots=['Nikah portrait, soft draping', 'Hands and henna with veil edge']),
  dict(slug='reception-styling', n='07', name='Reception Styling', fold='f2', home=False, confirmed=False,
       short='An evening look with presence, styled for your entrance, your photographs and your celebration.',
       overview='Receptions often call for a more dramatic or structured look. Styling can change the mood of your bridal look for the evening, with a new veil, a headpiece or a different drape.',
       includes=['Evening styling or a change of look from the ceremony', 'Placement of headpieces and statement accessories', 'Adjustments for your entrance and portraits'],
       prep=['Share your reception outfit and accessories', 'Confirm the timing between ceremony and reception'],
       faq=[('Can you change my look between events?', 'Changes between events can be planned. Share your timeline in your inquiry.')],
       shots=['Reception entrance, structured styling', 'Headpiece detail in evening light']),
  dict(slug='destination-styling', n='08', name='Destination Bridal Styling', fold='f5', home=False, confirmed=False,
       short='For weddings beyond the DMV. Travel arrangements are confirmed individually.',
       overview='For brides celebrating away from home, styling can travel. Every destination wedding is considered individually, with timings, travel and logistics confirmed before anything is booked.',
       includes=['A planning call about your destination and events', 'A styling plan for each event', 'Travel and accommodation arranged individually'],
       prep=['Share your destination, dates and number of events', 'Note any climate or venue considerations'],
       faq=[('Do you travel internationally?', 'Destination inquiries are welcome and are confirmed individually.')],
       shots=['Destination wedding, veil by the sea', 'Travel case with veil folded in tissue']),
]

COLLECTIONS = [
  dict(slug='timeless-elegance', name='Timeless Elegance', fold='f1', intro='Classic lines, soft ivory and a veil that falls exactly as it should. Looks that will feel as right in forty years as they do today.'),
  dict(slug='lace-and-detail', name='Lace & Detail', fold='f6', intro='Scalloped edges, fine embroidery and the small details that reward a closer look.'),
  dict(slug='cathedral-veils', name='Cathedral Veils', fold='f5', intro='Long, sweeping veils that trail behind the bride and fill the frame with movement.'),
  dict(slug='soft-draping', name='Soft Draping', fold='f2', intro='Gentle folds and flowing fabric for a romantic, effortless bridal look.'),
  dict(slug='structured-styling', name='Structured Styling', fold='f4', intro='Sculpted shapes and clean lines with a quietly regal presence.'),
  dict(slug='bridal-moments', name='Bridal Moments', fold='f3', intro='The pauses in between: getting ready, final touches and the breath before the aisle.'),
]

# Portfolio placeholders: (shot description, collection slug, fold, aspect)
PORTFOLIO = [
  ('Cathedral veil trailing down stone steps', 'cathedral-veils', 'f5', '3/4'),
  ('Lace edge against ivory silk', 'lace-and-detail', 'f6', '4/5'),
  ('Soft hijab drape, profile portrait', 'soft-draping', 'f2', '2/3'),
  ('Structured styling, front portrait', 'structured-styling', 'f4', '4/5'),
  ('Bride at the window before the ceremony', 'bridal-moments', 'f3', '3/4'),
  ('Classic ivory veil, three quarter view', 'timeless-elegance', 'f1', '4/5'),
  ('Veil lifted by the wind', 'cathedral-veils', 'f5', '1/1'),
  ('Embroidered hem detail', 'lace-and-detail', 'f6', '3/4'),
  ('Final pin, hands at the temple', 'bridal-moments', 'f3', '4/5'),
  ('Fingertip veil over soft draping', 'soft-draping', 'f2', '3/4'),
  ('Sculpted hijab with headpiece', 'structured-styling', 'f4', '2/3'),
  ('Timeless portrait in natural light', 'timeless-elegance', 'f1', '3/4'),
  ('Veil and train on the aisle', 'cathedral-veils', 'f5', '4/5'),
  ('Pearl and lace close up', 'lace-and-detail', 'f6', '1/1'),
  ('Getting ready, mirror reflection', 'bridal-moments', 'f3', '3/4'),
  ('Draped tulle, back view', 'soft-draping', 'f2', '4/5'),
  ('Regal evening styling', 'structured-styling', 'f4', '3/4'),
  ('Classic veil framing the face', 'timeless-elegance', 'f1', '2/3'),
]

FEATURED = [  # homepage masonry
  ('Cathedral length veil', 'Cathedral Veils', 'f5', '3/4'),
  ('Intricate lace detailing', 'Lace & Detail', 'f6', '4/5'),
  ('Soft and structured hijab styling', 'Styling', 'f2', '2/3'),
  ('Intimate bridal portrait', 'Portraits', 'f1', '4/5'),
  ('Wedding day preparation', 'Bridal Moments', 'f3', '3/4'),
  ('Veil movement', 'Cathedral Veils', 'f4', '1/1'),
  ('Fine details and craftsmanship', 'Lace & Detail', 'f6', '3/4'),
]

STAGES = [
  ('01', 'Discover', 'Share your wedding vision, preferences and inspiration.', 'We begin with you: your dress, your events, the images you keep returning to and how you want to feel when you see yourself.'),
  ('02', 'Curate', 'Explore styling possibilities and details that complement your bridal look.', 'Fabrics, veil lengths, drapes and accessories are considered together, so every choice supports the whole.'),
  ('03', 'Refine', 'Finalize the direction and prepare for the wedding day.', 'The look is settled, the timeline is set and everything you need is prepared well ahead of the day.'),
  ('04', 'Become', 'Experience a beautifully considered finishing touch to your bridal look.', 'On the day, the final fold is set. You simply step into the moment.'),
]

AREAS = [
  ('Washington DC', 'The capital and its surrounding neighborhoods'),
  ('Maryland', 'Across Maryland, from Montgomery County to Baltimore'),
  ('Virginia', 'Northern Virginia and beyond'),
  ('Destination', 'Weddings further afield, considered individually'),
]

# Testimonials: add genuine, client approved reviews only. Empty list shows a reserved state.
TESTIMONIALS = []

ARTICLES = [
  dict(slug='choosing-the-perfect-bridal-veil', cat='Veils', title='Choosing the perfect bridal veil', read='6 min read', fold='f5',
       dek='Length, edge, fabric and placement: a gentle guide to finding the veil that completes your look.',
       body=[
        ('p', 'A veil is often the last piece a bride chooses and the first thing guests notice as she walks in. It frames the face, softens the silhouette and carries the whole look into motion. Choosing well is less about trends and more about balance.'),
        ('h2', 'Start with your dress'),
        ('p', 'Look at where the interest in your dress lives. If the back is detailed with buttons or lace, a sheer veil with a clean edge lets it show through. If the dress is simple, a veil with an embroidered or scalloped edge can become the detail.'),
        ('h2', 'Consider length and setting'),
        ('p', 'Shoulder and elbow lengths feel light and easy to move in. Fingertip veils flatter almost every silhouette. Chapel and cathedral lengths bring drama and look extraordinary in long aisles and open spaces, but need a little more planning for stairs, wind and seating.'),
        ('quote', 'The right veil does not compete with the dress. It finishes the sentence.'),
        ('h2', 'Think about your hijab'),
        ('p', 'For hijabi brides, the veil sits over the styled hijab, so weight and grip matter. A lighter tulle drapes softly without pulling. Placement can sit high for a regal line, or further back for a gentler frame around the face.'),
        ('h2', 'Choose fabric with intention'),
        ('p', 'Soft tulle floats and photographs with a dreamy blur. Silk tulle has a beautiful, liquid fall. Stiffer nets hold volume. Hold each against your dress in daylight before you decide.'),
        ('h2', 'Bring it to your styling session'),
        ('p', 'Whatever you choose, bring the veil steamed and ready to your trial or consultation. Seeing it styled with your hijab is the surest way to know it is right.'),
       ]),
  dict(slug='preparing-for-your-bridal-hijab-styling-appointment', cat='Preparation', title='How to prepare for your bridal hijab styling appointment', read='5 min read', fold='f3',
       dek='A short checklist so your appointment is calm, focused and beautifully productive.',
       body=[
        ('p', 'A styling appointment is the moment your ideas become something you can see. A little preparation means the time goes into creating your look, not searching for pins.'),
        ('h2', 'Gather your inspiration'),
        ('p', 'Choose a small set of images that truly feel like you. Five thoughtful images say more than fifty saved ones. Notice what they share: a soft drape, a structured shape, a particular way the veil falls.'),
        ('h2', 'Bring everything that touches your face'),
        ('p', 'Your hijab, underscarf, veil, headpiece, pins and any jewelry you plan to wear. Styling with your real pieces shows how they behave together.'),
        ('quote', 'Wear a neckline close to your dress, so the drape can be judged honestly.'),
        ('h2', 'Think about the day itself'),
        ('p', 'How long will you wear your look? Will you pray, dance, travel between venues? Share these details, because comfort and security are as important as beauty.'),
        ('h2', 'Leave room to explore'),
        ('p', 'Come with a direction, but stay open. Sometimes the look you did not expect is the one that feels most like you.'),
       ]),
  dict(slug='coordinating-your-hijab-with-your-wedding-dress', cat='Styling', title='Coordinating your hijab with your wedding dress', read='5 min read', fold='f2',
       dek='Color, texture and neckline: how to make your hijab and dress feel like one considered look.',
       body=[
        ('p', 'When the hijab and dress are chosen together, the whole look feels effortless. When they are chosen apart, even beautiful pieces can feel disconnected. A few principles help.'),
        ('h2', 'Match the undertone, not just the color'),
        ('p', 'Ivory, champagne, cream and white each carry warm or cool undertones. Hold fabrics together in daylight. A hijab one shade warmer than a cool white dress can look grey in photographs.'),
        ('h2', 'Echo the texture'),
        ('p', 'A satin dress pairs naturally with a smooth crepe or silk hijab. A lace dress can be echoed with a lace edged veil while the hijab stays simple, so the detail does not compete.'),
        ('quote', 'Let one piece lead, and let the others listen.'),
        ('h2', 'Mind the neckline'),
        ('p', 'High necklines suit a neat, close drape. Necklines with detail at the collar may call for a styling that sits just above, so the embroidery still shows.'),
       ]),
  dict(slug='bridal-styling-considerations-for-your-nikah', cat='Nikah', title='Bridal styling considerations for your Nikah', read='4 min read', fold='f6',
       dek='Modesty, comfort and meaning: thoughtful styling for the ceremony at the heart of your wedding.',
       body=[
        ('p', 'The Nikah is the heart of the wedding, whether it is held in a masjid, at home or within a larger celebration. Its styling deserves its own thought.'),
        ('h2', 'Respect the setting'),
        ('p', 'Some venues have guidance on dress and modesty. Knowing it early lets your look honor the space while still feeling special.'),
        ('h2', 'Plan for prayer and seating'),
        ('p', 'Your styling should stay secure through prayer, sitting and greeting family. Lighter veils and well anchored pins make a real difference.'),
        ('quote', 'A Nikah look should feel serene, never fussy.'),
        ('h2', 'Two events, two looks'),
        ('p', 'If your Nikah and reception fall on the same day, consider a softer look for the ceremony and a more dramatic one for the evening, with time planned for the change.'),
       ]),
]

UPCOMING = [
  ('Veils', 'Cathedral veils and timeless bridal elegance'),
  ('Comfort', 'Creating a comfortable wedding day bridal look'),
  ('Inspiration', 'Bridal styling inspiration for DMV weddings'),
]

HOME_FAQ = []
