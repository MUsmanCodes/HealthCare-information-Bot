// Demo records so that every screen has data. Runs once per browser on the GitHub Pages version.
import { Booking, Order, Review, Status, addDays, branches, doctors, freeSlots } from '../lib/hospital';

export const demoUsers = [
  { uid: 'demo-admin', email: 'admin@demo.pk', displayName: 'Demo Admin', role: 'admin' },
  { uid: 'demo-patient', email: 'patient@demo.pk', displayName: 'Ali Hassan', role: 'user' },
].map((u) => ({ ...u, createdAt: '2026-01-05T09:00:00.000Z', isPremium: false, apiUsageCount: 0 }));

export function seed(data: Record<string, Record<string, any>>) {
  const put = (table: string, id: string, row: any) => { (data[table] ??= {})[id] = row; };
  const names = ['Ali Hassan', 'Fatima Noor', 'Hamza Iqbal', 'Zainab Shah', 'Ahmed Raza', 'Maryam Aslam', 'Saad Mehmood', 'Iqra Javed', 'Omar Farooq', 'Hira Saleem'];
  demoUsers.forEach((u) => put('users', u.uid, u));
  names.slice(1).forEach((n, i) => put('users', `demo-u${i}`, { uid: `demo-u${i}`, email: `${n.toLowerCase().replace(' ', '.')}@example.com`, displayName: n, createdAt: new Date(Date.now() - (i + 2) * 864e5 * 6).toISOString(), isPremium: i % 4 === 0, apiUsageCount: 3 + i * 2, role: 'user' }));

  const all: Booking[] = [];
  for (let i = 0, day = -9; day <= 9; day++) {
    for (let k = 0; k < 2; k++, i++) {
      const date = addDays(day);
      const d = doctors[(i + k * 5) % doctors.length];
      const past = day < 0;
      const t = past ? `${d.start + (i % 3)}:30`.padStart(5, '0') : freeSlots(d, date, all)[i % 4];
      if (!t || !d.days.includes(new Date(date + 'T12:00').getDay())) continue;
      const n = i % names.length;
      const status: Status = i % 9 === 4 ? 'cancelled' : past ? 'completed' : i % 2 ? 'confirmed' : 'pending';
      const b = { id: `demo-b${i}`, patientName: names[n], email: '', doctorName: d.name, branchName: d.branch, appointmentDate: date, appointmentTime: t, tokenNumber: `#HOSP-${1101 + i * 37}`, userId: n ? `demo-u${n - 1}` : 'demo-patient', createdAt: new Date(Date.now() + (day - 2) * 864e5).toISOString(), status };
      all.push(b);
      put('bookings', b.id, b);
    }
  }
  ([['pharmacy', 'Fatima Noor', 'Paracetamol 500mg x2, ORS sachet x5', 230, 'demo-u0', 'pending'], ['lab', 'Ali Hassan', 'Complete blood count (CBC)', 800, 'demo-patient', 'confirmed'], ['pharmacy', 'Ali Hassan', 'Cetirizine 10mg x1', 70, 'demo-patient', 'completed'], ['lab', 'Zainab Shah', 'Lipid profile', 1600, 'demo-u2', 'pending'], ['lab', 'Omar Farooq', 'ECG', 1000, 'demo-u7', 'completed']] as const)
    .forEach(([type, name, items, total, userId, status], i) => put('orders', `demo-o${i}`, { type, name, items, total, userId, status, email: '', branchName: branches[i % 2].name, date: addDays(status === 'completed' ? -3 : i + 1), tokenNumber: `#${type === 'lab' ? 'LAB' : 'MED'}-${2204 + i * 91}`, createdAt: new Date(Date.now() - i * 864e5).toISOString() } as Omit<Order, 'id'>));
  ([['Fatima N.', 1, 5, 'Doctor sahiba ne bachay ko bohat pyar se check kiya. Waqt par number aa gaya.'], ['Hamza I.', 0, 5, 'Explained my ECG clearly and did not rush. Booking online was easy.'], ['Zainab S.', 4, 4, 'Very kind and professional. The waiting area was a little busy.'], ['Ahmed R.', 3, 5, 'Sugar control ke liye acha mashwara diya, ab kaafi behtar hoon.'], ['Maryam A.', 5, 4, 'Painless filling and clean clinic. Parking is limited.'], ['Saad M.', 2, 5, 'My migraine is finally under control. Highly satisfied.'], ['Iqra J.', 3, 4, 'Good doctor. Reached the Wah branch easily with the map.'], ['Omar F.', 6, 5, 'Ghutne ka dard kaafi kam ho gaya. Exercise bhi samjhayi.'], ['Hira S.', 7, 4, 'Clear skin advice and no extra medicines.'], ['Bilal K.', 8, 5, 'Sinus ka masla araam se samjhaya.'], ['Nida A.', 9, 5, 'Quick eye test and new glasses the same week.'], ['Tariq M.', 10, 4, 'Acidity is much better with the diet plan.'], ['Sara H.', 11, 5, 'Listened with patience. I sleep better now.']] as [string, number, number, string][])
    .forEach(([name, d, rating, text], i) => put('reviews', `demo-r${i}`, { name, doctor: doctors[d].name, rating, text, createdAt: new Date(Date.now() - (i + 1) * 864e5 * 4).toISOString(), sample: true } as Omit<Review, 'id'>));
  ([['hira.saleem@example.com', 'Is the dentist available on Saturday evening?', 'open'], ['omar.farooq@example.com', 'Please send my ECG report timing.', 'open'], ['iqra.javed@example.com', 'Thank you, the staff was very helpful.', 'closed']] as const)
    .forEach(([email, message, status], i) => put('tickets', `demo-t${i}`, { userId: 'anonymous', email, subject: 'Website message', message, status, createdAt: new Date(Date.now() - i * 1.5 * 864e5).toISOString() }));
}
