// Appointment emails. The hospital's own Gmail sends them through the script in gmail-script/Code.gs.
// Its web address goes in public/email-config.json. No password is ever stored in this project.
import { Booking, branches, doctors, showDay, showTime } from './hospital';

type B = Omit<Booking, 'id'>;
let config: Promise<{ endpoint?: string }> | undefined;
const getConfig = (): Promise<{ endpoint?: string }> => (config ??= fetch('email-config.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
export const emailReady = async () => !!(await getConfig()).endpoint;

export async function sendEmail(b: B, kind: 'booked' | 'confirmed' | 'cancelled'): Promise<'sent' | 'off' | 'failed'> {
  const { endpoint } = await getConfig();
  if (!endpoint || !b.email) return 'off';
  try {
    const branch = branches.find((x) => x.name === b.branchName);
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({
      kind, email: b.email, patient: b.patientName, doctor: b.doctorName, token: b.tokenNumber, branch: branch?.name, date: b.appointmentDate, time: b.appointmentTime,
    }) });
    return (await res.json()).ok ? 'sent' : 'failed';
  } catch { return 'failed'; }
}

const lines = (b: B) => {
  const d = doctors.find((x) => x.name === b.doctorName);
  const br = branches.find((x) => x.name === b.branchName);
  return [`Token: ${b.tokenNumber}`, `Patient: ${b.patientName}`, `Doctor: ${b.doctorName}${d ? `, ${d.role}` : ''}`, `Date: ${showDay(b.appointmentDate)}`, `Time: ${showTime(b.appointmentTime)}`, d && `Fee: ${d.fee}`, br && `Branch: ${br.address}`, br && `Directions: ${br.map}`, '', 'Demo hospital project. This is not a real appointment.'].filter((x) => x !== undefined).join('\n');
};
export const gmailLink = (b: B) => 'https://mail.google.com/mail/?' + new URLSearchParams({ view: 'cm', fs: '1', to: b.email || '', su: `Appointment ${b.tokenNumber} with ${b.doctorName}`, body: lines(b) });
export const calendarLink = (b: B) => {
  const [h, m] = (b.appointmentTime || '09:00').split(':').map(Number);
  const at = (min: number) => `${b.appointmentDate.replace(/-/g, '')}T${String(Math.floor(min / 60)).padStart(2, '0')}${String(min % 60).padStart(2, '0')}00`;
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${b.doctorName}, token ${b.tokenNumber}`, dates: `${at(h * 60 + m)}/${at(h * 60 + m + 30)}`, ctz: 'Asia/Karachi', details: lines(b), location: branches.find((x) => x.name === b.branchName)?.address || '' });
};
