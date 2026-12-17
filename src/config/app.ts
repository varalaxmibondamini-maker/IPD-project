// All editable configuration lives here. No college name appears in the UI.
export const config = {
  // Optional: empty string means anyone with a Google account may sign in.
  allowedEmailDomain: '',
  // Extra emails allowed even if their domain does not match.
  allowedExtraEmails: [] as string[],
  // Admin emails (must also be allowed by the rules above).
  adminEmails: [
    'varalaxmi.lucky0912@gmail.com',
  ],
  appName: 'Green Campus',
  tagline: 'Scan, ride together, and see your campus impact grow.',
  counterEmail: 'campus-counter@example.edu',
};

export type Department = { id: string; name: string };
export const departments: Department[] = [
  { id: 'cse', name: 'Computer Science & Engineering' },
  { id: 'ece', name: 'Electronics & Communication' },
  { id: 'mech', name: 'Mechanical Engineering' },
  { id: 'civil', name: 'Civil Engineering' },
  { id: 'eee', name: 'Electrical & Electronics' },
  { id: 'it', name: 'Information Technology' },
  { id: 'mba', name: 'Management Studies' },
  { id: 'commerce', name: 'Commerce' },
  { id: 'science', name: 'Science & Humanities' },
  { id: 'other', name: 'Other / Not listed' },
];

export const years = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG', 'Faculty'];

export type Locality = { id: string; name: string; lat: number; lng: number };
// Around 28 Hyderabad localities with approximate centroids (editable).
export const localities: Locality[] = [
  { id: 'uppal', name: 'Uppal', lat: 17.3919, lng: 78.5585 },
  { id: 'kukatpally', name: 'Kukatpally', lat: 17.4512, lng: 78.4036 },
  { id: 'ameerpet', name: 'Ameerpet', lat: 17.4375, lng: 78.4483 },
  { id: 'secunderabad', name: 'Secunderabad', lat: 17.4399, lng: 78.4983 },
  { id: 'gachibowli', name: 'Gachibowli', lat: 17.4399, lng: 78.3484 },
  { id: 'madhapur', name: 'Madhapur', lat: 17.4487, lng: 78.3908 },
  { id: 'dilsukhnagar', name: 'Dilsukhnagar', lat: 17.3686, lng: 78.5119 },
  { id: 'lb-nagar', name: 'LB Nagar', lat: 17.3411, lng: 78.5493 },
  { id: 'miyapur', name: 'Miyapur', lat: 17.4932, lng: 78.3752 },
  { id: 'medchal', name: 'Medchal', lat: 17.6274, lng: 78.4199 },
  { id: 'campus-area', name: 'Campus Area', lat: 17.3921, lng: 78.5412 },
  { id: 'hitech-city', name: 'HITEC City', lat: 17.4512, lng: 78.3790 },
  { id: ' Kondapur', name: 'Kondapur', lat: 17.4595, lng: 78.3601 },
  { id: 'jubilee-hills', name: 'Jubilee Hills', lat: 17.4329, lng: 78.4081 },
  { id: 'banjara-hills', name: 'Banjara Hills', lat: 17.4170, lng: 78.4480 },
  { id: 'begumpet', name: 'Begumpet', lat: 17.4310, lng: 78.4700 },
  { id: 'sanjeev-reddy-nagar', name: 'Sanjeev Reddy Nagar', lat: 17.3850, lng: 78.5230 },
  { id: 'chaitanya-nagar', name: 'Chaitanya Nagar', lat: 17.3830, lng: 78.5340 },
  { id: 'ramakrishnapuram', name: 'Ramakrishnapuram', lat: 17.3730, lng: 78.5430 },
  { id: 'hayathnagar', name: 'Hayathnagar', lat: 17.3540, lng: 78.5670 },
  { id: 'shamshabad', name: 'Shamshabad', lat: 17.2980, lng: 78.4210 },
  { id: 'shankarpally', name: 'Shankarpally', lat: 17.5060, lng: 78.2190 },
  { id: 'kompally', name: 'Kompally', lat: 17.5570, lng: 78.4560 },
  { id: 'alwal', name: 'Alwal', lat: 17.5220, lng: 78.4320 },
  { id: 'kakatiya-nagar', name: 'Kakatiya Nagar', lat: 17.4910, lng: 78.4010 },
  { id: 'mottapally', name: 'Muttapally', lat: 17.5070, lng: 78.3930 },
  { id: ' bowenpally', name: 'Bowenpally', lat: 17.4980, lng: 78.4670 },
  { id: 'vidyanagar', name: 'Vidyanagar', lat: 17.4010, lng: 78.4820 },
];

export type Perk = { id: string; name: string; cost: number; emoji: string; description: string };
export const perks: Perk[] = [
  { id: 'coffee', name: 'Free canteen coffee', cost: 30, emoji: '☕', description: 'A warm cup on your next campus break.' },
  { id: 'sapling', name: 'Free tree sapling', cost: 40, emoji: '🌱', description: 'Grow a little green on campus or at home.' },
  { id: 'stationery', name: 'Stationery pack', cost: 75, emoji: '✏️', description: 'A handy pack for your classes.' },
];

export type BinType = 'wet' | 'dry' | 'recyclable' | 'e-waste';
export const binInfo: Record<BinType, { label: string; color: string; bg: string; text: string; reason: string }> = {
  wet: { label: 'Wet waste', color: 'green', bg: '#dcfce7', text: '#166534', reason: 'Food and garden waste can be composted.' },
  dry: { label: 'Dry waste', color: 'blue', bg: '#dbeafe', text: '#1e40af', reason: 'Non-recyclable dry waste goes here.' },
  recyclable: { label: 'Recyclable', color: 'amber', bg: '#fef3c7', text: '#92400e', reason: 'Clean paper, plastic, glass and metal can be recycled.' },
  'e-waste': { label: 'E-waste', color: 'purple', bg: '#ede9fe', text: '#5b21b6', reason: 'Electronics need special handling.' },
};

export const keywordHints: { words: string[]; bin: BinType; label: string }[] = [
  { words: ['banana', 'peel', 'fruit', 'food', 'vegetable', 'leftover', 'rice'], bin: 'wet', label: 'Banana peel, food scraps → Wet' },
  { words: ['wrapper', 'chips', 'biscuit', 'packet', 'napkin', 'diaper'], bin: 'dry', label: 'Chips wrapper, used napkin → Dry' },
  { words: ['charger', 'cable', 'phone', 'battery', 'wire', 'earphone'], bin: 'e-waste', label: 'Charger, cable, battery → E-waste' },
  { words: ['bottle', 'can', 'paper', 'newspaper', 'cardboard', 'glass'], bin: 'recyclable', label: 'Bottle, can, paper → Recyclable' },
];
