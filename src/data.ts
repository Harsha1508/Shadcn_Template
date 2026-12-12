/* Sample data captured from https://demo.accordee.app (routes-shot) */

export const AGENTS = [
  { id: 'rune', name: 'Rune', colors: ['#F43F5E', '#F97316', '#FACC15', '#22C55E', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'] },
  { id: 'aether', name: 'Aether', colors: ['#F472B6', '#E879F9', '#FB7185', '#F9A8D4', '#EC4899', '#F0ABFC', '#FDA4AF', '#DB2777'] },
  { id: 'syntax', name: 'Syntax', colors: ['#5EEAD4', '#A5F3FC', '#86EFAC', '#99F6E4', '#67E8F9', '#A7F3D0', '#5EEAD4', '#CFFAFE'] },
  { id: 'theo', name: 'Theo', colors: ['#38BDF8', '#2DD4BF', '#60A5FA', '#5EEAD4', '#0EA5E9', '#22D3EE', '#3B82F6', '#34D399'] },
  { id: 'clara', name: 'Clara', colors: ['#A78BFA', '#C084FC', '#8B5CF6', '#DDD6FE', '#A855F7', '#C4B5FD', '#E879F9', '#7C3AED'] },
] as const;
export type AgentId = (typeof AGENTS)[number]['id'];

export const EXAMPLES = [
  'Which customers have overdue invoices, and who should I chase first?',
  'Summarise Global Dynamics Corp before my call tomorrow',
  'Which contracts renew in the next 60 days?',
  'Draft a follow-up email for the Summit Software renewal',
  'Who are our leads gone quiet this month?',
];

/* Customers in table order (mesh cycle [2,3,1,6,4,5] by index) */
const CUST: [string, string, string, string, string, string][] = [
  // name, location, flag, founder, employees, website
  ['Heritage Manufacturing', 'Berlin, Germany', '🇩🇪', 'Veronica Han', '200 - 500', 'heritage.com'],
  ['Summit Software Systems', 'San Francisco, United States', '🇺🇸', 'John Harry', '1 - 10', 'summit.com'],
  ['Quantum Innovations', 'Paris, France', '🇫🇷', 'Lily Sinh Katty', '100 - 199', 'heritage.com'],
  ['NexGen Solutions', 'Tokyo, Japan', '🇯🇵', 'Veronica Han', '500 - 1,000', 'summit.com'],
  ['Synergy Tech', 'New York, USA', '🇺🇸', 'John Harry', '200 - 500', 'heritage.com'],
  ['Apex Dynamics', 'Sydney, Australia', '🇦🇺', 'Veronica Han', '11 - 100', 'summit.com'],
  ['Fusion Networks', 'Toronto, Canada', '🇨🇦', 'John Harry', '100 - 199', 'heritage.com'],
  ['Vertex Systems', 'Cape Town, South Africa', '🇿🇦', 'Lily Sinh Katty', '500 - 1,000', 'summit.com'],
  ['Cortex Technologies', 'Rio de Janeiro, Brazil', '🇧🇷', 'Veronica Han', '11 - 100', 'heritage.com'],
  ['Pinnacle Software', 'Moscow, Russia', '🇷🇺', 'John Harry', '1 - 10', 'summit.com'],
  ['Elevate Digital', 'Beijing, China', '🇨🇳', 'Lily Sinh Katty', '200 - 500', 'heritage.com'],
  ['Hyperion Labs', 'Dubai, UAE', '🇦🇪', 'John Harry', '100 - 199', 'heritage.com'],
  ['Nimbus Data Solutions', 'Mumbai, India', '🇮🇳', 'Veronica Han', '100 - 199', 'summit.com'],
  ['Catalyst Cybernetics', 'Singapore', '🇸🇬', 'John Harry', '200 - 500', 'summit.com'],
];
const EXTRA_LOC: [string, string][] = [
  ['Seoul, South Korea', '🇰🇷'], ['Stockholm, Sweden', '🇸🇪'], ['Madrid, Spain', '🇪🇸'], ['Amsterdam, Netherlands', '🇳🇱'],
  ['Warsaw, Poland', '🇵🇱'], ['Lisbon, Portugal', '🇵🇹'], ['Vienna, Austria', '🇦🇹'], ['Oslo, Norway', '🇳🇴'],
  ['Helsinki, Finland', '🇫🇮'], ['Dublin, Ireland', '🇮🇪'], ['Zurich, Switzerland', '🇨🇭'], ['Brussels, Belgium', '🇧🇪'],
  ['Athens, Greece', '🇬🇷'], ['Prague, Czech Republic', '🇨🇿'], ['Budapest, Hungary', '🇭🇺'], ['Copenhagen, Denmark', '🇩🇰'],
];
const FOUNDERS = ['Veronica Han', 'John Harry', 'Lily Sinh Katty'];
const EMP = ['11 - 100', '100 - 199', '200 - 500', '500 - 1,000', '1 - 10'];
const MESH_CYCLE = [2, 3, 1, 6, 4, 5];

export const CUSTOMER_NAMES = [
  'Heritage Manufacturing', 'Summit Software Systems', 'Quantum Innovations', 'NexGen Solutions', 'Synergy Tech',
  'Apex Dynamics', 'Fusion Networks', 'Vertex Systems', 'Cortex Technologies', 'Pinnacle Software', 'Elevate Digital',
  'Hyperion Labs', 'Nimbus Data Solutions', 'Catalyst Cybernetics', 'InnovaTech Corp', 'Stratosphere Innovations',
  'ByteWave Technologies', 'Luminary Systems', 'EchoWare Solutions', 'TerraTech Innovations', 'Vanguard Digital',
  'Celestial Technologies', 'Matrix Networks', 'Dynamo Systems', 'Northwind Analytics', 'Polaris Cloud',
  'Fjord Robotics', 'Harbor Logistics', 'Emerald Health Tech', 'Alpine Secure', 'Vistula Software', 'Savanna Payments',
  'Lotus Commerce', 'Archipelago Labs', 'Kiwi Data Works', 'Andes Fintech', 'Cumbre Digital', 'Bosphorus Systems',
  'Negev AI', 'Oasis Ventures', 'Aurora Networks', 'Danube Cloudworks', 'Atomium Software', 'Straits Digital Labs',
  'Inca Data Systems', 'Atlas Commerce', 'Aegean Technologies', 'Vltava Interactive', 'Formosa Semiconductors',
  'Thames Creative Studio',
];

export interface Customer { name: string; location: string; flag: string; founder: string; employees: string; website: string; mesh: number }
export const CUSTOMERS: Customer[] = CUSTOMER_NAMES.map((name, i) => {
  const known = CUST.find(c => c[0] === name);
  if (known) return { name, location: known[1], flag: known[2], founder: known[3], employees: known[4], website: known[5], mesh: MESH_CYCLE[i % 6] };
  const loc = EXTRA_LOC[(i - CUST.length + EXTRA_LOC.length) % EXTRA_LOC.length];
  return { name, location: loc[0], flag: loc[1], founder: FOUNDERS[i % 3], employees: EMP[i % EMP.length], website: i % 2 ? 'summit.com' : 'heritage.com', mesh: MESH_CYCLE[i % 6] };
});

export function meshFor(name: string): number {
  const idx = CUSTOMER_NAMES.indexOf(name);
  if (idx >= 0) return MESH_CYCLE[idx % 6];
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return MESH_CYCLE[h % 6];
}
export const extraCompany = (name: string) => name;

/* Matched pixel-for-pixel against the reference captures. Names not listed fall back to a hash. */
export const PEOPLE_AVATAR: Record<string, number> = {
  'Jane Moore': 3, 'Veronica Han': 8, 'John Harry': 12, 'Lily Sinh Katty': 17, 'Oliver Okafor': 6, 'Sarah Silva': 8,
  'Priya Lindqvist': 12, 'Oliver Whitfield': 25, 'Oliver Tanaka': 7, 'Oliver Haddad': 2, 'Lucas Haddad': 20,
  'Tomás Lindqvist': 5, 'Jonas Tanaka': 21, 'Jonas Novak': 23, 'Jonas Silva': 18, 'Mei Novak': 18, 'Mei Lindqvist': 11,
};
export function avatarFor(name: string): string {
  const n = PEOPLE_AVATAR[name];
  if (n) return `avatar-${String(n).padStart(2, '0')}`;
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `avatar-${String((h % 29) + 1).padStart(2, '0')}`;
}

/* gradient avatar palettes for people without photo avatars (messages/emails use soft mesh blobs) */
export const PERSON_GRADIENTS = [
  ['#a5d8ff', '#ffd6e0'], ['#ffd9a0', '#ffafbd'], ['#b8f1cc', '#a0d8ff'], ['#e5c3ff', '#ffb3d9'],
  ['#ffe29a', '#ffa99f'], ['#c2ffd8', '#8fd3f4'], ['#fbc2eb', '#a6c1ee'], ['#fddb92', '#d1fdff'],
  ['#e0c3fc', '#8ec5fc'], ['#f6d365', '#fda085'], ['#a8edea', '#fed6e3'], ['#d4fc79', '#96e6a1'],
];
export function gradientFor(name: string): string {
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = PERSON_GRADIENTS[h % PERSON_GRADIENTS.length];
  return `radial-gradient(120% 120% at 20% 15%, ${a}, ${b} 70%)`;
}

export const money = (n: number) => '$' + n.toLocaleString('en-US');

/* ---- Leads ---- */
export interface Lead { company: string; upsell?: boolean; stage: 'New' | 'Qualified' | 'Proposal' | 'Negotiation'; value: number; prob: number; close: string; contact: string; role: string; next: string }
export const LEADS: Lead[] = [
  { company: 'NexGen Solutions', upsell: true, stage: 'Qualified', value: 70800, prob: 25, close: 'Dec 28, 2026', contact: 'Veronica Han', role: 'Founder & CEO', next: 'Show…' },
  { company: 'Tidal Apparel', stage: 'Negotiation', value: 18000, prob: 75, close: 'Nov 12, 2026', contact: 'Yara Nielsen', role: 'COO', next: 'Agree…' },
  { company: 'Sparrow Logistics', stage: 'Negotiation', value: 111360, prob: 75, close: 'Nov 3, 2026', contact: 'Uma Becker', role: 'COO', next: 'Send…' },
  { company: 'Nimbus Weather', stage: 'Proposal', value: 960, prob: 50, close: 'Nov 24, 2026', contact: 'Kenji Costa', role: 'CEO', next: 'Follo…' },
  { company: 'Juniper Legal', stage: 'Qualified', value: 7920, prob: 25, close: 'Dec 15, 2026', contact: 'Tariq Silva', role: 'VP Sales', next: 'Loop…' },
  { company: 'Glacier Cloud', stage: 'New', value: 12240, prob: 10, close: 'Dec 24, 2026', contact: 'Wen Osei', role: 'Head of Customer Success', next: 'Quali…' },
  { company: 'Evergreen Energy', stage: 'New', value: 42240, prob: 10, close: 'Dec 19, 2026', contact: 'Farah Tanaka', role: 'Head of Customer Success', next: 'Quali…' },
  { company: 'Synergy Tech', upsell: true, stage: 'Proposal', value: 19200, prob: 50, close: 'Nov 20, 2026', contact: 'John Harry', role: 'Founder & CEO', next: 'Price…' },
  { company: 'Kite Mobility', stage: 'Qualified', value: 15480, prob: 25, close: 'Nov 27, 2026', contact: 'Nadia Kowalski', role: 'Head of Operations', next: 'Send…' },
  { company: 'Foxglove Health', stage: 'New', value: 22680, prob: 10, close: 'Dec 23, 2026', contact: 'Mateo Rossi', role: 'COO', next: 'Quali…' },
  { company: 'Acme Robotics', stage: 'New', value: 88800, prob: 10, close: 'Dec 12, 2026', contact: 'Tariq Chen', role: 'Head of Finance', next: 'Quali…' },
  { company: 'Apex Dynamics', upsell: true, stage: 'Negotiation', value: 9120, prob: 75, close: 'Jan 4, 2027', contact: 'Veronica Han', role: 'Founder & CEO', next: 'Show…' },
  { company: 'Vantage Clinics', stage: 'Negotiation', value: 25560, prob: 75, close: 'Nov 2, 2026', contact: 'Kenji Osei', role: 'VP Sales', next: 'Agre…' },
  { company: 'Prism Analytics', stage: 'Proposal', value: 10440, prob: 50, close: 'Nov 17, 2026', contact: 'Yara Park', role: 'CEO', next: 'Walk…' },
  { company: 'Maple Foods', stage: 'Qualified', value: 8240, prob: 25, close: 'Dec 2, 2026', contact: 'Jonas Silva', role: 'Head of Operations', next: 'Quali…' },
  { company: 'Crescent Hotels', stage: 'New', value: 184200, prob: 10, close: 'Dec 30, 2026', contact: 'Lily Sinh Katty', role: 'Head of Revenue', next: 'Quali…' },
];

/* ---- Contracts ---- */
export interface Contract { name: string; code: string; customer: string; status: 'Active' | 'Expiring' | 'Awaiting signature' | 'Draft' | 'Ended'; value: number; start: string; renewal: string }
export const CONTRACTS: Contract[] = [
  { name: 'Scale plan subscription', code: 'CT-1001', customer: 'Global Dynamics Corp', status: 'Active', value: 47520, start: 'Mar 1, 2026', renewal: 'Mar 1, 2028' },
  { name: 'Scale plan subscription', code: 'CT-1002', customer: 'Heritage Manufacturing', status: 'Active', value: 49920, start: 'Aug 1, 2026', renewal: 'Aug 1, 2027' },
  { name: 'Starter plan subscription', code: 'CT-1003', customer: 'Summit Software Systems', status: 'Active', value: 1680, start: 'Mar 1, 2026', renewal: 'Mar 1, 2027' },
  { name: 'Growth plan subscription', code: 'CT-1004', customer: 'Quantum Innovations', status: 'Active', value: 25560, start: 'Jul 1, 2026', renewal: 'Jul 1, 2027' },
  { name: 'Premium support add-on', code: 'CT-1005', customer: 'Quantum Innovations', status: 'Awaiting signature', value: 2160, start: '—', renewal: '—' },
  { name: 'Enterprise plan subscription', code: 'CT-1006', customer: 'NexGen Solutions', status: 'Active', value: 217800, start: 'Mar 1, 2026', renewal: 'Mar 1, 2027' },
  { name: 'Scale plan subscription', code: 'CT-1007', customer: 'Synergy Tech', status: 'Active', value: 60480, start: 'Sep 1, 2026', renewal: 'Sep 1, 2027' },
  { name: 'Growth plan subscription', code: 'CT-1008', customer: 'Apex Dynamics', status: 'Active', value: 13680, start: 'Jan 1, 2026', renewal: 'Jan 1, 2028' },
  { name: 'Growth plan subscription', code: 'CT-1009', customer: 'Fusion Networks', status: 'Active', value: 41400, start: 'May 1, 2026', renewal: 'May 1, 2027' },
  { name: 'Enterprise plan subscription', code: 'CT-1010', customer: 'Vertex Systems', status: 'Active', value: 155400, start: 'Aug 1, 2026', renewal: 'Aug 1, 2028' },
  { name: 'Workflow automation add-on', code: 'CT-1011', customer: 'Vertex Systems', status: 'Draft', value: 7800, start: '—', renewal: '—' },
  { name: 'Growth plan subscription', code: 'CT-1012', customer: 'Cortex Technologies', status: 'Expiring', value: 17640, start: 'Dec 1, 2025', renewal: 'Dec 1, 2026' },
  { name: 'Starter plan subscription', code: 'CT-1013', customer: 'Pinnacle Software', status: 'Active', value: 1680, start: 'Aug 1, 2026', renewal: 'Aug 1, 2028' },
  { name: 'Scale plan subscription', code: 'CT-1014', customer: 'Elevate Digital', status: 'Active', value: 38880, start: 'May 1, 2026', renewal: 'May 1, 2028' },
  { name: 'Growth plan subscription', code: 'CT-1015', customer: 'Hyperion Labs', status: 'Active', value: 11520, start: 'Jun 1, 2026', renewal: 'Jun 1, 2027' },
  { name: 'Enterprise plan subscription', code: 'CT-1021', customer: 'Stratosphere Innovations', status: 'Expiring', value: 70560, start: 'Nov 1, 2025', renewal: 'Nov 1, 2026' },
];

/* ---- Quotes ---- */
export interface Quote { code: string; version?: string; title: string; customer: string; status: 'Viewed' | 'Viewed ×2' | 'Sent' | 'Draft' | 'Accepted' | 'Declined' | 'Expired'; total: number; sent: string; valid: string; validWarn?: string }
export const QUOTES: Quote[] = [
  { code: 'QT-1060', version: 'v2', title: 'Scale plan for Apex Dynamics', customer: 'Apex Dynamics', status: 'Viewed', total: 9576, sent: 'Oct 30, 2026', valid: 'Nov 29, 2026' },
  { code: 'QT-1058', version: 'v2', title: 'Growth plan for Umbra Security', customer: 'Umbra Security', status: 'Viewed', total: 9576, sent: 'Oct 27, 2026', valid: 'Nov 26, 2026' },
  { code: 'QT-1055', version: 'v2', title: 'Growth plan for Tidal Apparel', customer: 'Tidal Apparel', status: 'Viewed', total: 21185, sent: 'Oct 16, 2026', valid: 'Nov 15, 2026' },
  { code: 'QT-1054', title: 'Starter plan for Wildflower Bakery', customer: 'Wildflower Bakery', status: 'Viewed ×2', total: 960, sent: 'Oct 8, 2026', valid: '5 days left', validWarn: '5 days left' },
  { code: 'QT-1053', title: 'Growth plan for Vantage Clinics', customer: 'Vantage Clinics', status: 'Viewed ×2', total: 28060, sent: 'Oct 8, 2026', valid: 'Nov 7, 2026' },
  { code: 'QT-1052', title: 'Scale plan for Sparrow Logistics', customer: 'Sparrow Logistics', status: 'Viewed ×2', total: 108167, sent: 'Oct 6, 2026', valid: '3 days left', validWarn: '3 days left' },
  { code: 'QT-1063', title: 'Scale plan for Quarry Construction', customer: 'Quarry Construction', status: 'Sent', total: 68740, sent: 'Oct 25, 2026', valid: 'Nov 24, 2026' },
  { code: 'QT-1062', title: 'Growth plan for Redwood Capital', customer: 'Redwood Capital', status: 'Sent', total: 29860, sent: 'Oct 25, 2026', valid: 'Nov 24, 2026' },
  { code: 'QT-1061', title: 'Growth plan for Prism Analytics', customer: 'Prism Analytics', status: 'Sent', total: 10440, sent: 'Oct 24, 2026', valid: 'Nov 23, 2026' },
  { code: 'QT-1059', title: 'Starter plan for Nimbus Weather', customer: 'Nimbus Weather', status: 'Sent', total: 960, sent: 'Oct 23, 2026', valid: 'Nov 22, 2026' },
  { code: 'QT-1057', title: 'Growth plan for Opal Architects', customer: 'Opal Architects', status: 'Sent', total: 22660, sent: 'Oct 20, 2026', valid: 'Nov 19, 2026' },
  { code: 'QT-1056', title: 'Enterprise plan for Synergy Tech', customer: 'Synergy Tech', status: 'Sent', total: 19200, sent: 'Oct 17, 2026', valid: 'Nov 16, 2026' },
  { code: 'QT-1066', title: 'Enterprise plan for NexGen Solutions', customer: 'NexGen Solutions', status: 'Draft', total: 73300, sent: 'Not sent', valid: 'Nov 26, 2026' },
  { code: 'QT-1065', title: 'Growth plan for Juniper Legal', customer: 'Juniper Legal', status: 'Draft', total: 7920, sent: 'Not sent', valid: 'Nov 25, 2026' },
];

/* ---- Invoices ---- */
export interface Invoice { code: string; customer: string; amount: number; issued: string; dueLabel: string; contract: string }
export const INVOICES: Invoice[] = [
  { code: 'INV-00007', customer: 'Summit Software Systems', amount: 420, issued: 'Sep 1, 2026', dueLabel: '26 days late', contract: 'CT-1003' },
  { code: 'INV-00010', customer: 'Quantum Innovations', amount: 2130, issued: 'Sep 1, 2026', dueLabel: '26 days late', contract: 'CT-1004' },
  { code: 'INV-00038', customer: 'Hyperion Labs', amount: 3760, issued: 'Sep 1, 2026', dueLabel: '26 days late', contract: 'CT-1015' },
  { code: 'INV-00059', customer: 'InnovaTech Corp', amount: 100, issued: 'Sep 1, 2026', dueLabel: '26 days late', contract: 'CT-1020' },
  { code: 'INV-00150', customer: 'Archipelago Labs', amount: 2160, issued: 'Sep 1, 2026', dueLabel: '26 days late', contract: 'CT-1044' },
  { code: 'INV-00179', customer: 'Atomium Software', amount: 4280, issued: 'Sep 1, 2026', dueLabel: '26 days late', contract: 'CT-1056' },
  { code: 'INV-00029', customer: 'Elevate Digital', amount: 3240, issued: 'Aug 1, 2026', dueLabel: '57 days late', contract: 'CT-1014' },
  { code: 'INV-00086', customer: 'EchoWare Solutions', amount: 7840, issued: 'Aug 1, 2026', dueLabel: '57 days late', contract: 'CT-1027' },
  { code: 'INV-00112', customer: 'Matrix Networks', amount: 24480, issued: 'Aug 1, 2026', dueLabel: '57 days late', contract: 'CT-1031' },
  { code: 'INV-00126', customer: 'Fjord Robotics', amount: 1560, issued: 'Aug 1, 2026', dueLabel: '57 days late', contract: 'CT-1037' },
  { code: 'INV-00148', customer: 'Lotus Commerce', amount: 12960, issued: 'Aug 1, 2026', dueLabel: '57 days late', contract: 'CT-1043' },
  { code: 'INV-00008', customer: 'Quantum Innovations', amount: 2130, issued: 'Jul 1, 2026', dueLabel: '88 days late', contract: 'CT-1004' },
  { code: 'INV-00016', customer: 'Apex Dynamics', amount: 3420, issued: 'Jul 1, 2026', dueLabel: '88 days late', contract: 'CT-1008' },
  { code: 'INV-00006', customer: 'Summit Software Systems', amount: 420, issued: 'Jun 1, 2026', dueLabel: '118 days late', contract: 'CT-1003' },
  { code: 'INV-00056', customer: 'InnovaTech Corp', amount: 100, issued: 'Jun 1, 2026', dueLabel: '118 days late', contract: 'CT-1020' },
  { code: 'INV-00084', customer: 'EchoWare Solutions', amount: 7840, issued: 'Jun 1, 2026', dueLabel: '118 days late', contract: 'CT-1027' },
  { code: 'INV-00176', customer: 'Atomium Software', amount: 4280, issued: 'Jun 1, 2026', dueLabel: '118 days late', contract: 'CT-1056' },
];

/* ---- Balances ---- */
export interface Balance { customer: string; outstanding: number; overdue: number | null; current: number | null; d1: number | null; d31: number | null; d61: number | null; d90: number | null }
export const BALANCES: Balance[] = [
  { customer: 'Matrix Networks', outstanding: 24480, overdue: 24480, current: null, d1: null, d31: 24480, d61: null, d90: null },
  { customer: 'Luminary Systems', outstanding: 24360, overdue: null, current: 24360, d1: null, d31: null, d61: null, d90: null },
  { customer: 'EchoWare Solutions', outstanding: 23520, overdue: 15680, current: 7840, d1: null, d31: 7840, d61: null, d90: 7840 },
  { customer: 'Lotus Commerce', outstanding: 12960, overdue: 12960, current: null, d1: null, d31: 12960, d61: null, d90: null },
  { customer: 'Atomium Software', outstanding: 12840, overdue: 8560, current: 4280, d1: 4280, d31: null, d61: null, d90: 4280 },
  { customer: 'Oasis Ventures', outstanding: 10440, overdue: null, current: 10440, d1: null, d31: null, d61: null, d90: null },
  { customer: 'Vltava Interactive', outstanding: 9840, overdue: null, current: 9840, d1: null, d31: null, d61: null, d90: null },
  { customer: 'Polaris Cloud', outstanding: 9360, overdue: null, current: 9360, d1: null, d31: null, d61: null, d90: null },
  { customer: 'Celestial Technologies', outstanding: 9270, overdue: null, current: 9270, d1: null, d31: null, d61: null, d90: null },
  { customer: 'Catalyst Cybernetics', outstanding: 7800, overdue: null, current: 7800, d1: null, d31: null, d61: null, d90: null },
  { customer: 'Hyperion Labs', outstanding: 7520, overdue: 3760, current: 3760, d1: 3760, d31: null, d61: null, d90: null },
];

/* ---- Transactions ---- */
export interface Tx { code: string; dir: 'in' | 'out'; date: string; customer: string; invoice: string; type: 'Payment' | 'Refund'; method: string; brand: string; status: 'Succeeded' | 'Pending' }
export const TRANSACTIONS: Tx[] = [
  { code: 'TX-00178', dir: 'in', date: 'Oct 26, 2026', customer: 'Fjord Robotics', invoice: 'INV-00128', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Pending' },
  { code: 'TX-00177', dir: 'in', date: 'Oct 26, 2026', customer: 'EchoWare Solutions', invoice: 'INV-00088', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Pending' },
  { code: 'TX-00176', dir: 'in', date: 'Oct 26, 2026', customer: 'Elevate Digital', invoice: 'INV-00031', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Pending' },
  { code: 'TX-00175', dir: 'in', date: 'Oct 25, 2026', customer: 'InnovaTech Corp', invoice: 'INV-00060', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Pending' },
  { code: 'TX-00174', dir: 'in', date: 'Oct 24, 2026', customer: 'Quantum Innovations', invoice: 'INV-00011', type: 'Payment', method: 'Visa •••• 6354', brand: 'visa', status: 'Succeeded' },
  { code: 'TX-00173', dir: 'in', date: 'Oct 22, 2026', customer: 'Savanna Payments', invoice: 'INV-00146', type: 'Payment', method: 'Mastercard •••• 1346', brand: 'mc', status: 'Succeeded' },
  { code: 'TX-00172', dir: 'in', date: 'Oct 15, 2026', customer: 'Emerald Health Tech', invoice: 'INV-00133', type: 'Payment', method: 'Mastercard •••• 5064', brand: 'mc', status: 'Succeeded' },
  { code: 'TX-00171', dir: 'in', date: 'Oct 6, 2026', customer: 'ByteWave Technologies', invoice: 'INV-00068', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Succeeded' },
  { code: 'TX-00170', dir: 'in', date: 'Sep 28, 2026', customer: 'Fjord Robotics', invoice: 'INV-00127', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Succeeded' },
  { code: 'TX-00169', dir: 'in', date: 'Sep 28, 2026', customer: 'Nimbus Data Solutions', invoice: 'INV-00045', type: 'Payment', method: 'Apple Pay', brand: 'applepay', status: 'Succeeded' },
  { code: 'TX-00168', dir: 'out', date: 'Sep 27, 2026', customer: 'Thames Creative Studio', invoice: 'INV-00200', type: 'Refund', method: 'ACH via Stripe', brand: 'stripe', status: 'Succeeded' },
  { code: 'TX-00167', dir: 'in', date: 'Sep 27, 2026', customer: 'EchoWare Solutions', invoice: 'INV-00087', type: 'Payment', method: 'Mastercard •••• 1465', brand: 'mc', status: 'Succeeded' },
  { code: 'TX-00166', dir: 'in', date: 'Sep 26, 2026', customer: 'Catalyst Cybernetics', invoice: 'INV-00052', type: 'Payment', method: 'ACH via Stripe', brand: 'stripe', status: 'Succeeded' },
  { code: 'TX-00165', dir: 'out', date: 'Sep 24, 2026', customer: 'Formosa Semiconductors', invoice: 'INV-00199', type: 'Refund', method: 'Wire via Revolut', brand: 'revolut', status: 'Succeeded' },
];


/* ---- Notes ---- */
export interface NoteRow { title: string; ai?: boolean; customer: string; linked: string; linkedKind: 'meeting' | 'msg' | 'contract' | 'invoice'; content: string; author: string }
export const NOTES: NoteRow[] = [
  { title: 'Onboarding kickoff · notes', ai: true, customer: 'NexGen Solutions', linked: 'Onboarding kickoff', linkedKind: 'meeting', content: 'NexGen Solutions confirmed their priorities for the next quarter and asked for two admin seats.', author: 'Clara' },
  { title: 'Product demo · notes', ai: true, customer: 'Bosphorus Systems', linked: 'Product demo', linkedKind: 'meeting', content: 'Bosphorus Systems confirmed their priorities for the rollout and want usage reports weekly.', author: 'Rune' },
  { title: 'Reference customer', customer: 'Aegean Technologies', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Great reference customer – John offered to speak with prospects on our behalf.', author: 'John Harry' },
  { title: 'Discovery call · notes', ai: true, customer: 'Dynamo Systems', linked: 'Discovery call', linkedKind: 'meeting', content: 'Dynamo Systems confirmed their priorities for the next steps and the security review timeline.', author: 'Rune' },
  { title: 'Kickoff retro · notes', ai: true, customer: 'NexGen Solutions', linked: 'Kickoff retro', linkedKind: 'meeting', content: 'NexGen Solutions confirmed their priorities for onboarding and asked for a shorter kickoff doc.', author: 'Clara' },
  { title: 'How they like to work', customer: 'ByteWave Technologies', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'John prefers short emails and a call for anything above a small change.', author: 'Jane Moore' },
  { title: 'How they like to work', customer: 'Celestial Technologies', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Lily prefers short emails and a call for anything above a small change.', author: 'Veronica Han' },
  { title: 'Competitive evaluation', customer: 'InnovaTech Corp', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'InnovaTech Corp is evaluating a competitor for reporting and asked for our roadmap.', author: 'John Harry' },
  { title: 'Health check · notes', ai: true, customer: 'Vistula Software', linked: 'Health check', linkedKind: 'meeting', content: 'Vistula Software confirmed their priorities for the renewal and seat count for next year.', author: 'Clara' },
  { title: 'How they like to work', customer: 'Elevate Digital', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Lily prefers short emails and a call for anything above a small change.', author: 'John Harry' },
  { title: 'Budget timing', customer: 'Atomium Software', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Budget planning for next year starts in December – renewal paperwork should land before then.', author: 'John Harry' },
  { title: 'Competitive evaluation', customer: 'Harbor Logistics', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Harbor Logistics is evaluating a competitor for reporting and asked for a pricing breakdown.', author: 'Lily Sinh Katty' },
  { title: 'How they like to work', customer: 'Atlas Commerce', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Veronica prefers short emails and a call for anything above a small change.', author: 'Veronica Han' },
  { title: 'How they like to work', customer: 'Heritage Manufacturing', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Veronica prefers short emails and a call for anything above a small change.', author: 'Jane Moore' },
  { title: 'Reference customer', customer: 'Summit Software Systems', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Great reference customer – John offered to speak with prospects on our behalf.', author: 'Veronica Han' },
  { title: 'Competitive evaluation', customer: 'Global Dynamics Corp', linked: 'CT-1001 · Scale plan subscription', linkedKind: 'contract', content: 'Global Dynamics Corp is evaluating a competitor for reporting and asked for references.', author: 'Jane Moore' },
  { title: 'New finance contact', customer: 'Archipelago Labs', linked: 'Invoice INV-00150', linkedKind: 'invoice', content: 'Finance contact changed this quarter; invoices should go to the new AP inbox.', author: 'Veronica Han' },
];

/* ---- Network ---- */
export interface Person { name: string; role: string; company: string; strength: string; why: string; last: string; next: string }
export const NETWORK: Person[] = [
  { name: 'John Harry', role: 'Founder & CEO', company: 'Pinnacle Software', strength: 'Strong', why: 'Last emailed today · 1 meeting, 6 emails, 3…', last: 'Today', next: 'Wed, Oct 28, 10:20 AM' },
  { name: 'Oliver Whitfield', role: 'IT Lead', company: 'Dynamo Systems', strength: 'Strong', why: 'Last emailed 4 days ago · 1 meeting, 2 em…', last: 'Today', next: 'Wed, Oct 28, 3:30 PM' },
  { name: 'Priya Lindqvist', role: 'VP of Sales', company: 'Bosphorus Systems', strength: 'Strong', why: 'Last met yesterday · 1 meeting, 3 messag…', last: 'Yesterday', next: '—' },
  { name: 'Sarah Silva', role: 'Procurement Lead', company: 'Quantum Innovations', strength: 'Strong', why: 'Last emailed yesterday · 1 email, 3 messa…', last: 'Yesterday', next: '—' },
  { name: 'Tomás Lindqvist', role: 'Procurement Lead', company: 'Apex Dynamics', strength: 'Strong', why: 'Last emailed today · 2 emails, 6 messages …', last: 'Today', next: '—' },
  { name: 'Jonas Silva', role: 'Head of Operations', company: 'Atomium Software', strength: 'Strong', why: 'Last messaged 11 days ago · 6 messages …', last: '5 days ago', next: '—' },
  { name: 'Jonas Tanaka', role: 'Procurement Lead', company: 'Harbor Logistics', strength: 'Strong', why: 'Last messaged 4 days ago · 3 emails, 1 me…', last: '4 days ago', next: '—' },
  { name: 'John Harry', role: 'Founder & CEO', company: 'Summit Software Systems', strength: 'Strong', why: 'Last emailed yesterday · 2 emails, 6 messa…', last: 'Yesterday', next: '—' },
  { name: 'Veronica Han', role: 'Founder & CEO', company: 'NexGen Solutions', strength: 'Strong', why: 'Last met today · 2 meetings in the last 30 …', last: 'Today', next: 'Tue, Nov 3, 9:00 AM' },
  { name: 'Oliver Okafor', role: 'IT Lead', company: 'NexGen Solutions', strength: 'Strong', why: 'Last emailed today · 2 emails, 3 messages …', last: 'Today', next: '—' },
  { name: 'John Harry', role: 'Founder & CEO', company: 'EchoWare Solutions', strength: 'Strong', why: 'Last messaged 5 days ago · 3 emails, 6 m…', last: '5 days ago', next: '—' },
  { name: 'Oliver Tanaka', role: 'IT Lead', company: 'Elevate Digital', strength: 'Strong', why: 'Last messaged 4 days ago · 6 messages i…', last: '4 days ago', next: '—' },
  { name: 'Sarah Silva', role: 'Procurement Lead', company: 'Alpine Secure', strength: 'Strong', why: 'Last messaged yesterday · 2 emails, 3 me…', last: 'Yesterday', next: '—' },
  { name: 'Mei Novak', role: 'VP of Sales', company: 'Polaris Cloud', strength: 'Strong', why: 'Last messaged 2 weeks ago · 1 email, 1 m…', last: 'Today', next: '—' },
];

/* ---- Helpdesk ---- */
export interface Ticket { code: string; subject: string; customer: string; requester: string; status: 'Open' | 'New' | 'On hold' | 'Pending' | 'Solved'; priority: 'Urgent' | 'High' | 'Normal' | 'Low'; target: string; targetTone: 'red' | 'orange' | 'grey' }
export const TICKETS: Ticket[] = [
  { code: 'TK-1139', subject: 'API returns 429 too many requests', customer: 'NexGen Solutions', requester: 'Oliver Okafor', status: 'Open', priority: 'Urgent', target: 'Late 15h', targetTone: 'red' },
  { code: 'TK-1155', subject: 'Two-factor codes not arriving', customer: 'Straits Digital Labs', requester: 'Lucas Haddad', status: 'New', priority: 'High', target: 'Late 1h', targetTone: 'red' },
  { code: 'TK-1135', subject: "Can't sign in after the password reset", customer: 'Straits Digital Labs', requester: 'Lucas Haddad', status: 'Open', priority: 'High', target: 'Late 19h', targetTone: 'red' },
  { code: 'TK-1146', subject: 'Dashboard cards disappeared', customer: 'Harbor Logistics', requester: 'Jonas Tanaka', status: 'Open', priority: 'Normal', target: 'Late 5h', targetTone: 'red' },
  { code: 'TK-1141', subject: 'Need a W-9 and a vendor form', customer: 'Dynamo Systems', requester: 'Oliver Whitfield', status: 'Open', priority: 'Normal', target: 'Late 9h', targetTone: 'red' },
  { code: 'TK-1137', subject: 'Can we pay this invoice in two parts?', customer: 'Hyperion Labs', requester: 'Mei Lindqvist', status: 'Open', priority: 'Normal', target: 'Late 2h', targetTone: 'red' },
  { code: 'TK-1136', subject: 'CSV import fails at row 214', customer: 'Dynamo Systems', requester: 'Oliver Whitfield', status: 'Open', priority: 'Normal', target: 'Late 19h', targetTone: 'red' },
  { code: 'TK-1148', subject: 'Need a W-9 and a vendor form', customer: 'Vertex Systems', requester: 'Jonas Novak', status: 'Open', priority: 'Low', target: 'Late 2h', targetTone: 'red' },
  { code: 'TK-1138', subject: 'Can we pay this invoice in two parts?', customer: 'Atomium Software', requester: 'Jonas Silva', status: 'Open', priority: 'Low', target: 'Late 11m', targetTone: 'red' },
  { code: 'TK-1151', subject: 'API returns 429 too many requests', customer: 'Bosphorus Systems', requester: 'Priya Lindqvist', status: 'Open', priority: 'Urgent', target: 'Solve in 2h', targetTone: 'orange' },
  { code: 'TK-1131', subject: 'Workspace is very slow this morning', customer: 'Apex Dynamics', requester: 'Tomás Lindqvist', status: 'Open', priority: 'Urgent', target: 'Solve in 7h', targetTone: 'orange' },
  { code: 'TK-1159', subject: 'How do we add a new teammate?', customer: 'Dynamo Systems', requester: 'Oliver Whitfield', status: 'New', priority: 'Low', target: 'Reply in 3m', targetTone: 'orange' },
  { code: 'TK-1123', subject: 'Workspace is very slow this morning', customer: 'Polaris Cloud', requester: 'Mei Novak', status: 'On hold', priority: 'Urgent', target: 'Paused', targetTone: 'grey' },
  { code: 'TK-1120', subject: 'API returns 429 too many requests', customer: 'Aegean Technologies', requester: 'Oliver Haddad', status: 'On hold', priority: 'Urgent', target: 'Paused', targetTone: 'grey' },
];

/* ---- Documents ---- */
export interface Doc { title: string; company: string; type: string; desc: string; by: string; when: string }
export const DOCUMENTS: Doc[] = [
  { title: 'Master services agreement', company: 'Quantum Innovations', type: 'PDF', desc: 'Signed MSA covering scope, liability caps and a 30-day termination clause.', by: 'Jane Moore', when: 'Today' },
  { title: 'Usage export', company: 'Pinnacle Software', type: 'CSV', desc: 'Daily active users and API calls for the last 90 days, by workspace.', by: 'Lily Sinh Katty', when: 'Today' },
  { title: 'Meeting notes', company: 'ByteWave Technologies', type: 'DOCX', desc: 'Quarterly check-in: their champion is changing roles next month.', by: 'John Harry', when: 'Yesterday' },
  { title: 'Security questionnaire', company: 'Dynamo Systems', type: 'DOCX', desc: 'Completed vendor security review: SOC 2 Type II, SSO and data retention.', by: 'Veronica Han', when: 'Yesterday' },
  { title: 'Kickoff deck', company: 'Vistula Software', type: 'PPTX', desc: 'Goals, success metrics and owners agreed in the kickoff session.', by: 'Jane Moore', when: 'Oct 25' },
  { title: 'Q3 business review', company: 'Bosphorus Systems', type: 'PPTX', desc: 'Usage is up 18% on last quarter. Three expansion opportunities flagged.', by: 'Lily Sinh Katty', when: 'Oct 24' },
  { title: 'Onboarding plan', company: 'Inca Data Systems', type: 'DOCX', desc: 'Six-week rollout: admin setup, data import, team training schedule.', by: 'John Harry', when: 'Oct 23' },
  { title: 'Forecast model', company: 'Summit Software Systems', type: 'XLSX', desc: 'Seat growth forecast for the next four quarters, with renewal assumptions.', by: 'Veronica Han', when: 'Oct 22' },
  { title: 'Renewal proposal', company: 'Cortex Technologies', type: 'PDF', desc: 'Two options: renew at the current seat count, or move to annual billing.', by: 'Jane Moore', when: 'Oct 21' },
  { title: 'Purchase order', company: 'Stratosphere Innovations', type: 'PDF', desc: 'Purchase order for the annual subscription. Net-30 terms agreed.', by: 'Lily Sinh Katty', when: 'Oct 20' },
  { title: 'Pricing breakdown', company: 'Matrix Networks', type: 'XLSX', desc: 'Seat pricing by tier with the 12% multi-year discount applied.', by: 'John Harry', when: 'Oct 19' },
  { title: 'Data processing addendum', company: 'Alpine Secure', type: 'PDF', desc: 'GDPR addendum with standard contractual clauses for EU processing.', by: 'Veronica Han', when: 'Oct 18' },
  { title: 'Master services agreement', company: 'Cumbre Digital', type: 'PDF', desc: 'Signed MSA covering scope, liability caps and a 30-day termination clause.', by: 'Jane Moore', when: 'Oct 17' },
  { title: 'Usage export', company: 'Straits Digital Labs', type: 'CSV', desc: 'Daily active users and API calls for the last 90 days, by workspace.', by: 'Lily Sinh Katty', when: 'Oct 16' },
  { title: 'Meeting notes', company: 'Heritage Manufacturing', type: 'DOCX', desc: 'Quarterly check-in: their champion is changing roles next month.', by: 'John Harry', when: 'Oct 15' },
  { title: 'Security questionnaire', company: 'Vertex Systems', type: 'DOCX', desc: 'Completed vendor security review: SOC 2 Type II, SSO and data retention.', by: 'Veronica Han', when: 'Oct 14' },
  { title: 'Kickoff deck', company: 'InnovaTech Corp', type: 'PPTX', desc: 'Goals, success metrics and owners agreed in the kickoff session.', by: 'Jane Moore', when: 'Oct 13' },
];

/* ---- Workflows ---- */
export interface Workflow { name: string; on: boolean; trigger: string; schedule: string; steps: string[]; connect?: boolean; last: string }
export const WORKFLOWS: Workflow[] = [
  { name: 'Renewal reminders', on: true, trigger: 'Renewal within 60 days', schedule: 'Every morning 08:00', steps: ['task', 'mail', 'agent', 'bell'], last: '9:00 AM' },
  { name: 'Chase overdue invoices', on: true, trigger: 'Invoice becomes overdue', schedule: 'Every morning 08:00', steps: ['task', 'doc', 'bell'], last: '8:00 AM' },
  { name: 'Welcome new customers', on: true, trigger: 'Contract is signed', schedule: 'When it happens', steps: ['task', 'mail', 'doc', 'bell'], last: 'Never' },
  { name: 'Weekly pipeline digest', on: false, trigger: 'Every week', schedule: 'Mon 08:00', steps: ['agent', 'link'], connect: true, last: 'Never' },
  { name: 'Route new leads', on: true, trigger: 'Lead created', schedule: 'When it happens', steps: ['task', 'bell'], last: 'Yesterday' },
  { name: 'Warm up cold relationships', on: true, trigger: 'No contact for 14 days', schedule: 'Every morning 08:00', steps: ['task', 'bell'], last: '9:00 AM' },
  { name: 'Chase quiet leads', on: true, trigger: 'Lead quiet for 7 days', schedule: 'Every morning 08:00', steps: ['task', 'agent'], last: '9:00 AM' },
  { name: 'Call when a quote is viewed twice', on: true, trigger: 'Quote viewed 2 times', schedule: 'When it happens', steps: ['task', 'bell'], last: 'Yesterday' },
  { name: 'Nudge quotes before they end', on: true, trigger: 'Quote ends in 3 days', schedule: 'Every morning 08:00', steps: ['task', 'agent'], last: '9:00 AM' },
  { name: 'Route billing tickets to Finance', on: true, trigger: 'Ticket comes in', schedule: 'When it happens', steps: ['bell'], last: '10:00 AM' },
  { name: 'Escalate Enterprise tickets about to breach', on: true, trigger: 'Ticket is due soon or late', schedule: 'Every hour', steps: ['task', 'agent'], last: '10:00 AM' },
  { name: 'Enterprise renewal plan', on: true, trigger: 'Renewal within 90 days', schedule: 'Every morning 08:00', steps: ['task', 'agent'], last: '9:00 AM' },
  { name: 'Flag manual renewals', on: true, trigger: 'Renewal within 30 days', schedule: 'Every morning 08:00', steps: ['task', 'doc', 'bell'], last: '8:00 AM' },
  { name: 'Big renewals to finance', on: true, trigger: 'Renewal within 60 days', schedule: 'Every morning 08:00', steps: ['link'], connect: true, last: 'Yesterday' },
  { name: 'Escalate 30-day overdue', on: true, trigger: 'Invoice becomes overdue', schedule: 'Every morning 08:00', steps: ['task', 'agent'], last: '9:00 AM' },
  { name: 'Large overdue amounts', on: true, trigger: 'Invoice becomes overdue', schedule: 'Every morning 08:00', steps: ['task', 'agent'], last: '8:00 AM' },
  { name: 'Friendly payment reminder', on: false, trigger: 'Invoice becomes overdue', schedule: 'Every morning 08:00', steps: ['mail'], last: 'Oct 15' },
];

/* ---- Inbox ---- */
export interface InboxItem { icon: 'user' | 'clock' | 'alarm' | 'refresh' | 'check'; tone: 'grey' | 'orange' | 'red'; title: string; detail: string; chip?: string; chipKind?: 'company' | 'invoice'; time: string }
export const INBOX: InboxItem[] = [
  { icon: 'user', tone: 'grey', title: 'TK-1160 assigned to you', detail: 'Can we pay this invoice in two parts? · Luminary Systems', chip: 'Luminary Systems', time: '10:25 AM' },
  { icon: 'clock', tone: 'orange', title: 'Reply TK-1159 within 3m', detail: 'How do we add a new teammate? · Dynamo Systems · unassigned', chip: 'Dynamo Systems', time: '10:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'TK-1155 missed its first reply target', detail: 'Two-factor codes not arriving · Straits Digital Labs', chip: 'Straits Digital Labs', time: '10:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'TK-1137 missed its resolution target', detail: 'Can we pay this invoice in two parts? · Hyperion Labs', chip: 'Hyperion Labs', time: '9:18 AM' },
  { icon: 'refresh', tone: 'orange', title: 'CT-1037 renews in 35 days', detail: 'Growth plan subscription with Fjord Robotics – $18,720 a year.', chip: 'Fjord Robotics', time: '9:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'INV-00029 is 57 days overdue', detail: 'Elevate Digital owes $3,240 on this invoice.', chip: 'Elevate Digital', time: '8:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'INV-00086 is 57 days overdue', detail: 'EchoWare Solutions owes $7,840 on this invoice.', chip: 'EchoWare Solutions', time: '8:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'INV-00112 is 57 days overdue', detail: 'Matrix Networks owes $24,480 on this invoice.', chip: 'Matrix Networks', time: '8:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'INV-00126 is 57 days overdue', detail: 'Fjord Robotics owes $1,560 on this invoice.', chip: 'Fjord Robotics', time: '8:00 AM' },
  { icon: 'alarm', tone: 'red', title: 'INV-00148 is 57 days overdue', detail: 'Lotus Commerce owes $12,960 on this invoice.', chip: 'Lotus Commerce', time: '8:00 AM' },
  { icon: 'check', tone: 'grey', title: 'Due today: Chase payment for INV-00007', detail: 'Summit Software Systems · owner Veronica Han', chip: 'INV-00007', chipKind: 'invoice', time: '8:00 AM' },
  { icon: 'check', tone: 'grey', title: 'Due today: Chase payment for INV-00016', detail: 'Apex Dynamics · owner Veronica Han', chip: 'INV-00016', chipKind: 'invoice', time: '8:00 AM' },
  { icon: 'check', tone: 'grey', title: 'Due today: Chase payment for INV-00056', detail: 'InnovaTech Corp · owner John Harry', chip: 'INV-00056', chipKind: 'invoice', time: '8:00 AM' },
];

/* ---- Messages ---- */
export interface Conversation { name: string; company: string; group: string; subject: string; preview: string; time: string; unread?: boolean }
export const CONVERSATIONS: Conversation[] = [
  { name: 'Veronica Han', company: 'Heritage Manufacturing', group: 'TODAY', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: '5:00 AM' },
  { name: 'Veronica …', company: 'Formosa Semiconductors', group: 'YESTERDAY', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Yesterday', unread: true },
  { name: 'Sarah Silva', company: 'Alpine Secure', group: 'YESTERDAY', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Yesterday', unread: true },
  { name: 'Priya Lindqvist', company: 'Bosphorus Systems', group: 'YESTERDAY', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Yesterday', unread: true },
  { name: 'John Har…', company: 'Summit Software Systems', group: 'YESTERDAY', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Yesterday', unread: true },
  { name: 'Veronica Han', company: 'Cumbre Digital', group: 'YESTERDAY', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Yesterday', unread: true },
  { name: 'Oliver Okafor', company: 'NexGen Solutions', group: 'THIS WEEK', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Sun', unread: true },
  { name: 'John Harry', company: 'Savanna Payments', group: 'THIS WEEK', subject: 'Quarterly check-in', preview: 'Thursday at 2pm is perfect. Thanks!', time: 'Sun' },
];

/* ---- Emails ---- */
export interface EmailRow { name: string; count?: number; starred?: boolean; subject: string; preview: string; company?: string; time: string; unread?: boolean; clip?: boolean; group: string }
export const EMAILS: EmailRow[] = [
  { name: 'John Harry', count: 4, starred: true, subject: 'Contract extension: two options for 2027', preview: 'Marta has gone through the terms and is happy with them…', company: 'Pinnacle Software', time: '8:12 AM', clip: true, group: 'TODAY' },
  { name: 'Veronica Han', subject: 'Renewal before November 1', preview: "Our Scale plan ends on November 1 and I haven't seen the…", company: 'Matrix Networks', time: '7:55 AM', unread: true, group: 'TODAY' },
  { name: 'Oliver Okafor', count: 2, subject: 'SSO setup before the kickoff', preview: 'Good idea, Oliver. Have an Okta admin on the call and the list…', company: 'NexGen Solutions', time: '7:30 AM', group: 'TODAY' },
  { name: 'Priya Raman', subject: 'Intro: Accordee for Northpeak Labs?', preview: "Lucas Kim at Quantum suggested I reach out. We're a 60-…", time: 'Yesterday', unread: true, group: 'YESTERDAY' },
  { name: 'Mei Lindqvist', subject: 'Signed: workflow automation add-on', preview: "Signed copy attached. We're excited to get started. Wh…", company: 'Hyperion Labs', time: 'Yesterday', unread: true, clip: true, group: 'YESTERDAY' },
  { name: 'John Harry', count: 2, subject: 'Payment reminder: INV-00007', preview: 'Sorry about this. Our card expired and the payments…', company: 'Summit Software Systems', time: 'Yesterday', unread: true, group: 'YESTERDAY' },
];

/* ---- Meetings ---- */
export interface MeetingEvent { title: string; day: number; start: number; dur: number; time: string; company?: string; agent: AgentId; color: string }
export const MEETINGS: MeetingEvent[] = [
  { title: 'Implementation…', day: 0, start: 10, dur: 0.75, time: '', agent: 'syntax', color: '#1baf7a' },
  { title: 'Onboarding …', day: 1, start: 9.5, dur: 0.75, time: '9:30 AM – 10:15 AM', agent: 'aether', color: '#1baf7a' },
  { title: 'Contract ext…', day: 2, start: 10.33, dur: 0.67, time: '10:20 AM – 11:00 AM', company: 'Pinnacle Software', agent: 'rune', color: '#1baf7a' },
  { title: 'Expansion pl…', day: 5, start: 10, dur: 1, time: '10:00 AM – 11:00 AM', company: 'Quantum Innovations', agent: 'aether', color: '#2a78d6' },
  { title: 'Renewal check-in', day: 3, start: 11, dur: 0.5, time: '', agent: 'clara', color: '#8b5cf6' },
  { title: 'Security revi…', day: 4, start: 13, dur: 1, time: '1:00 PM – 2:00 PM', company: 'Vistula Software', agent: 'rune', color: '#8b5cf6' },
  { title: 'Quarterly bu…', day: 1, start: 14, dur: 1, time: '2:00 PM – 3:00 PM', company: 'Quantum Innovations', agent: 'rune', color: '#2a78d6' },
  { title: 'Support esc…', day: 2, start: 15, dur: 0.75, time: '', agent: 'clara', color: '#8b5cf6' },
  { title: 'Pricing disc…', day: 3, start: 15.5, dur: 0.75, time: '3:30 PM – 4:15 PM', agent: 'theo', color: '#2a78d6' },
  { title: 'Product demo', day: 0, start: 16, dur: 0.75, time: '4:00 PM – 4:45 PM', agent: 'rune', color: '#1baf7a' },
];
export const UP_NEXT = [
  { title: 'Quarterly business review', when: 'Today · 2:00 PM', company: 'Quantum Innovations', agent: 'rune' as AgentId, color: '#2a78d6' },
  { title: 'Contract extension meeting', when: 'Wed, Oct 28 · 10:20 AM', company: 'Pinnacle Software', agent: 'rune' as AgentId, color: '#1baf7a' },
  { title: 'Support escalation', when: 'Wed, Oct 28 · 3:00 PM', company: 'Dynamo Systems', agent: 'clara' as AgentId, color: '#8b5cf6' },
  { title: 'Renewal check-in', when: 'Thu, Oct 29 · 11:00 AM', company: 'ByteWave Technologies', agent: 'syntax' as AgentId, color: '#8b5cf6' },
];

/* ---- Tasks ---- */
export interface Task { title: string; sub: string; due: string; dueTone: 'red' | 'orange' | 'grey'; owner: string; group: string }
export const TASKS: Task[] = [
  { title: 'Chase payment for INV-00006', sub: 'Invoice INV-00006 · overdue', due: '2 days late', dueTone: 'red', owner: 'Veronica Han', group: 'Overdue' },
  { title: 'Chase payment for INV-00010', sub: 'Invoice INV-00010 · overdue', due: '2 days late', dueTone: 'red', owner: 'John Harry', group: 'Overdue' },
  { title: 'Chase payment for INV-00038', sub: 'Invoice INV-00038 · overdue', due: '2 days late', dueTone: 'red', owner: 'Lily Sinh Katty', group: 'Overdue' },
  { title: 'Chase payment for INV-00084', sub: 'Invoice INV-00084 · overdue', due: '2 days late', dueTone: 'red', owner: 'John Harry', group: 'Overdue' },
  { title: 'Chase payment for INV-00126', sub: 'Invoice INV-00126 · overdue', due: '2 days late', dueTone: 'red', owner: 'John Harry', group: 'Overdue' },
  { title: 'Chase payment for INV-00176', sub: 'Invoice INV-00176 · overdue', due: '2 days late', dueTone: 'red', owner: 'John Harry', group: 'Overdue' },
  { title: 'Follow up on signature for CT-1019', sub: 'Premium support add-on · sent', due: 'Yesterday', dueTone: 'red', owner: 'Veronica Han', group: 'Overdue' },
  { title: 'Follow up on signature for CT-1055', sub: 'Workflow automation add-on · sent', due: 'Yesterday', dueTone: 'red', owner: 'Veronica Han', group: 'Overdue' },
  { title: 'Chase payment for INV-00007', sub: 'Invoice INV-00007 · overdue', due: 'Today', dueTone: 'orange', owner: 'Veronica Han', group: 'Today' },
  { title: 'Chase payment for INV-00016', sub: 'Invoice INV-00016 · overdue', due: 'Today', dueTone: 'orange', owner: 'Veronica Han', group: 'Today' },
  { title: 'Chase payment for INV-00056', sub: 'Invoice INV-00056 · overdue', due: 'Today', dueTone: 'orange', owner: 'John Harry', group: 'Today' },
  { title: 'Chase payment for INV-00066', sub: 'Invoice INV-00066 · overdue', due: 'Today', dueTone: 'orange', owner: 'John Harry', group: 'Today' },
  { title: 'Chase payment for INV-00096', sub: 'Invoice INV-00096 · overdue', due: 'Today', dueTone: 'orange', owner: 'Veronica Han', group: 'Today' },
  { title: 'Chase payment for INV-00136', sub: 'Invoice INV-00136 · overdue', due: 'Today', dueTone: 'orange', owner: 'Lily Sinh Katty', group: 'Today' },
  { title: 'Send renewal proposal to Matrix Networks', sub: 'CT-1031 · Scale plan', due: 'Today', dueTone: 'orange', owner: 'Jane Moore', group: 'Today' },
  { title: 'Prepare QBR deck for Quantum Innovations', sub: 'Quarterly business review', due: 'Tomorrow', dueTone: 'grey', owner: 'Jane Moore', group: 'Upcoming' },
  { title: 'Review security questionnaire from Dynamo', sub: 'Dynamo Systems · DOCX', due: 'Tomorrow', dueTone: 'grey', owner: 'John Harry', group: 'Upcoming' },
];

/* ---- Memory ---- */
export interface MemoryRow { agents: AgentId[]; title: string; excerpt: string; group: string; msgs: number; when: string }
export const MEMORY: MemoryRow[] = [
  { agents: ['rune'], title: 'Generate a quarterly sales report for Acme Corp', excerpt: 'I found 2 companies named Acme. Which one do you prefer?', group: 'Today', msgs: 6, when: '9:12 AM' },
  { agents: ['rune', 'syntax'], title: 'Analyze customer feedback trends for Q2', excerpt: 'Onboarding speed came up in 38% of comments, up from 22% in Q1.', group: 'Today', msgs: 9, when: '7:40 AM' },
  { agents: ['rune', 'aether', 'syntax', 'theo', 'clara'], title: 'Create follow up reminders for overdue invoices', excerpt: 'Created 8 reminder tasks, one per overdue invoice, owned by each account owner.', group: 'Yesterday', msgs: 12, when: '4:05 PM' },
  { agents: ['rune', 'aether', 'clara'], title: "Identify top 5 leads from last month's campaign", excerpt: 'Top lead is Hyperion Labs: 4 visits to pricing and a demo request.', group: 'Yesterday', msgs: 7, when: '11:20 AM' },
  { agents: ['rune', 'clara'], title: 'Prepare weekly sync agenda for the Design team', excerpt: 'Agenda drafted: launch review, icon set handoff, Q4 hiring.', group: 'Previous 7 days', msgs: 4, when: 'Oct 24' },
  { agents: ['rune'], title: 'Summarise the CT-1021 renewal terms', excerpt: 'Renews Nov 1 at $70,560 a year, auto-renew off, 5% escalation clause.', group: 'Previous 7 days', msgs: 3, when: 'Oct 23' },
  { agents: ['rune'], title: 'Draft a payment reminder for INV-00006', excerpt: "Here's a friendly reminder you can send to Summit Software Systems.", group: 'Previous 7 days', msgs: 5, when: 'Oct 22' },
  { agents: ['rune', 'syntax'], title: 'Which customers are most at risk of churning?', excerpt: 'Three accounts stand out: low usage, overdue invoices and no renewal reply.', group: 'Previous 7 days', msgs: 8, when: 'Oct 21' },
];

/* ---- Whiteboards ---- */
export interface Board { title: string; company: string; when: string; owner: string; notes: { x: number; y: number; w: number; c: string }[] }
const np = (arr: [number, number, number, string][]) => arr.map(([x, y, w, c]) => ({ x, y, w, c }));
export const BOARDS: Board[] = [
  { title: 'Quantum Innovations QBR', company: 'Quantum Innovations', when: '3 h ago', owner: 'Jane Moore', notes: np([[30, 22, 52, '#bcd6f7'], [88, 22, 52, '#b9e8c7'], [146, 22, 52, '#f7e3a1'], [30, 52, 52, '#d9ccf7'], [88, 52, 52, '#e3e3e3'], [146, 52, 52, '#e3e3e3']]) },
  { title: 'Pinnacle Software account plan', company: 'Pinnacle Software', when: '8 h ago', owner: 'Jane Moore', notes: np([[24, 16, 46, '#f7e3a1'], [76, 16, 46, '#bcd6f7'], [128, 16, 46, '#f7e3a1'], [180, 16, 46, '#f5c6c6'], [24, 52, 46, '#b9e8c7'], [76, 76, 46, '#b9e8c7'], [128, 76, 46, '#d9ccf7'], [180, 16, 46, '#f5c6c6']]) },
  { title: 'Aurora Networks renewal plan', company: 'Aurora Networks', when: 'Yesterday', owner: 'John Harry', notes: np([[28, 20, 48, '#bcd6f7'], [84, 20, 48, '#d9ccf7'], [140, 20, 48, '#f7e3a1'], [196, 20, 48, '#b9e8c7'], [28, 66, 48, '#e3e3e3'], [84, 66, 48, '#e3e3e3'], [140, 66, 48, '#f5c6c6']]) },
  { title: 'Hyperion Labs mutual action plan', company: 'Hyperion Labs', when: 'Yesterday', owner: 'Veronica Han', notes: np([[26, 18, 48, '#bcd6f7'], [82, 18, 48, '#d9ccf7'], [138, 18, 48, '#f7e3a1'], [194, 18, 48, '#b9e8c7'], [26, 62, 48, '#e3e3e3'], [82, 62, 48, '#f5c6c6'], [138, 62, 48, '#f7d9b0']]) },
  { title: 'Q4 pipeline review', company: 'No customer', when: 'Yesterday', owner: 'Lily Sinh Katty', notes: np([[30, 20, 50, '#bcd6f7'], [88, 20, 50, '#d9ccf7'], [146, 20, 50, '#f7e3a1'], [204, 20, 50, '#b9e8c7'], [30, 66, 50, '#f5c6c6'], [146, 66, 50, '#b9e8c7']]) },
  { title: 'Synergy Tech stakeholder map', company: 'Synergy Tech', when: '2 days ago', owner: 'Jane Moore', notes: np([[26, 16, 58, '#b9e8c7'], [92, 16, 58, '#f5c6c6'], [26, 52, 58, '#b9e8c7'], [92, 52, 58, '#f7e3a1'], [26, 88, 58, '#bcd6f7']]) },
  { title: 'Vertex Systems · Expansion and upsell map', company: 'Vertex Systems', when: '2 days ago', owner: 'John Harry', notes: np([[28, 22, 54, '#b9e8c7'], [90, 22, 54, '#bcd6f7'], [152, 22, 54, '#d9ccf7'], [214, 22, 54, '#f7e3a1']]) },
  { title: 'Summit onboarding · week 4 check-in', company: 'Summit Software Systems', when: '3 days ago', owner: 'Jane Moore', notes: np([[22, 20, 70, '#b9e8c7'], [100, 20, 70, '#f7d9b0'], [178, 20, 70, '#bcd6f7']]) },
  { title: 'NexGen Solutions · Deal review', company: 'NexGen Solutions', when: '3 days ago', owner: 'Veronica Han', notes: np([[28, 24, 50, '#b9e8c7'], [86, 24, 50, '#f7e3a1'], [144, 24, 50, '#d9ccf7'], [202, 24, 50, '#f7d9b0']]) },
];

/* ---- Apps (64) ---- */
export interface AppInfo { name: string; tag?: string; connected?: boolean; headline: string; desc: string; category: string; icon?: string; hue: number }
export const APPS: AppInfo[] = [
  { name: 'Stripe MCP', tag: 'Essential', connected: true, headline: 'Import payments and refunds into Transactions', desc: 'Manage your payments seamlessly with Stripe MCP. This platform allows you to handle transactions, track revenue, and analyze financial data all in one place.', category: 'Recommended', icon: '/apps/stripe.png', hue: 260 },
  { name: 'Slack', connected: true, headline: 'Post workflow updates and alerts to channels', desc: 'Connect with your team effortlessly using Slack. This messaging app enables real time communication, file sharing, and collaboration across channels.', category: 'Recommended', icon: '/apps/slack.png', hue: 340 },
  { name: 'Notion', tag: 'Workspace', headline: 'Publish digests and link pages to records', desc: 'Connect Notion to organize your documents, projects, and notes alongside your CRM agents.', category: 'Recommended', icon: '/apps/notion.png', hue: 0 },
  { name: 'Email inbox', connected: true, headline: 'Thread customer emails into Messages', desc: 'Connect a shared mailbox so customer emails thread into Messages automatically and replies go out from your own address.', category: 'Recommended', hue: 220 },
  { name: 'Google Calendar', connected: true, headline: 'Book check-ins and see meetings on records', desc: 'Organize your schedule efficiently with Google Calendar. Sync your events, set reminders, and share your calendar with others to stay on top of your commitments.', category: 'Collaboration', icon: '/apps/gcal.png', hue: 210 },
  { name: 'Jira Work Management', headline: 'Plan onboarding projects for business teams', desc: 'Run onboarding and account projects for non-engineering teams in Jira Work Management.', category: 'Collaboration', hue: 215 },
  { name: 'Linear', headline: 'Turn customer feedback into Linear issues', desc: 'Send customer requests to Linear and know which accounts are waiting on each issue.', category: 'Collaboration', hue: 240 },
  { name: 'Dropbox', headline: 'Attach Dropbox files to records', desc: 'Store contracts, proposals and onboarding files in Dropbox and attach them to records.', category: 'Collaboration', hue: 215 },
  { name: 'OneDrive', headline: 'Attach OneDrive files to records', desc: 'Keep files in OneDrive and link them to the customers and contracts they belong to.', category: 'Collaboration', hue: 205 },
  { name: 'OneNote', headline: 'File meeting notes under customers', desc: 'Write meeting notes in OneNote and see them on the customer profile.', category: 'Collaboration', hue: 270 },
  { name: 'Microsoft Word', headline: 'Generate contracts and proposals as Word files', desc: 'Create proposals and contract documents in Word, filled in from CRM data.', category: 'Collaboration', hue: 215 },
  { name: 'Microsoft Excel', tag: 'Essential', headline: 'Export tables and sync spreadsheets', desc: 'Create and analyze spreadsheets with Microsoft Excel. Utilize powerful formulas, pivot tables, and data visualization tools to gain insights.', category: 'Collaboration', icon: '/apps/excel.png', hue: 145 },
  { name: 'Microsoft PowerPoint', headline: 'Build QBR decks from account data', desc: 'Turn account data into PowerPoint decks for quarterly business reviews.', category: 'Collaboration', hue: 18 },
  { name: 'Adobe Acrobat', headline: 'Send contracts for e-signature', desc: 'Send contracts for signature with Adobe Acrobat Sign and track them from Awaiting signature to Active.', category: 'Collaboration', hue: 0 },
  { name: 'Asana', headline: 'Create onboarding projects when contracts are signed', desc: 'Plan onboarding and delivery work in Asana, started straight from a signed contract.', category: 'Collaboration', hue: 350 },
  { name: 'Jira', headline: 'Link customer requests to Jira issues', desc: 'Connect customer feature requests and bugs to the Jira issues your engineers work on.', category: 'Collaboration', hue: 215 },
  { name: 'Trello', headline: 'Turn CRM tasks into Trello cards', desc: 'Keep lightweight boards in Trello and send CRM tasks to them with one click.', category: 'Collaboration', hue: 205 },
  { name: 'Confluence', headline: 'Attach account plans and docs to customers', desc: 'Keep account plans, playbooks and meeting notes in Confluence, linked to the right customer.', category: 'Collaboration', hue: 215 },
  { name: 'Google Drive', headline: 'Attach Drive files to customers and contracts', desc: 'Store signed PDFs, proposals and decks in Google Drive and attach them to records.', category: 'Collaboration', hue: 45 },
  { name: 'Evernote', headline: 'Save meeting notes to customer profiles', desc: 'Write meeting notes in Evernote and file them under the customer they belong to.', category: 'Collaboration', hue: 130 },
  { name: 'Figma', headline: 'Share design files with customers from the CRM', desc: "Share mockups and proposals designed in Figma with the customers you're working with.", category: 'Collaboration', hue: 270 },
  { name: 'Framer', headline: 'Turn Framer form sign-ups into customers', desc: "Send leads from your Framer site's forms straight into Customers with the page they came from.", category: 'Collaboration', hue: 230 },
  { name: 'Webflow', headline: 'Sync Webflow forms and CMS with your CRM', desc: 'Capture Webflow form leads and publish customer stories to your Webflow CMS.', category: 'Collaboration', hue: 250 },
  { name: 'Airtable', headline: 'Sync customers and contracts with Airtable bases', desc: 'Keep an Airtable base in step with your customers and contracts for planning and reporting.', category: 'Collaboration', hue: 200 },
  { name: 'ClickUp', headline: 'Turn signed contracts into ClickUp projects', desc: 'Start onboarding projects in ClickUp when a contract is signed and see their progress on the customer.', category: 'Collaboration', hue: 280 },
  { name: 'monday.com', headline: 'Run onboarding boards in monday.com', desc: 'Create monday.com items for new customers and keep their status visible on the customer profile.', category: 'Collaboration', hue: 350 },
  { name: 'Workflowy', headline: 'Keep account plans as Workflowy outlines', desc: 'Link Workflowy outlines to customers so account plans and meeting notes are one click away.', category: 'Collaboration', hue: 30 },
  { name: 'Microsoft 365', headline: 'Use Word, Excel and Outlook with your CRM', desc: 'Connect Microsoft 365 once to use Word, Excel, PowerPoint and Outlook across the CRM.', category: 'Collaboration', hue: 215 },
  { name: 'Adobe Creative Cloud', headline: 'Share brand assets and proposals from Creative Cloud', desc: 'Attach Creative Cloud files to customers and keep proposal designs and brand assets in one place.', category: 'Collaboration', hue: 350 },
  { name: 'Webhooks', headline: 'Send CRM events to any URL as JSON', desc: 'Send CRM events – new contracts, payments, overdue invoices – to any URL as JSON, and use them as workflow actions.', category: 'Development', hue: 200 },
  { name: 'CSV import', headline: 'Import customers and contracts from a spreadsheet', desc: 'Bring customers, contacts and contracts in from a spreadsheet with column mapping and a preview.', category: 'Development', hue: 140 },
  { name: 'REST API', headline: 'Read and write records with scoped API keys', desc: 'Read and write every record from your own code with scoped API keys.', category: 'Development', hue: 260 },
  { name: 'Statuspage', headline: 'Warn account owners about incidents', desc: 'Show which customers are affected when your Statuspage reports an incident.', category: 'Development', hue: 150 },
  { name: 'Opsgenie', headline: 'Alert owners when key accounts are affected', desc: 'Route Opsgenie alerts to account owners when an incident touches their customers.', category: 'Development', hue: 0 },
  { name: 'GitHub', headline: 'Link customer requests to GitHub issues', desc: 'Connect GitHub issues and releases to the customers who asked for them.', category: 'Development', hue: 220 },
  { name: 'GitLab', headline: 'Link customer requests to GitLab issues', desc: 'Connect GitLab issues and merge requests to the customers waiting on them.', category: 'Development', hue: 25 },
  { name: 'Zapier', headline: 'Connect the CRM to 7,000+ apps without code', desc: 'Trigger Zaps from CRM events and create records from any app Zapier supports.', category: 'Development', hue: 30 },
  { name: 'Amazon Web Services', headline: 'Stream CRM events to AWS', desc: 'Send CRM events to Amazon EventBridge and back up records and documents to S3.', category: 'Development', hue: 35 },
  { name: 'OpenAI', headline: 'Use your own OpenAI key for Rune', desc: 'Bring your own OpenAI API key so agents run on your account, with usage shown in Settings.', category: 'Development', hue: 160 },
  { name: 'Jira Service Management', headline: 'See service requests and SLAs on customers', desc: 'Track customer service requests in Jira Service Management and see them beside every account.', category: 'CRM', hue: 215 },
  { name: 'Google Workspace', headline: 'Sign in with Google and sync your directory', desc: 'Let your team sign in with Google and keep members in sync with your Workspace directory.', category: 'CRM', hue: 210 },
  { name: 'Intercom', headline: 'Bring support conversations into Messages', desc: 'Answer customers in Intercom and see the whole conversation history on their CRM profile.', category: 'CRM', hue: 215 },
  { name: 'Zendesk', headline: 'See open tickets on every customer', desc: 'Track support tickets in Zendesk and spot accounts with open issues before renewals.', category: 'CRM', hue: 120 },
  { name: 'Outlook', headline: 'Sync Outlook email and meetings', desc: 'Use your Outlook mailbox and calendar with the CRM instead of a shared inbox.', category: 'Emails', hue: 215 },
  { name: 'Mailchimp', headline: 'Sync customers to Mailchimp audiences', desc: 'Keep Mailchimp audiences in sync with your customer list and tags.', category: 'Emails', hue: 50 },
  { name: 'QuickBooks', headline: 'Sync invoices and payments with QuickBooks', desc: 'Keep invoices and payments in QuickBooks in step with your contracts and balances.', category: 'Finance', hue: 130 },
  { name: 'FreshBooks', headline: 'Send invoices through FreshBooks', desc: 'Bill customers from FreshBooks and see what each one owes in the CRM.', category: 'Finance', hue: 200 },
  { name: 'Shopify', headline: 'Bring Shopify customers and orders in', desc: "Connect your Shopify store to see each customer's orders and lifetime value.", category: 'Finance', hue: 140 },
  { name: 'PayPal', headline: 'Collect invoice payments with PayPal', desc: 'Let customers pay invoices with PayPal and see those payments land in Transactions.', category: 'Finance', hue: 215 },
  { name: 'Wise', headline: 'Track international bank transfers', desc: 'Receive payments in many currencies with Wise and see each transfer next to the invoice it pays.', category: 'Finance', hue: 150 },
  { name: 'Google Meet', connected: true, headline: 'Schedule customer calls with a Meet link', desc: 'Create Google Meet links for meetings you schedule in Accordee and keep each call next to the customer it was with.', category: 'Communication', hue: 140 },
  { name: 'Microsoft Teams', connected: true, headline: 'Schedule customer calls on Teams', desc: 'Create Teams meetings from Accordee for customers on Microsoft 365, with the call logged on their profile.', category: 'Communication', hue: 240 },
  { name: 'Discord', headline: 'Post updates to your community server', desc: 'Keep customer communities on Discord and hear about account activity where your team already talks.', category: 'Communication', hue: 235 },
  { name: 'Zoom', connected: true, headline: 'Log calls and attach recordings to customers', desc: 'Run customer calls on Zoom and keep every meeting next to the account it was about.', category: 'Communication', hue: 215 },
  { name: 'Loom', headline: 'Send video walkthroughs from Messages', desc: 'Record quick video walkthroughs and send them to customers without scheduling a call.', category: 'Communication', hue: 260 },
  { name: 'Telegram', headline: 'Get alerts and reply to customers on Telegram', desc: 'Send workflow alerts to Telegram chats and reply to customers without leaving the CRM.', category: 'Communication', hue: 200 },
];

/* ---- Home dashboard chart data ---- */
export const HOME_MONTHS = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
export const HOME_COLLECTED = [77490, 32985, 339120, 298650, 283840, 305460, 262153, 70940, 93360, 300788, 309771, 14540];
export const HOME_INVOICED = [77490, 33420, 339120, 302930, 279560, 305460, 262170, 83580, 98910, 352710, 349500, 119670];
export const HOME_PLAN_MONTHS = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
export const HOME_PLAN = {
  Starter: [283, 200, 480, 720, 440, 200],
  Growth: [42150, 13620, 17040, 63828, 16513, 2940],
  Scale: [96120, 57120, 75840, 80840, 95178, 11400],
  Enterprise: [123600, 0, 0, 155400, 197640, 0],
};
export const HOME_PAYMENTS = [7, 6, 9, 9, 14, 15, 20, 12, 16, 24, 19, 4];
export const RENEWALS = [
  ['Stratosphere Innovations', 'CT-1021 · $70,560 / yr', 'Expiring'],
  ['Vanguard Digital', 'CT-1029 · $51,360 / yr', 'Expiring'],
  ['Matrix Networks', 'CT-1031 · $97,920 / yr', 'Expiring'],
  ['Aurora Networks', 'CT-1052 · $36,360 / yr', 'Expiring'],
  ['Danube Cloudworks', 'CT-1054 · $17,280 / yr', 'Expiring'],
  ['Vltava Interactive', 'CT-1063 · $118,080 / yr', 'Expiring'],
  ['Cortex Technologies', 'CT-1012 · $17,640 / yr', 'Expiring'],
  ['Fjord Robotics', 'CT-1037 · $18,720 / yr', 'Expiring'],
  ['Luminary Systems', 'CT-1025 · $97,440 / yr', 'Active'],
  ['Harbor Logistics', 'CT-1038 · $277,200 / yr', 'Active'],
  ['Kiwi Data Works', 'CT-1045 · $720 / yr', 'Active'],
  ['Oasis Ventures', 'CT-1050 · $41,760 / yr', 'Active'],
] as const;
export const PREVIOUS_CHATS = [
  { title: 'Generate a quarterly sales report for Acme Corp', agents: ['rune'] as AgentId[] },
  { title: 'Analyze customer feedback trends for Q2', agents: ['rune', 'syntax'] as AgentId[] },
  { title: 'Create follow up reminders for overdue invoices', agents: ['rune', 'aether', 'syntax', 'theo', 'clara'] as AgentId[] },
  { title: "Identify top 5 leads from last month's campaign", agents: ['rune', 'aether', 'clara'] as AgentId[] },
];
