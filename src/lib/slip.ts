import { Booking, branches, doctors, showDay, showTime } from './hospital';

// Appointment slip with the invoice, as a PDF.
export async function downloadSlip(b: Omit<Booking, 'id'>) {
  const { jsPDF } = await import('jspdf');
  const p = new jsPDF({ unit: 'mm', format: 'a5' });
  const d = doctors.find((x) => x.name === b.doctorName);
  const br = branches.find((x) => x.name === b.branchName);
  p.setFillColor(59, 66, 73).rect(0, 0, 148, 28, 'F');
  p.setTextColor(255).setFontSize(18).text('Healthcare Bot', 12, 13);
  p.setFontSize(10).text('Appointment slip and invoice', 12, 20);
  p.setFontSize(16).text(b.tokenNumber, 136, 16, { align: 'right' });
  p.setTextColor(40).setFontSize(11);
  let y = 42;
  [['Patient', b.patientName], ['Doctor', b.doctorName], ['Specialty', d?.role || ''], ['Date', showDay(b.appointmentDate)], ['Time', showTime(b.appointmentTime)], ['Branch', br?.address || b.branchName], ['Status', b.status]].forEach(([k, v]) => { p.setTextColor(110).text(k, 12, y); p.setTextColor(30).text(v, 45, y); y += 9; });
  p.setDrawColor(180).line(12, y, 136, y);
  p.text('Consultation fee', 12, y + 10).text(d?.fee || '', 136, y + 10, { align: 'right' });
  p.setFont('helvetica', 'bold').text('Total, pay at the counter', 12, y + 20).text(d?.fee || '', 136, y + 20, { align: 'right' });
  p.setFont('helvetica', 'normal').setFontSize(9).setTextColor(110).text('Demo hospital project. This is not a real appointment or bill.', 12, 196);
  p.save(`appointment-${b.tokenNumber.slice(1)}.pdf`);
}
