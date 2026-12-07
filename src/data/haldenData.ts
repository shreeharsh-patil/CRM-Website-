export const HALDEN_ASSETS = {
  skyFull: '/src/assets/images/itachi_twilight_clouds_1796646125167.jpg',
  skyPlaceholder: '/src/assets/images/itachi_twilight_clouds_1796646125167.jpg',
  painting: '/src/assets/images/itachi_crimson_eye_1796646125321.jpg',
  hand: '',
  statues: '/src/assets/images/itachi_shrine_ravens_1796646126887.jpg',
  nightSky: '/src/assets/images/itachi_crimson_moon_1796646128595.jpg',
  avatars:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094139_ba6408ec-3977-49ad-bba9-e0e20f5f557a.png&w=200&q=85',
} as const;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export type FeatureIconKey =
  | 'insights'
  | 'engagement'
  | 'performance'
  | 'satisfaction'
  | 'sequences'
  | 'reminders'
  | 'routing'
  | 'handoffs'
  | 'forecasts'
  | 'dashboards'
  | 'winrates'
  | 'cohorts'
  | 'calendar'
  | 'inbox'
  | 'telephony'
  | 'billing';

export interface FeatureItem {
  label: string;
  description: string;
  icon: FeatureIconKey;
}

export interface FeatureTab {
  id: 'outreach' | 'automation' | 'analytics' | 'integrations';
  label: string;
  heading: string;
  paragraph: string;
  items: [FeatureItem, FeatureItem, FeatureItem, FeatureItem];
  chartTag: string;
  bars: [number, number, number, number, number, number, number];
  highlightedDay: Weekday;
  dashedLinePercent: number;
}

export const FEATURE_TABS: readonly FeatureTab[] = [
  {
    id: 'outreach',
    label: 'Outreach',
    heading: 'Enhanced your team productivity',
    paragraph:
      'Halden is an advanced analytics tools provide insights into team performance, engagement, and satisfaction.',
    items: [
      {
        label: 'Insights',
        description: 'Surface multi-threaded buyer signals early',
        icon: 'insights',
      },
      {
        label: 'Engagement',
        description: 'Track reply velocity across every channel',
        icon: 'engagement',
      },
      {
        label: 'Performance',
        description: 'Benchmark rep activity against quota pace',
        icon: 'performance',
      },
      {
        label: 'Satisfaction',
        description: 'Capture post-call buyer sentiment live',
        icon: 'satisfaction',
      },
    ],
    chartTag: 'Interactions',
    bars: [14, 56, 74, 100, 74, 56, 56],
    highlightedDay: 'Wed',
    dashedLinePercent: 60,
  },
  {
    id: 'automation',
    label: 'Automation',
    heading: 'Automate the busywork away',
    paragraph:
      'Sequences, reminders and hand-offs run on their own, so reps spend the day talking to customers.',
    items: [
      {
        label: 'Sequences',
        description: 'Adaptive email and social follow-ups',
        icon: 'sequences',
      },
      {
        label: 'Reminders',
        description: 'Nudges triggered when deals go quiet',
        icon: 'reminders',
      },
      {
        label: 'Routing',
        description: 'Assign inbound leads in under a second',
        icon: 'routing',
      },
      {
        label: 'Hand-offs',
        description: 'Pass full deal context from SDR to AE',
        icon: 'handoffs',
      },
    ],
    chartTag: 'Tasks saved',
    bars: [40, 48, 62, 70, 96, 30, 22],
    highlightedDay: 'Fri',
    dashedLinePercent: 38,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    heading: 'See the whole pipeline clearly',
    paragraph:
      'Live dashboards show where every deal stands and which ones need attention before the week is out.',
    items: [
      {
        label: 'Forecasts',
        description: 'Weighted commit calls backed by history',
        icon: 'forecasts',
      },
      {
        label: 'Dashboards',
        description: 'Board-ready pipeline views updated live',
        icon: 'dashboards',
      },
      {
        label: 'Win rates',
        description: 'Pinpoint stage conversion bottlenecks',
        icon: 'winrates',
      },
      {
        label: 'Cohorts',
        description: 'Compare velocity by segment and source',
        icon: 'cohorts',
      },
    ],
    chartTag: 'Pipeline',
    bars: [30, 44, 58, 88, 72, 90, 64],
    highlightedDay: 'Thu',
    dashedLinePercent: 50,
  },
  {
    id: 'integrations',
    label: 'Integrations',
    heading: 'Plug into the tools you use',
    paragraph:
      'Calendar, inbox, calls and billing connect in a click and stay in sync without a single spreadsheet.',
    items: [
      {
        label: 'Calendar',
        description: 'Two-way meeting sync and booking links',
        icon: 'calendar',
      },
      {
        label: 'Inbox',
        description: 'Automatic thread capture with zero BCC',
        icon: 'inbox',
      },
      {
        label: 'Telephony',
        description: 'Native dialer logging and call transcripts',
        icon: 'telephony',
      },
      {
        label: 'Billing',
        description: 'Sync closed-won contracts to invoices',
        icon: 'billing',
      },
    ],
    chartTag: 'Syncs',
    bars: [52, 92, 66, 60, 78, 36, 44],
    highlightedDay: 'Tue',
    dashedLinePercent: 30,
  },
] as const;

export interface CustomerLogo {
  id: string;
  name: string;
  industry: string;
  headlineMetric: string;
  summary: string;
  quote: string;
  spokesperson: string;
  role: string;
}

export const CUSTOMER_LOGOS: readonly CustomerLogo[] = [
  {
    id: 'orbita',
    name: 'Orbita',
    industry: 'B2B Logistics Infrastructure',
    headlineMetric: '+38% faster enterprise deal velocity',
    summary:
      'Consolidated four regional spreadsheets and two legacy dialers into Halden across 64 account executives.',
    quote:
      'Every buyer thread, call note, and procurement milestone is visible without asking a single rep to update a field.',
    spokesperson: 'Maren Lindqvist',
    role: 'VP of Revenue Operations, Orbita',
  },
  {
    id: 'quillhub',
    name: 'Quillhub',
    industry: 'Developer Documentation Platform',
    headlineMetric: '2.4× higher outbound reply rate',
    summary:
      'Paired Halden sequences with product-usage triggers so SDRs reach technical champions right after workspace signups.',
    quote:
      'Halden turned our noisy outbound queue into quiet, high-context conversations that engineering leaders actually answer.',
    spokesperson: 'Devon Takahashi',
    role: 'Head of Sales, Quillhub',
  },
  {
    id: 'bascule',
    name: 'Bascule',
    industry: 'Industrial Treasury Software',
    headlineMetric: '94% quarterly forecast accuracy',
    summary:
      'Replaced end-of-quarter roll-up meetings with live stage-health cohorts and automated committee tracking.',
    quote:
      'Our Monday pipeline review dropped from ninety minutes to twelve because the numbers are already settled.',
    spokesperson: 'Claire Beaumont',
    role: 'Chief Revenue Officer, Bascule',
  },
  {
    id: 'tessera',
    name: 'tessera',
    industry: 'Design Systems & Licensing',
    headlineMetric: '11 hours saved per rep each week',
    summary:
      'Automated SDR-to-AE handoffs, calendar routing, and renewal reminders across North America and EMEA.',
    quote:
      'Reps stopped spending Friday afternoon logging emails and started closing renewals two weeks ahead of term.',
    spokesperson: 'Tomasz Zielinski',
    role: 'Director of Commercial Sales, tessera',
  },
  {
    id: 'monorow',
    name: 'MONOROW',
    industry: 'Supply Chain Telemetry',
    headlineMetric: '$4.2M net-new pipeline in 90 days',
    summary:
      'Unified inbox capture, telephony transcripts, and billing sync so expansion signals flow straight to account owners.',
    quote:
      'The moment an existing customer hits a usage threshold, Halden hands the AE a complete renewal brief.',
    spokesperson: 'Nadia Al-Mansoor',
    role: 'SVP Global Sales, MONOROW',
  },
  {
    id: 'interlock',
    name: 'INTERLOCK',
    industry: 'Cloud Identity & Access',
    headlineMetric: '41% shorter onboarding ramp',
    summary:
      'New enterprise hires review winning interaction patterns and live call cues directly inside each deal record.',
    quote:
      'New reps hit quota in their second month because every winning playbook lives next to the active account.',
    spokesperson: 'Graham Okafor',
    role: 'VP of Enterprise Sales, INTERLOCK',
  },
  {
    id: 'clove',
    name: 'clove',
    industry: 'Healthcare Billing Automation',
    headlineMetric: 'Zero missed follow-ups across 1,400 accounts',
    summary:
      'Connected clinic onboarding calendars, inbox threads, and Stripe billing into one auditable revenue timeline.',
    quote:
      'Nothing slips between sales and implementation anymore — the hand-off record is complete on day one.',
    spokesperson: 'Hannah Park',
    role: 'Co-Founder & COO, clove',
  },
] as const;

export interface SystemServiceStatus {
  name: string;
  region: string;
  uptime: string;
  state: 'Operational';
}

export const SYSTEM_STATUS_SERVICES: readonly SystemServiceStatus[] = [
  { name: 'CRM Core & Graph API', region: 'Global Edge', uptime: '99.99%', state: 'Operational' },
  { name: 'Inbox & Calendar Two-Way Sync', region: 'US / EU', uptime: '99.98%', state: 'Operational' },
  { name: 'Outreach Sequences & Routing', region: 'US-East', uptime: '99.99%', state: 'Operational' },
  { name: 'Pipeline Analytics Engine', region: 'Global', uptime: '99.97%', state: 'Operational' },
  { name: 'Telephony & Billing Webhooks', region: 'US / EU', uptime: '99.99%', state: 'Operational' },
] as const;
