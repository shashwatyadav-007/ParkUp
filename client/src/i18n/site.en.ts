// Says only what ParkUp does today. Anything else must be marked as planned.
export const siteEn = {
  nav: {
    home: 'Home',
    marketplace: 'Marketplace',
    platform: 'SaaS Platform',
    owners: 'For Parking Owners',
    about: 'About',
    contact: 'Contact',
    app: 'Get App',
    account: 'Login / Register',
    menu: 'Menu',
    skip: 'Skip to content',
  },
  available: 'Available',
  planned: 'Planned',
  hero: {
    title: 'Parking in Bengaluru, settled before you leave',
    text: 'Search by area, landmark or metro station, see the estimated cost, and reserve your exact slot for a car or two-wheeler.',
    plan: 'Type of parking',
    hourly: 'Hourly',
    monthly: 'Monthly',
    where: 'Where do you want to park?',
    example: 'For example Indiranagar or 560038',
    submit: 'Find parking',
    popular: 'Popular areas',
    picture: 'Illustration of a covered car park',
  },
  demo: 'ParkUp is in development. All parking places shown are demonstration data, and nothing is charged.',
  benefits: {
    heading: 'Why ParkUp',
    items: [
      {
        title: 'Find it quickly',
        text: 'Filter by vehicle, price, opening hours, EV charging, security and accessibility.',
      },
      {
        title: 'Your slot is really yours',
        text: 'Two people can never hold the same slot for the same time. The booking system rules it out.',
      },
      {
        title: 'The cost, line by line',
        text: 'See hourly, peak and daily rates and charging fees before you reserve.',
      },
      {
        title: 'Up-to-date availability',
        text: 'Slot availability is checked again every few seconds while you choose.',
      },
      {
        title: 'Bookings in one place',
        text: 'References, QR codes, history and cancellation, for each of your vehicles.',
      },
      {
        title: 'English and Kannada',
        text: 'Change the language at any time. ParkUp remembers it.',
      },
    ],
  },
  how: {
    heading: 'How it works',
    steps: [
      { title: 'Search', text: 'Enter an area, landmark, PIN code or metro station.' },
      { title: 'Choose', text: 'Pick a time and the exact slot, and check the estimated cost.' },
      { title: 'Reserve', text: 'The slot is held for five minutes while you confirm.' },
      { title: 'Park', text: 'Keep your booking reference and QR code at hand.' },
    ],
  },
  app: {
    heading: 'A mobile app is planned',
    text: 'There is no app to download yet. The website already works on your phone, including search, booking and your QR code.',
    link: 'More about the app',
    how: 'Until then, add ParkUp to your home screen: open this site in your phone’s browser and choose “Add to home screen” in its menu.',
    open: 'Open the marketplace',
  },
  testimonials: {
    heading: 'What we hope to hear',
    note: 'Sample content. These are not real customers or reviews.',
    items: [
      { text: 'I knew where I would park before I left home.', who: 'Sample driver' },
      { text: 'The price on the screen was easy to understand.', who: 'Sample commuter' },
      { text: 'I can see which slots are booked this evening.', who: 'Sample parking operator' },
    ],
  },
  plans: {
    heading: 'Plans for parking operators',
    note: 'Planned. Prices and limits have not been decided, and no plan can be bought yet.',
    items: [
      { name: 'Starter', text: 'For a single small parking place.' },
      { name: 'Growth', text: 'For several facilities and a small team.' },
      { name: 'Enterprise', text: 'For large operators with their own requirements.' },
    ],
  },
  faq: {
    heading: 'Questions and answers',
    items: [
      {
        q: 'Are these real parking places?',
        a: 'No. They are demonstration data, marked as such, so that the platform can be tried out.',
      },
      {
        q: 'Do I have to pay?',
        a: 'No. ParkUp shows an estimate and takes no payment.',
      },
      {
        q: 'Do I need an account?',
        a: 'Not yet. A booking belongs to the browser that made it, so clearing your cookies loses it. Accounts are planned.',
      },
      {
        q: 'Can I cancel?',
        a: 'Yes, until the booking starts. The slot is free again at once.',
      },
      {
        q: 'What happens if I do not confirm in time?',
        a: 'The slot is released after five minutes, and others can book it.',
      },
    ],
  },
  owners: {
    title: 'Turn unused parking into bookings',
    text: 'Offices, malls, apartments and plot owners can tell us about their parking space. We will contact you when listings open.',
    cta: 'List your parking space',
    benefitsHeading: 'What ParkUp offers owners',
    benefits: [
      { title: 'Your rates', text: 'Hourly, daily and peak rates for each type of vehicle.' },
      { title: 'Your hours', text: 'Bookings are accepted only while you are open.' },
      {
        title: 'Every slot under control',
        text: 'Number your slots and take any of them out of service.',
      },
    ],
    stepsHeading: 'How onboarding will work',
    steps: [
      { title: 'Tell us about it', text: 'Send the form below.' },
      { title: 'Verification', text: 'We check the place and your right to offer it.' },
      { title: 'Go live', text: 'Only verified parking places are published.' },
    ],
    revenueHeading: 'What can I earn?',
    revenue:
      'We cannot promise an amount: it depends on your location, rates and occupancy. Commission has not been decided.',
    faq: [
      {
        q: 'Can I register and manage my own facility today?',
        a: 'Not yet. Owner accounts, document checks and payouts are planned. Today a ParkUp administrator manages facilities.',
      },
      { q: 'What does it cost?', a: 'That has not been decided. Sending this form costs nothing.' },
    ],
    formHeading: 'List your parking space',
    message: 'Where is it, and how many vehicles fit?',
  },
  platform: {
    title: 'Run your parking from one place',
    text: 'ParkUp is also software for parking operators: slots, rates, bookings and occupancy.',
    cta: 'Talk to us',
    featuresHeading: 'What it can do',
    features: [
      { title: 'Floors and numbered slots', isReady: true },
      { title: 'Hourly, daily and peak rates, and EV charging fees', isReady: true },
      { title: 'Opening hours that bookings must respect', isReady: true },
      { title: 'Bookings, and search by reference', isReady: true },
      { title: 'Occupancy, counted from bookings', isReady: true },
      { title: 'A login for every operator and their staff', isReady: false },
      { title: 'Check-in and check-out', isReady: false },
      { title: 'Online payments, invoices and payouts', isReady: false },
      { title: 'Revenue reports', isReady: false },
    ],
    formHeading: 'Tell us what you need',
    message: 'How many facilities and slots do you run?',
  },
  about: {
    title: 'About ParkUp',
    paragraphs: [
      'ParkUp is being built for Bengaluru: for people who drive to work, shop, visit or catch a train, and for those who have parking to offer.',
      'It starts with one promise that has to be kept technically, not just in words: a slot that you reserved is not given to anyone else for that time.',
      'ParkUp is in development. We say openly what works and what is still planned, and we do not show invented ratings, earnings or traffic.',
    ],
  },
  contact: {
    title: 'Contact',
    text: 'Questions, problems or ideas? Send us a message.',
    message: 'Your message',
  },
  account: {
    title: 'Login and registration',
    text: 'Accounts are not available yet. You can search and book without one: your bookings and vehicles belong to this browser.',
    warning: 'Clearing your cookies or changing to another device loses access to them.',
  },
  enquiry: {
    name: 'Your name',
    email: 'Email',
    phone: 'Mobile number (optional)',
    submit: 'Send',
    sending: 'Sending…',
    sent: 'Thank you. Your message has reached us.',
    privacy: 'We use these details only to answer you.',
  },
  footer: {
    product: 'Product',
    company: 'Company',
    legal: 'Legal',
    privacy: 'Privacy',
    terms: 'Terms',
    status: 'System status',
    admin: 'Administration',
    made: 'Made for Bengaluru.',
  },
};

export type SiteMessages = typeof siteEn;
