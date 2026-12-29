// Hospital data used by the website, the chat and the management screens.
const photo = (id: string) => (w: number, h: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=faces&w=${w}&h=${h}&q=75`;

export const photos = {
  doctor: photo('1758691463582-11aea602cd4a'),
  surgery: photo('1640876777002-badf6aee5bcc'),
  checkup: photo('1631558556874-1d127211f574'),
  consult: photo('1758691462126-2ee47c8bf9e7'),
  booking: photo('1758691463384-771db2f192b3'),
};

export interface Doctor { name: string; role: string; care: string; branch: string; days: number[]; when: string; hours: string; fee: string; photo: (w: number, h: number) => string }
export const doctors: Doctor[] = [
  { name: 'Dr. Sarah Jenkins', role: 'Cardiologist', care: 'Heart care', branch: 'Downtown General', days: [1, 2, 3, 4], when: 'Mon to Thu', hours: '9 AM - 3 PM', fee: '$150', photo: photo('1559839734-2b71ea197ec2') },
  { name: 'Dr. Michael Chen', role: 'Pediatrician', care: 'Child care', branch: 'Downtown General', days: [1, 3, 5], when: 'Mon, Wed, Fri', hours: '10 AM - 5 PM', fee: '$100', photo: photo('1622902046580-2b47f47f5471') },
  { name: 'Dr. Elena Rostova', role: 'Neurologist', care: 'Brain and nerves', branch: 'Westside Wellness', days: [1, 2, 4], when: 'Mon, Tue, Thu', hours: '11 AM - 4 PM', fee: '$200', photo: photo('1758691462651-611d730c5272') },
  { name: 'Dr. James Wilson', role: 'General Physician', care: 'General care', branch: 'Westside Wellness', days: [1, 2, 3, 4, 5], when: 'Mon to Fri', hours: '8 AM - 12 PM', fee: '$80', photo: photo('1758691461516-7e716e0ca135') },
];
export const branches = [
  { name: 'Downtown General', address: '123 Health Ave, Downtown Core', phone: '(555) 100-2000', hours: 'Open 24/7', map: 'https://maps.google.com/?q=Downtown+General+Hospital' },
  { name: 'Westside Wellness', address: '456 Care Blvd, Westside', phone: '(555) 300-4000', hours: '8 AM to 10 PM', map: 'https://maps.google.com/?q=Westside+Wellness+Hospital' },
];

export type Status = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export interface Booking { id: string; patientName: string; doctorName: string; branchName: string; appointmentDate: string; tokenNumber: string; userId: string; createdAt: string; status: Status }
export const statusStyle: Record<Status, string> = {
  pending: 'bg-amber-100 text-amber-900', confirmed: 'bg-teal-100 text-teal-800', completed: 'bg-slate-200 text-slate-700', cancelled: 'bg-red-100 text-red-800',
};
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const showDay = (iso: string) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const worksOn = (d: Doctor, iso: string) => d.days.includes(new Date(iso + 'T12:00').getDay());
export const newBooking = (d: Doctor, patientName: string, appointmentDate: string, userId: string) => ({
  patientName, doctorName: d.name, branchName: d.branch, appointmentDate, userId,
  tokenNumber: `#HOSP-${1000 + Math.floor(Math.random() * 9000)}`, createdAt: new Date().toISOString(), status: 'pending' as Status,
});
