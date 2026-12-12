// Deterministic demo data so the CRM feels alive on first load.
let seed = 42
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const int = (a, b) => Math.floor(rand() * (b - a + 1)) + a
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const DAY = 86400000
const now = Date.now()
const daysAgo = (d, h = int(8, 18)) => {
  const t = new Date(now - d * DAY)
  t.setHours(h, int(0, 59), 0, 0)
  return t.toISOString()
}
const daysAhead = (d, h = int(9, 17)) => {
  const t = new Date(now + d * DAY)
  t.setHours(h, pick([0, 15, 30, 45]), 0, 0)
  return t.toISOString()
}

export const USERS = [
  { id: 'u1', name: 'Purna Chandra', email: 'purna@purnacrm.io', role: 'Admin', color: '#ff6a00', quota: 60000 },
  { id: 'u2', name: 'Aisha Khan', email: 'aisha@purnacrm.io', role: 'Sales Rep', color: '#ffb020', quota: 40000 },
  { id: 'u3', name: 'Marcus Lee', email: 'marcus@purnacrm.io', role: 'Sales Rep', color: '#ff8f4d', quota: 40000 },
  { id: 'u4', name: 'Sofia Rossi', email: 'sofia@purnacrm.io', role: 'SDR', color: '#e0553a', quota: 25000 },
]

export const LEAD_STATUSES = [
  { id: 'potential', label: 'Potential', color: '#8a8a8a' },
  { id: 'qualified', label: 'Qualified', color: '#ffb020' },
  { id: 'interested', label: 'Interested', color: '#ff8f4d' },
  { id: 'customer', label: 'Customer', color: '#3ddc84' },
  { id: 'bad_fit', label: 'Bad Fit', color: '#e0553a' },
]

export const OPP_STAGES = [
  { id: 'discovery', label: 'Discovery', type: 'active', probability: 10 },
  { id: 'demo', label: 'Demo Scheduled', type: 'active', probability: 30 },
  { id: 'proposal', label: 'Proposal Sent', type: 'active', probability: 55 },
  { id: 'negotiation', label: 'Negotiation', type: 'active', probability: 80 },
  { id: 'won', label: 'Won', type: 'won', probability: 100 },
  { id: 'lost', label: 'Lost', type: 'lost', probability: 0 },
]

const COMPANIES = [
  ['Northwind Traders', 'northwind.com', 'Wholesale'], ['Acme Robotics', 'acmerobotics.io', 'Manufacturing'],
  ['Bluefin Analytics', 'bluefin.ai', 'SaaS'], ['Copperleaf Studio', 'copperleaf.design', 'Agency'],
  ['Helios Energy', 'heliosenergy.co', 'Energy'], ['Lumen Health', 'lumenhealth.com', 'Healthcare'],
  ['Orbit Logistics', 'orbitlogistics.net', 'Logistics'], ['Pinecrest Realty', 'pinecrest.homes', 'Real Estate'],
  ['Quantum Ledger', 'quantumledger.finance', 'Fintech'], ['Redwood Coffee Co', 'redwoodcoffee.com', 'Retail'],
  ['Summit Fitness', 'summitfit.club', 'Fitness'], ['Tidewave Media', 'tidewave.media', 'Media'],
  ['Vertex Cloud', 'vertexcloud.dev', 'SaaS'], ['Wildflower Foods', 'wildflowerfoods.co', 'Food & Bev'],
  ['Zenith Education', 'zenithedu.org', 'Education'], ['Atlas Security', 'atlassec.com', 'Cybersecurity'],
  ['Brightpath Coaching', 'brightpath.coach', 'Coaching'], ['Cobalt Motors', 'cobaltmotors.com', 'Automotive'],
  ['Driftwood Hotels', 'driftwoodhotels.com', 'Hospitality'], ['Ember Labs', 'emberlabs.io', 'Biotech'],
  ['Falcon Freight', 'falconfreight.com', 'Logistics'], ['Granite Legal', 'granitelegal.law', 'Legal'],
  ['Harbor Insurance', 'harborins.com', 'Insurance'], ['Ironclad Builders', 'ironcladbuild.com', 'Construction'],
  ['Juniper Apparel', 'juniperapparel.shop', 'E-commerce'], ['Kestrel Drones', 'kestreldrones.com', 'Hardware'],
  ['Lighthouse Dental', 'lighthousedental.care', 'Healthcare'], ['Monarch Payroll', 'monarchpay.io', 'HR Tech'],
  ['Nova Marketing', 'novamktg.agency', 'Agency'], ['Onyx Architecture', 'onyxarch.studio', 'Architecture'],
  ['Prism VR', 'prismvr.games', 'Gaming'], ['Saffron Kitchens', 'saffronkitchens.in', 'Food & Bev'],
]
const FIRST = ['James', 'Priya', 'Liam', 'Emma', 'Noah', 'Olivia', 'Arjun', 'Ava', 'Ethan', 'Mia', 'Lucas', 'Zara', 'Mateo', 'Chloe', 'Ravi', 'Isla', 'Kenji', 'Nora', 'Omar', 'Leah', 'Diego', 'Hana', 'Felix', 'Maya']
const LAST = ['Carter', 'Sharma', 'Nguyen', 'Walker', 'Patel', 'Bennett', 'Kim', 'Garcia', 'Murphy', 'Singh', 'Brooks', 'Tanaka', 'Hughes', 'Reyes', 'Fischer', 'Okafor']
const TITLES = ['CEO', 'Founder', 'Head of Sales', 'VP Marketing', 'COO', 'Operations Manager', 'CTO', 'Procurement Lead', 'Director of Growth']
const CITIES = ['San Francisco, CA', 'Austin, TX', 'New York, NY', 'London, UK', 'Bengaluru, IN', 'Toronto, CA', 'Berlin, DE', 'Sydney, AU', 'Hyderabad, IN', 'Chicago, IL']

const NOTE_BODIES = [
  'Great intro call. They are evaluating 3 vendors and want a decision by end of quarter.',
  'Budget approved for Q1. Champion is the Head of Sales, economic buyer is the CFO.',
  'Concerned about migration effort from their current tool. Send the onboarding plan.',
  'Asked for case studies in their industry. Following up with two references.',
  'Team of 12 reps. Main pain is manual follow-ups and no visibility into pipeline.',
  'Wants a pilot for 30 days with 3 seats before committing to annual.',
]
const EMAIL_SUBJECTS = ['Quick question about your sales process', 'Following up on our call', 'Proposal for {company}', 'Re: Pricing details', 'Next steps', 'Demo recap + resources', 'Checking in']
const EMAIL_BODIES = [
  'Hi {first},\n\nThanks for taking the time to chat today. As promised, I have attached the proposal outlining the plan we discussed.\n\nLet me know if you have any questions.\n\nBest,\n{me}',
  'Hi {first},\n\nJust bumping this to the top of your inbox. Would Thursday at 2pm work for a quick 20 minute call?\n\nCheers,\n{me}',
  'Hey {first},\n\nI noticed {company} is growing the sales team. We help teams like yours close 30% more deals by automating follow ups.\n\nWorth a chat?\n\n{me}',
]
const INBOUND_BODIES = [
  'Hi,\n\nThanks for sending this over. I shared it with our CFO and we have a few questions on pricing tiers. Can we jump on a call this week?\n\nThanks,\n{first}',
  'Hey,\n\nLooks good overall. Could you send over the security questionnaire and your SOC2 report?\n\n{first}',
  'Hi there,\n\nWe are ready to move forward. What do you need from our side to get the contract started?\n\nBest,\n{first}',
  'Hello,\n\nCan we push our meeting to next week? Something urgent came up.\n\nRegards,\n{first}',
]
const CALL_OUTCOMES = ['Connected', 'Left voicemail', 'No answer', 'Connected', 'Meeting booked']
const TASK_TEXTS = ['Send proposal', 'Follow up on pricing questions', 'Call to confirm demo', 'Share case study', 'Send contract for signature', 'Check in after pilot', 'Prepare QBR deck', 'Intro to solutions engineer']

export function buildSeed() {
  seed = 42
  const leads = [], contacts = [], opportunities = [], activities = [], tasks = []

  COMPANIES.forEach(([name, url, industry], i) => {
    const leadId = 'l' + (i + 1)
    const status = pick(['potential', 'qualified', 'qualified', 'interested', 'interested', 'customer', 'bad_fit', 'potential'])
    const ownerId = pick(USERS).id
    const created = int(3, 120)
    leads.push({
      id: leadId, name, url, industry, status, ownerId,
      description: `${name} is a ${industry.toLowerCase()} company based in ${pick(CITIES)}.`,
      address: pick(CITIES),
      employees: pick(['1-10', '11-50', '51-200', '201-500', '500+']),
      source: pick(['Website', 'Referral', 'Cold outbound', 'LinkedIn', 'Webinar', 'Partner']),
      createdAt: daysAgo(created),
      starred: rand() > 0.8,
    })
    const nContacts = int(1, 3)
    const cIds = []
    for (let c = 0; c < nContacts; c++) {
      const first = pick(FIRST), last = pick(LAST)
      const cid = `c${i + 1}_${c}`
      cIds.push(cid)
      contacts.push({
        id: cid, leadId, name: `${first} ${last}`, title: pick(TITLES),
        email: `${first.toLowerCase()}@${url}`, phone: `+1 (${int(200, 989)}) ${int(200, 989)}-${int(1000, 9999)}`,
        linkedin: `linkedin.com/in/${first.toLowerCase()}${last.toLowerCase()}`,
      })
    }
    const primary = contacts.find((c) => c.id === cIds[0])
    const first = primary.name.split(' ')[0]

    // opportunities
    if (status !== 'bad_fit' && rand() > 0.15) {
      const nOpp = status === 'customer' ? int(1, 2) : 1
      for (let o = 0; o < nOpp; o++) {
        const stage = status === 'customer' ? 'won' : pick(['discovery', 'demo', 'proposal', 'negotiation', 'discovery', 'demo', 'lost'])
        const st = OPP_STAGES.find((s) => s.id === stage)
        opportunities.push({
          id: `o${i + 1}_${o}`, leadId, contactId: cIds[0], ownerId,
          value: pick([4800, 7200, 12000, 18000, 24000, 36000, 9600, 15000, 54000]),
          period: pick(['annual', 'annual', 'monthly', 'one_time']),
          stage, confidence: st.probability,
          closeDate: stage === 'won' || stage === 'lost' ? daysAgo(int(1, 60)) : daysAhead(int(3, 75)),
          note: pick(['Expansion to full team', 'Pilot → annual', 'Initial deal', 'Upsell: calling add-on', 'Multi-year contract']),
          createdAt: daysAgo(int(1, created)),
        })
      }
    }

    // activities
    const nAct = int(3, 8)
    for (let a = 0; a < nAct; a++) {
      const type = pick(['email', 'email', 'call', 'note', 'email', 'sms', 'call'])
      const d = int(0, Math.min(created, 45))
      const userId = pick(USERS).id
      const me = USERS.find((u) => u.id === userId).name.split(' ')[0]
      const pickedId = pick(cIds)
      const contact = contacts.find((c) => c.id === pickedId)
      const base = { id: uid() + a, leadId, contactId: contact.id, userId, date: daysAgo(d) }
      if (type === 'email') {
        const inbound = rand() > 0.55
        activities.push({
          ...base, type, direction: inbound ? 'inbound' : 'outbound',
          subject: pick(EMAIL_SUBJECTS).replace('{company}', name),
          body: (inbound ? pick(INBOUND_BODIES) : pick(EMAIL_BODIES)).replace(/{first}/g, contact.name.split(' ')[0]).replace(/{company}/g, name).replace(/{me}/g, me),
          read: !inbound || d > 3 || rand() > 0.5,
          opened: !inbound && rand() > 0.4,
        })
      } else if (type === 'call') {
        const outcome = pick(CALL_OUTCOMES)
        activities.push({ ...base, type, direction: rand() > 0.8 ? 'inbound' : 'outbound', duration: outcome.startsWith('Connected') || outcome === 'Meeting booked' ? int(90, 1800) : 0, outcome, body: outcome === 'Connected' ? pick(NOTE_BODIES) : '', read: true })
      } else if (type === 'sms') {
        const inbound = rand() > 0.5
        activities.push({ ...base, type, direction: inbound ? 'inbound' : 'outbound', body: inbound ? pick(['Sounds good, talk then!', 'Running 5 min late', 'Can you resend the link?', 'Thanks!']) : pick([`Hi ${first}, confirming our call tomorrow at 2pm.`, 'Just sent the proposal over, let me know!', 'Quick reminder about our demo today']), read: !inbound || d > 2 })
      } else {
        activities.push({ ...base, type, body: pick(NOTE_BODIES), read: true })
      }
    }
    // meetings
    if (rand() > 0.45) {
      activities.push({ id: uid() + 'm', leadId, contactId: cIds[0], userId: ownerId, type: 'meeting', title: pick(['Discovery call', 'Product demo', 'Pricing review', 'Kickoff', 'QBR']) + ' — ' + name, date: rand() > 0.35 ? daysAhead(int(0, 24)) : daysAgo(int(1, 20)), duration: pick([30, 45, 60]), location: pick(['Google Meet', 'Zoom', 'Office', 'Phone']), read: true })
    }
    // tasks
    if (rand() > 0.3) {
      const n = int(1, 2)
      for (let t = 0; t < n; t++) {
        const offset = int(-4, 10)
        tasks.push({ id: uid() + t, leadId, text: pick(TASK_TEXTS), due: offset < 0 ? daysAgo(-offset) : daysAhead(offset), assigneeId: pick(USERS).id, done: rand() > 0.8, createdAt: daysAgo(int(1, 10)) })
      }
    }
  })

  // status change activity for customers
  leads.filter((l) => l.status === 'customer').forEach((l) => {
    activities.push({ id: uid() + 's', leadId: l.id, type: 'status', userId: l.ownerId, body: 'Status changed from Interested → Customer', date: daysAgo(int(1, 30)), read: true })
  })

  const templates = [
    { id: 't1', name: 'Cold intro', subject: 'Quick question for {{lead.name}}', body: 'Hi {{contact.first_name}},\n\nI work with sales teams like {{lead.name}} to help them close more deals with less busywork.\n\nWould you be open to a 15 minute chat next week?\n\nBest,\n{{user.first_name}}' },
    { id: 't2', name: 'Follow up #1', subject: 'Re: {{lead.name}} + Purna', body: 'Hi {{contact.first_name}},\n\nFloating this back to the top of your inbox. Any thoughts?\n\n{{user.first_name}}' },
    { id: 't3', name: 'Demo recap', subject: 'Demo recap & next steps', body: 'Hi {{contact.first_name}},\n\nThanks for the time today! Here is a quick recap of what we covered:\n\n• Pipeline automation\n• Built-in calling & SMS\n• Reporting\n\nNext step: a 30 day pilot with your team.\n\nCheers,\n{{user.first_name}}' },
    { id: 't4', name: 'Breakup email', subject: 'Should I close your file?', body: 'Hi {{contact.first_name}},\n\nI have not heard back so I assume the timing is not right. Should I close your file for now?\n\n{{user.first_name}}' },
  ]

  const sequences = [
    {
      id: 's1', name: 'Outbound — SaaS founders', active: true, createdAt: daysAgo(40),
      steps: [
        { id: 'st1', type: 'email', delay: 0, templateId: 't1' },
        { id: 'st2', type: 'call', delay: 2, note: 'Call and reference the email' },
        { id: 'st3', type: 'email', delay: 3, templateId: 't2' },
        { id: 'st4', type: 'sms', delay: 4, note: 'Short SMS nudge' },
        { id: 'st5', type: 'email', delay: 7, templateId: 't4' },
      ],
      enrolled: contacts.slice(0, 14).map((c) => c.id), stats: { sent: 186, opened: 112, replied: 31, booked: 9 },
    },
    {
      id: 's2', name: 'Post-demo nurture', active: true, createdAt: daysAgo(25),
      steps: [
        { id: 'st6', type: 'email', delay: 0, templateId: 't3' },
        { id: 'st7', type: 'task', delay: 2, note: 'Send relevant case study' },
        { id: 'st8', type: 'call', delay: 5, note: 'Check in on pilot decision' },
      ],
      enrolled: contacts.slice(14, 22).map((c) => c.id), stats: { sent: 64, opened: 51, replied: 19, booked: 6 },
    },
    {
      id: 's3', name: 'Webinar attendees', active: false, createdAt: daysAgo(70),
      steps: [{ id: 'st9', type: 'email', delay: 0, templateId: 't1' }, { id: 'st10', type: 'email', delay: 4, templateId: 't2' }],
      enrolled: [], stats: { sent: 240, opened: 98, replied: 12, booked: 3 },
    },
  ]

  const smartViews = [
    { id: 'sv_all', name: 'All Leads', filters: {} , system: true },
    { id: 'sv_hot', name: 'Hot leads', filters: { status: ['interested', 'qualified'] } },
    { id: 'sv_mine', name: 'My leads', filters: { ownerId: 'u1' } },
    { id: 'sv_cust', name: 'Customers', filters: { status: ['customer'] } },
    { id: 'sv_star', name: 'Starred', filters: { starred: true } },
  ]

  return {
    version: 3,
    me: 'u1',
    users: USERS,
    leadStatuses: LEAD_STATUSES,
    oppStages: OPP_STAGES,
    leads, contacts, opportunities, activities, tasks, templates, sequences, smartViews,
    customFields: [
      { id: 'cf1', name: 'Employees', key: 'employees', type: 'choice' },
      { id: 'cf2', name: 'Lead Source', key: 'source', type: 'choice' },
      { id: 'cf3', name: 'Industry', key: 'industry', type: 'text' },
    ],
    integrations: { gmail: true, calendar: true, slack: false, zapier: false, stripe: false, zoom: true },
  }
}
