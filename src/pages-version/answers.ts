// Built-in answers, used until a Gemini key is connected. Hospital data is the same as in the AI instructions.
const doctors = [
  { n: 'Dr. Sarah Jenkins', s: 'Cardiologist', k: /jenkins|cardio|heart|dil\b/, b: 'Downtown General Branch', t: 'Mon-Thu, 09:00 AM - 03:00 PM', f: '$150' },
  { n: 'Dr. Michael Chen', s: 'Pediatrician', k: /\bchen\b|pediatric|child|kid|baby|bach/, b: 'Downtown General Branch', t: 'Mon, Wed, Fri, 10:00 AM - 05:00 PM', f: '$100' },
  { n: 'Dr. Elena Rostova', s: 'Neurologist', k: /rostova|neuro|brain|nerve|migraine/, b: 'Westside Wellness Branch', t: 'Mon, Tue, Thu, 11:00 AM - 04:00 PM', f: '$200' },
  { n: 'Dr. James Wilson', s: 'General Physician', k: /wilson|general physician|\bgp\b/, b: 'Westside Wellness Branch', t: 'Mon-Fri, 08:00 AM - 12:00 PM', f: '$80' },
];
const note = '\n\n*Disclaimer: This is general information, not a diagnosis. For medical advice always consult a doctor.*';
const list = (ds: typeof doctors) => ds.map((d) => `- **${d.n}** (${d.s})\n  - Branch: ${d.b}\n  - Timings: ${d.t}\n  - Fee: ${d.f}`).join('\n');

const topics: [RegExp, string][] = [
  [/hypertension|blood pressure|\bbp\b/, '### High blood pressure\n\n- It often has no symptoms, so regular checks matter.\n- Helpful habits: less salt, more fruit and vegetables, regular activity, no smoking, limited alcohol, healthy weight.\n- Do not stop or change prescribed medicine on your own.\n- **Get emergency help** for a very high reading with chest pain, breathlessness, weakness, confusion or trouble seeing or speaking.\n\nOur cardiologist is Dr. Sarah Jenkins, Downtown General Branch.'],
  [/diabet|blood sugar|\bsugar\b/, '### Diabetes\n\n- Common signs: strong thirst, passing urine often, tiredness, blurred vision, slow-healing wounds.\n- A blood test is needed to confirm it.\n- Balanced meals, regular activity and taking medicine as prescribed all help.\n- **Get urgent help** for confusion, vomiting with fast breathing, or fainting.'],
  [/fever|bukhar|temperature/, '### Fever\n\n- Rest, drink plenty of fluids and wear light clothing.\n- Paracetamol can help. Follow the label, and ask a pharmacist about children.\n- **See a doctor promptly** for a baby under 3 months, a fever lasting more than 3 days, a stiff neck, a rash, confusion or trouble breathing.'],
  [/headache|sar dard|sir dard/, '### Headache\n\n- Rest, water, regular meals and sleep often help.\n- **Get urgent help** for a sudden severe headache, or one with fever and stiff neck, weakness, confusion, or after a head injury.\n- For frequent headaches, see our neurologist Dr. Elena Rostova.'],
  [/cough|cold|\bflu\b|khansi|zukam/, '### Cold, cough and flu\n\n- Rest and drink fluids. Most colds clear up on their own.\n- Antibiotics do not work on viruses.\n- **See a doctor** for trouble breathing, chest pain, coughing blood, or symptoms beyond 3 weeks.'],
  [/vitamin d/, '### Vitamin D\n\n- It helps the body absorb calcium and keeps bones and muscles healthy.\n- Sources: sunlight, oily fish, eggs and fortified foods.\n- A blood test can check your level. Too much from supplements can be harmful, so ask a doctor before high doses.\n\nTo summarize a specific paper, connect the AI.'],
  [/\blog\b|7-day|template/, '### 7-day health log\n\n' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => `- **${d}**: breakfast ____ , lunch ____ , dinner ____ , water ____ , BP morning ___/___ , BP evening ___/___`).join('\n')],
  [/spanish|translate/, '### Metformin instructions in Spanish\n\n- Take with meals: **Tome este medicamento con las comidas.**\n- Take exactly as your doctor told you: **Tómelo exactamente como se lo indicó su médico.**\n- Do not stop without asking your doctor: **No deje de tomarlo sin consultar a su médico.**\n\nPlease have a pharmacist confirm the translation. For other text, connect the AI.'],
];

export function hospitalAnswer(messages: { sender: string; text: string }[], attachment: any): string {
  const said = messages[messages.length - 1]?.text || '';
  const q = said.toLowerCase();
  const last = [...messages].reverse().find((m) => m.sender === 'ai')?.text || '';

  if (/suicid|kill myself|end my life|self.?harm|want to die|khudkushi/.test(q))
    return "I'm really sorry you're going through this. You deserve support right now.\n\n- If you are in immediate danger, call your local emergency number (Pakistan: 1122 or 115).\n- Please contact someone you trust and ask them to stay with you.\n- You can find a free helpline in your country at [findahelpline.com](https://findahelpline.com).";
  if (/chest pain|heart attack|stroke|can'?t breathe|cannot breathe|trouble breathing|difficulty breathing|unconscious|overdose|poison|severe bleeding|seizure|emergency/.test(q))
    return '### This may be an emergency\n\n**Call your local emergency number now** (Pakistan: 1122 or 115, USA: 911, Europe: 112) or go to the nearest emergency room.\n\nDo not drive yourself, and do not wait for an online answer.';
  if (attachment) return 'I received your file, but reading files and images needs the AI. Press **Connect AI** at the top to add a free Gemini key.';

  if (last.includes('patient\'s **full name**') && !/cancel|\?/.test(q))
    return `Thank you, **${said.trim().slice(0, 60)}**. Which doctor would you like to see?\n\n${list(doctors)}`;
  if (last.includes('Which doctor would you like to see?')) {
    const d = doctors.find((x) => x.k.test(q));
    if (d) return `### Queue token created\n\n- **Token:** \`#HOSP-${1000 + Math.floor(Math.random() * 9000)}\`\n- **Doctor:** ${d.n} (${d.s})\n- **Branch:** ${d.b}\n- **Timings:** ${d.t}\n- **Fee:** ${d.f}\n\nThis is a demo token. It is not sent to a real hospital.`;
  }
  if (/book|appointment|token|queue/.test(q)) return "Let's create your queue token. What is the patient's **full name**?";

  const topic = topics.find(([k]) => k.test(q));
  if (topic) return topic[1] + note;
  const found = doctors.filter((d) => d.k.test(q));
  if (found.length) return `### Doctor details\n\n${list(found)}\n\nType **book** to get a queue token.`;
  if (/doctor|\bdr\b|fee|timing|schedule|price|cost/.test(q)) return `### Our doctors\n\n${list(doctors)}\n\nType **book** to get a queue token.`;
  if (/branch|location|address|\bmap|where|hospital/.test(q))
    return '### Our branches\n\n- **Downtown General Branch**: 123 Health Ave, Downtown Core. [Open map](https://maps.google.com/?q=Downtown+General+Hospital)\n- **Westside Wellness Branch**: 456 Care Blvd, Westside. [Open map](https://maps.google.com/?q=Westside+Wellness+Hospital)';
  if (/medicine|medication|pharmacy|tablet|drug|dawa|paracetamol|ibuprofen|aspirin|amoxicillin|azithromycin|atorvastatin|metformin|lisinopril|cetirizine|loratadine|albuterol/.test(q))
    return '### Medicines at our pharmacy\n\n- **Pain relief:** Paracetamol, Ibuprofen, Aspirin\n- **Antibiotics (prescription):** Amoxicillin, Azithromycin\n- **Heart, blood pressure and diabetes (prescription):** Atorvastatin, Lisinopril, Metformin\n- **Allergy and breathing:** Cetirizine, Loratadine, Albuterol inhaler (prescription)\n\nAsk a doctor or pharmacist about the right dose for you.' + note;
  if (/^(hi|hello|hey|salam|assalam|aoa)\b/.test(q))
    return 'Hello! I am the hospital assistant. You can ask me about:\n\n- **Doctors**, timings and fees\n- **Branches** and maps\n- **Medicines** in our pharmacy\n- **Booking** a queue token\n- Fever, headache, cold, blood pressure or diabetes';
  return 'I can answer questions about our **doctors**, **branches**, **medicines** and **booking**, and basics on fever, headache, cold, blood pressure and diabetes.\n\nFor any other health question, press **Connect AI** at the top and add a free Gemini key.' + note;
}
