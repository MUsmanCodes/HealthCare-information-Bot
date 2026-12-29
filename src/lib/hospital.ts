// Demo hospital data used by every page, the chat and the management screens.
const photo = (id: string) => (w: number, h: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=faces&w=${w}&h=${h}&q=75`;
export const photos = {
  doctor: photo('1758691463582-11aea602cd4a'), surgery: photo('1640876777002-badf6aee5bcc'), checkup: photo('1631558556874-1d127211f574'),
  consult: photo('1758691462126-2ee47c8bf9e7'), booking: photo('1758691463384-771db2f192b3'),
};
export const rs = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;

export interface Doctor { name: string; role: string; dept: string; degree: string; years: number; branch: string; days: number[]; when: string; start: number; end: number; hours: string; price: number; fee: string; about: string; photo: (w: number, h: number) => string }
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const doc = (name: string, role: string, dept: string, degree: string, years: number, branch: string, days: number[], start: number, end: number, price: number, about: string, pic: string): Doctor => ({
  name, role, dept, degree, years, branch, days, start, end, price, about, fee: rs(price), hours: `${hour(start)} - ${hour(end)}`, when: days.map((d) => dayNames[d]).join(', '), photo: photo(pic),
});
export const doctors: Doctor[] = [
  doc('Dr. Bilal Ahmed', 'Cardiologist', 'Heart care', 'MBBS, FCPS Cardiology', 12, 'Islamabad E-11', [1, 2, 3, 4], 10, 15, 3000, 'Blood pressure, chest discomfort, heart checkups and ECG.', '1612349316228-5942a9b489c2'),
  doc('Dr. Ayesha Khan', 'Pediatrician', 'Child care', 'MBBS, FCPS Pediatrics', 9, 'Islamabad E-11', [1, 3, 5], 11, 17, 2000, 'Newborn care, vaccination, fever and growth checks.', '1659353888906-adb3e0041693'),
  doc('Dr. Usman Tariq', 'Neurologist', 'Brain and nerves', 'MBBS, FCPS Neurology', 10, 'Wah Cantt', [1, 2, 4], 12, 17, 3000, 'Migraine, dizziness, epilepsy and nerve pain.', '1659353887222-630895f23cc5'),
  doc('Dr. Imran Qureshi', 'General Physician', 'General care', 'MBBS, MRCP', 25, 'Wah Cantt', [1, 2, 3, 4, 5, 6], 9, 14, 1500, 'Fever, flu, stomach problems, diabetes and general checkups.', '1758691461516-7e716e0ca135'),
  doc('Dr. Sana Malik', 'Gynecologist', 'Women and pregnancy', 'MBBS, FCPS Gynecology', 14, 'Islamabad E-11', [2, 4, 6], 10, 16, 2500, 'Pregnancy checkups, ultrasound advice and women\'s health.', '1758691462651-611d730c5272'),
  doc('Dr. Hina Raza', 'Dentist', 'Dental care', 'BDS, FCPS Dentistry', 8, 'Wah Cantt', [1, 3, 5, 6], 14, 19, 1800, 'Tooth pain, filling, cleaning and braces advice.', '1559839734-2b71ea197ec2'),
  doc('Dr. Hamza Sheikh', 'Orthopedic Surgeon', 'Bones and joints', 'MBBS, FCPS Orthopedics', 11, 'Islamabad E-11', [1, 3, 4, 6], 15, 20, 2800, 'Back, knee and shoulder pain, fractures and sports injuries.', '1712215544003-af10130f8eb3'),
  doc('Dr. Mahnoor Javed', 'Dermatologist', 'Skin and hair', 'MBBS, FCPS Dermatology', 7, 'Islamabad E-11', [2, 3, 5], 12, 18, 2500, 'Acne, rash, itching, hair fall and skin allergy.', '1757125736482-328a3cdd9743'),
  doc('Dr. Faisal Mehmood', 'ENT Specialist', 'Ear, nose and throat', 'MBBS, FCPS ENT', 13, 'Wah Cantt', [1, 2, 4, 6], 10, 15, 2200, 'Ear pain, blocked nose, sinus, tonsils and hearing problems.', '1637059824899-a441006a6875'),
  doc('Dr. Sadia Akram', 'Eye Specialist', 'Eye care', 'MBBS, FCPS Ophthalmology', 10, 'Islamabad E-11', [1, 4, 5], 9, 14, 2300, 'Eye test, glasses, redness, cataract and diabetic eye checks.', '1623854767648-e7bb8009f0db'),
  doc('Dr. Kamran Yousaf', 'Gastroenterologist', 'Stomach and liver', 'MBBS, FCPS Gastroenterology', 12, 'Wah Cantt', [2, 3, 5], 14, 19, 2800, 'Acidity, stomach pain, liver problems and hepatitis.', '1622253692010-333f2da6031d'),
  doc('Dr. Rabia Siddiqui', 'Psychiatrist', 'Mental health', 'MBBS, FCPS Psychiatry', 9, 'Islamabad E-11', [2, 4, 6], 13, 18, 2600, 'Stress, anxiety, low mood and sleep problems.', '1713865467253-ce0ac8477d34'),
];

export const branches = [
  { name: 'Islamabad E-11', address: 'Near E-11 Markaz, Sector E-11/2, Islamabad', phone: '(051) 000-0011', hours: 'Open 24 hours', lat: 33.697603, lng: 72.971038 },
  { name: 'Wah Cantt', address: 'Officers Colony, Wah Cantt', phone: '(051) 000-0022', hours: '8 AM to 10 PM', lat: 33.7774812, lng: 72.7311438 },
].map((b) => ({ ...b, map: `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`, embed: `https://www.google.com/maps?q=${b.lat},${b.lng}&z=15&output=embed` }));

export const medicines = ([
  ['Paracetamol 500mg', 'Pain and fever', 40, false], ['Ibuprofen 400mg', 'Pain and fever', 90, false], ['Aspirin 81mg', 'Heart', 60, true], ['Amoxicillin 500mg', 'Antibiotic', 280, true],
  ['Azithromycin 250mg', 'Antibiotic', 350, true], ['Atorvastatin 20mg', 'Heart', 420, true], ['Lisinopril 10mg', 'Blood pressure', 310, true], ['Metformin 500mg', 'Diabetes', 180, true],
  ['Cetirizine 10mg', 'Allergy', 70, false], ['Loratadine 10mg', 'Allergy', 95, false], ['Albuterol inhaler', 'Breathing', 650, true], ['ORS sachet', 'Stomach', 30, false],
  ['Antacid syrup', 'Stomach', 160, false], ['Digital thermometer', 'Equipment', 550, false], ['Face masks, 50', 'Equipment', 300, false], ['First aid kit', 'Equipment', 1200, false],
] as [string, string, number, boolean][]).map(([name, kind, price, rx]) => ({ name, kind, price, rx }));

export const labTests = ([
  ['Complete blood count (CBC)', 800, 'No fasting needed', 'Same day'], ['Blood sugar, fasting', 400, 'Do not eat for 8 hours', 'Same day'], ['HbA1c, 3-month sugar', 1500, 'No fasting needed', 'Next day'],
  ['Lipid profile', 1600, 'Do not eat for 10 to 12 hours', 'Next day'], ['Liver function test', 1700, 'Ask your doctor about fasting', 'Next day'], ['Kidney function test', 1500, 'No fasting needed', 'Next day'],
  ['Thyroid profile', 2400, 'No fasting needed', '2 days'], ['Vitamin D', 3000, 'No fasting needed', '2 days'], ['Dengue NS1', 1800, 'No fasting needed', 'Same day'], ['Urine test', 350, 'Morning sample is best', 'Same day'],
  ['ECG', 1000, 'Wear loose clothes', 'Same day'], ['Chest X-ray', 1400, 'Tell staff if you may be pregnant', 'Same day'],
] as [string, number, string, string][]).map(([name, price, prep, ready]) => ({ name, price, prep, ready }));

export type Status = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export interface Booking { id: string; patientName: string; email?: string; doctorName: string; branchName: string; appointmentDate: string; appointmentTime?: string; tokenNumber: string; userId: string; createdAt: string; status: Status }
export interface Order { id: string; type: 'pharmacy' | 'lab'; name: string; email?: string; items: string; total: number; branchName: string; date: string; tokenNumber: string; userId: string; createdAt: string; status: Status }
export interface Review { id: string; name: string; doctor: string; rating: number; text: string; createdAt: string; sample?: boolean }
export const statusStyle: Record<Status, string> = {
  pending: 'bg-amber-100 text-amber-900', confirmed: 'bg-teal-100 text-teal-800', completed: 'bg-slate-200 text-slate-700', cancelled: 'bg-red-100 text-red-800',
};

export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDay(d); };
export const showDay = (iso: string) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const showTime = (t = '') => { const [h, m] = t.split(':').map(Number); return t ? `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : ''; };
export const worksOn = (d: Doctor, iso: string) => d.days.includes(new Date(iso + 'T12:00').getDay());
export const newToken = (p = 'HOSP') => `#${p}-${1000 + Math.floor(Math.random() * 9000)}`;
// Free half-hour slots of a doctor on a day. Past times and taken slots are left out.
export function freeSlots(d: Doctor, date: string, taken: Booking[]) {
  if (!date || !worksOn(d, date)) return [];
  const used = new Set(taken.filter((b) => b.doctorName === d.name && b.appointmentDate === date && b.status !== 'cancelled').map((b) => b.appointmentTime));
  const now = new Date();
  const from = date === isoDay() ? now.getHours() * 60 + now.getMinutes() : date < isoDay() ? 1e9 : 0;
  const out: string[] = [];
  for (let m = d.start * 60; m < d.end * 60; m += 30) { const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (m > from && !used.has(t)) out.push(t); }
  return out;
}
export const newBooking = (d: Doctor, b: { patientName: string; email: string; appointmentDate: string; appointmentTime: string; userId: string }): Omit<Booking, 'id'> => ({
  ...b, doctorName: d.name, branchName: d.branch, tokenNumber: newToken(), createdAt: new Date().toISOString(), status: 'pending',
});
