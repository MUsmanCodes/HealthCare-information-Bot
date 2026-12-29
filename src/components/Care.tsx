import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useList } from '../lib/useList';
import { Review, branches, doctors, labTests, medicines, photos, rs } from '../lib/hospital';
import { Page, Panel, Steps, panel } from './Frame';
import { DoctorCard, Stars, average, bookDoctor, deptIcons, field, label, line, main } from './Pages';
import { Clip } from './Media';

const h2 = 'mt-10 mb-5 font-display text-3xl text-slate-900';
const services: [string, string, string, string[], string, string][] = [
  ['consult', 'Ask Aurora', 'Describe a symptom in English or Roman Urdu and get clear first advice.', ['Symptoms and home care', 'Doctor timings and fees', 'Book by chat'], 'chat', 'Start a chat'],
  ['doctor', 'Doctor specialists', 'Heart, children, brain, bones, skin, eyes and more.', [`${doctors.length} specialists`, `Fees from ${rs(Math.min(...doctors.map((d) => d.price)))}`, 'Timings for each day'], 'doctors', 'See doctors'],
  ['care', 'Book a visit', 'Choose a doctor, a day and a free time without calling.', ['Only free times are shown', 'Token at once', 'Slip and invoice in PDF'], 'book', 'Book now'],
  ['tablets', 'Pharmacy', 'Order medicines and collect them at your branch.', [`${medicines.length} items with prices`, 'Pickup in E-11 or Wah', 'Prescription check at the counter'], 'pharmacy', 'Order medicines'],
  ['lab', 'Lab tests', 'Blood tests, ECG and X-ray with simple preparation advice.', [`${labTests.length} tests`, `From ${rs(Math.min(...labTests.map((t) => t.price)))}`, 'Many reports the same day'], 'lab', 'Book a test'],
  ['pressure', 'Two branches', 'Islamabad E-11 is open day and night. Wah Cantt is open till 10 PM.', ['Live map', 'Directions from your place', 'Distance from you'], 'branches', 'Open the map'],
];
export const Services = () => (
  <Page id="services" title="Services" text="Everything from the first question to the report, at two branches." film="care" facts={[[doctors.length, 'departments'], [labTests.length, 'lab tests'], [medicines.length, 'pharmacy items'], ['24 hours', 'at E-11']]}>
    <ul className="grid md:grid-cols-2 2xl:grid-cols-3 gap-5">{services.map(([film, t, x, points, to, action]) => (
      <li key={t} className={`${panel} overflow-hidden grid sm:grid-cols-[10rem_1fr]`}><Clip name={film} label={t} className="w-full h-44 sm:h-full object-cover bg-slate-200" /><div className="p-5 flex flex-col"><h2 className="font-display text-2xl text-slate-900">{t}</h2><p className="mt-1">{x}</p><ul className="my-3 list-disc pl-5">{points.map((p) => <li key={p}>{p}</li>)}</ul><a href={'#' + to} className="mt-auto font-semibold text-teal-700 flex items-center gap-2 hover:underline">{action}<ArrowRight className="w-5 h-5" /></a></div></li>))}</ul>
    <h2 className={h2}>Departments</h2>
    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">{doctors.map((d, i) => { const Icon = deptIcons[i]; return <li key={d.dept}><button onClick={() => bookDoctor(d.name)} className={`${panel} w-full h-full text-left flex gap-4 p-4 hover:border-teal-600`}><img src={d.photo(180, 220)} alt="" loading="lazy" className="w-20 h-24 rounded-xl object-cover bg-slate-200" /><span className="min-w-0"><b className="flex items-center gap-2 text-slate-900"><Icon className="w-5 h-5 shrink-0 text-teal-700" />{d.dept}</b><span className="block text-[15px] leading-snug mt-1">{d.about}</span><span className="block mt-1 font-semibold text-teal-700">{d.name}<br />{d.fee}</span></span></button></li>; })}</ul>
    <div className="mt-8 grid lg:grid-cols-3 gap-5"><Panel title="How a visit works"><Steps items={[['Ask or search', 'Find the right doctor for your problem.'], ['Choose a time', 'Book a free half hour.'], ['Visit the branch', 'Show your token and pay there.'], ['Follow up', 'Tests and medicines are in the same place.']]} /></Panel>
      <Panel title="Fees by department"><ul className="divide-y divide-slate-200">{[...doctors].sort((a, b) => a.price - b.price).slice(0, 7).map((d) => <li key={d.dept} className="py-2 flex justify-between gap-3"><span>{d.dept}</span><b className="text-slate-900">{d.fee}</b></li>)}</ul></Panel>
      <section className="relative rounded-2xl overflow-hidden min-h-72 text-white"><img src={photos.surgery(900, 700)} alt="Doctors in an operating room" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /><div className="absolute inset-0 bg-linear-to-t from-ink to-ink/20" /><div className="absolute bottom-0 p-6"><h2 className="font-display text-3xl">In an emergency</h2><p className="mt-1">Do not wait for a booking. Call 1122 or go to the nearest hospital.</p><a href="tel:1122" className={`${main} mt-4 bg-red-700! hover:bg-red-800!`}>Call 1122</a></div></section></div>
  </Page>
);

const week = [1, 2, 3, 4, 5, 6];
const dayName = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function Doctors() {
  const [role, setRole] = useState('');
  const [branch, setBranch] = useState('');
  const [q, setQ] = useState('');
  const shown = doctors.filter((d) => (!role || d.role === role) && (!branch || d.branch === branch) && (d.name + d.role + d.dept + d.about).toLowerCase().includes(q.toLowerCase()));
  const today = doctors.filter((d) => d.days.includes(new Date().getDay()));
  return (
    <Page id="doctors" title="Our doctors" text="Search by name, problem, specialty or branch." film="doctor" facts={[[doctors.length, 'specialists'], [today.length, 'working today'], [branches.length, 'branches']]}>
      <div className={`${panel} p-5`}>
        <div className="grid sm:grid-cols-3 gap-4">
          <label className={label}>Name or problem<input id="doc-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. migraine" className={field} /></label>
          <label className={label}>Specialty<select id="doc-role" value={role} onChange={(e) => setRole(e.target.value)} className={field}><option value="">Any specialty</option>{doctors.map((d) => <option key={d.role}>{d.role}</option>)}</select></label>
          <label className={label}>Branch<select id="doc-branch" value={branch} onChange={(e) => setBranch(e.target.value)} className={field}><option value="">Any branch</option>{branches.map((b) => <option key={b.name}>{b.name}</option>)}</select></label></div>
        <div className="mt-4 flex flex-wrap gap-2">{doctors.map((d, i) => { const Icon = deptIcons[i]; const on = role === d.role; return <button key={d.role} aria-pressed={on} onClick={() => setRole(on ? '' : d.role)} className={`h-10 px-4 rounded-full flex items-center gap-2 text-[15px] ${on ? 'bg-ink text-white' : 'bg-mist hover:bg-slate-200 text-slate-800'}`}><Icon className="w-4 h-4" />{d.dept}</button>; })}</div>
      </div>
      {shown.length === 0 && <p className={`${panel} mt-6 p-8 text-center`}>No doctor matches. Try another word, specialty or branch.</p>}
      <div className="mt-6 grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">{shown.map((d) => <DoctorCard key={d.name} d={d} />)}</div>
      <h2 className={h2}>Weekly timetable</h2>
      <div className={`${panel} overflow-x-auto`}><table className="w-full min-w-[60rem] text-left text-[15px]"><thead className="bg-ink text-white"><tr><th className="px-5 py-3">Doctor</th>{week.map((d) => <th key={d} className="px-3 py-3">{dayName[d]}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">{doctors.map((d) => <tr key={d.name}><th className="px-5 py-3 font-normal"><b className="text-slate-900">{d.name}</b><br />{d.branch}</th>{week.map((x) => <td key={x} className="px-1.5 py-2">{d.days.includes(x) && <button onClick={() => bookDoctor(d.name)} className="w-full rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 px-2 py-2 whitespace-nowrap">{d.hours.replace(/ (AM|PM)/g, '$1').toLowerCase()}</button>}</td>)}</tr>)}</tbody></table></div>
    </Page>
  );
}

export function ReviewStats({ byDoctor }: { byDoctor?: boolean }) {
  const all = useList<Review>('reviews');
  return (
    byDoctor ? <Panel title="By doctor" className="mt-6"><ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-3">{doctors.map((d) => { const r = all.filter((x) => x.doctor === d.name); return <li key={d.name} className="flex items-center gap-3"><img src={d.photo(90, 90)} alt="" loading="lazy" className="w-11 h-11 rounded-full object-cover bg-slate-200" /><span>{d.name}<br />{r.length ? <Stars n={average(r)} /> : <span className="text-sm">No reviews yet</span>}</span></li>; })}</ul></Panel> : <Panel title="Stars">{[5, 4, 3, 2, 1].map((s) => { const n = all.filter((r) => r.rating === s).length; return <p key={s} className="mt-2 grid grid-cols-[3.5rem_1fr_1.5rem] items-center gap-3"><span>{s} star{s > 1 && 's'}</span><span className="h-2.5 rounded-full bg-slate-200"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${all.length ? (n / all.length) * 100 : 0}%` }} /></span><b className="text-slate-900">{n}</b></p>; })}</Panel>
  );
}

const yes: [string, string, string, string][] = [['Chat with Aurora', 'Yes', 'Yes', 'Yes'], ['Visits, tests and orders', 'Yes', 'Yes', 'Yes'], ['Family members', '1', 'Up to 5', 'Up to 5'], ['Lab test discount', 'None', '10%', '10%'], ['Web search in AI answers', 'No', 'No', 'Yes'], ['Support', 'Message', 'Message', 'Priority']];
export const PlanTable = () => (
  <div className="mt-6 grid xl:grid-cols-[1.8fr_1fr] gap-6"><div className={`${panel} overflow-x-auto`}><table className="w-full min-w-[34rem] text-left"><thead className="bg-ink text-white"><tr>{['Compare', 'Free', 'Family', 'Professional'].map((h) => <th key={h} className="px-5 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">{yes.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`px-5 py-3.5 ${i ? '' : 'font-semibold text-slate-900'}`}>{c}</td>)}</tr>)}</tbody></table></div>
    <Panel title="Good to know"><ul className="list-disc pl-5 grid gap-2.5"><li>You can book and order on the Free plan.</li><li>Doctor fees are separate and paid at the branch.</li><li>You can switch Professional on or off in your account.</li><li>This is a demo, so no money is charged.</li></ul><a href="#contact" className={`${line} mt-5`}>Ask a question</a></Panel></div>
);
