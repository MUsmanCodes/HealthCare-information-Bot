// Built-in assistant, used until a Gemini key is connected. Answers in English or Roman Urdu.
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Doctor, branches, doctors, freeSlots, isoDay, labTests, medicines as stock, newBooking, rs, showDay, showTime } from '../lib/hospital';
import { sendEmail } from '../lib/notify';
import { getDocs } from 'firebase/firestore';

type Two = [en: string, ur: string];
const NOTE: Two = [
  '\n\n*This is general information, not a diagnosis. Please see a doctor for advice about your own health.*',
  '\n\n*Ye aam maloomat hai, tashkhees nahi. Apni sehat ke liye doctor se zaroor milein.*',
];

// words, specialist (index in doctors), English, Roman Urdu
const topics: [RegExp, number, string, string][] = [
  [/fever|bukhar|bukhaar|temperature|बुखार|بخار/, 3,
    '### Fever\n- Rest, drink plenty of fluids and wear light clothes.\n- Paracetamol can help. Follow the label, and ask a pharmacist about children.\n- **See a doctor soon** for a baby under 3 months, fever beyond 3 days, a stiff neck, a rash or confusion.',
    '### Bukhar\n- Aaram karein, pani zyada piyein aur halke kapre pehnein.\n- Paracetamol madad kar sakti hai. Label ke mutabiq lein, bachon ke liye pharmacist se poochein.\n- **Jald doctor ko dikhayein** agar bacha 3 mahine se chhota ho, bukhar 3 din se zyada ho, gardan akri ho, jism par daane hon ya hosh theek na ho.'],
  [/migraine|headache|head pain|sar ?dard|sir ?dard|sar me|सिर ?दर्द|سر درد/, 2,
    '### Headache\n- Water, rest, regular meals and enough sleep often help.\n- **Get urgent help** for a sudden severe headache, or one with fever and stiff neck, weakness, confusion or a head injury.',
    '### Sar dard\n- Pani, aaram, waqt par khana aur poori neend aksar madad karti hai.\n- **Foran madad lein** agar dard achanak aur bohat shadeed ho, ya sath bukhar aur akri gardan, kamzori, uljhan ya sar ki chot ho.'],
  [/cough|\bcold\b|\bflu\b|sore throat|khansi|khaansi|zukam|nazla|gala|खांसी|जुकाम|کھانسی|نزلہ/, 3,
    '### Cold, cough and sore throat\n- Rest and warm drinks help. Most colds clear up on their own.\n- Antibiotics do not work on viruses.\n- **See a doctor** for trouble breathing, coughing blood, or a cough beyond 3 weeks.',
    '### Nazla, khansi aur gala\n- Aaram aur garam mashroob madad karte hain. Aksar nazla khud theek ho jata hai.\n- Antibiotic virus par asar nahi karti.\n- **Doctor ko dikhayein** agar saans mein mushkil ho, khansi mein khoon aaye, ya khansi 3 hafte se zyada rahe.'],
  [/blood pressure|hypertension|\bbp\b|बीपी|بلڈ پریشر/, 0,
    '### High blood pressure\n- It often has no symptoms, so check it regularly.\n- Less salt, daily walking, no smoking and a healthy weight help.\n- Do not stop prescribed medicine on your own.\n- **Emergency:** a very high reading with chest pain, breathlessness, weakness or trouble speaking.',
    '### High blood pressure\n- Aksar koi alamat nahi hoti, is liye BP baqaidgi se check karein.\n- Kam namak, rozana walk, cigarette se parhez aur munasib wazan faida dete hain.\n- Doctor ki dawa khud band na karein.\n- **Emergency:** bohat zyada BP ke sath seene mein dard, saans phoolna, kamzori ya bolne mein mushkil.'],
  [/diabet|sugar|शुगर|شوگر|ذیابیطس/, 3,
    '### Diabetes\n- Common signs: strong thirst, passing urine often, tiredness, blurred vision.\n- A blood test confirms it.\n- Balanced meals, activity and medicine as prescribed keep it under control.\n- **Urgent:** confusion, vomiting with fast breathing, or fainting.',
    '### Sugar (diabetes)\n- Aam alamaat: zyada pyaas, bar bar peshab, thakan, dhundla nazar aana.\n- Khoon ke test se pata chalta hai.\n- Mutawazan khana, walk aur doctor ki dawa se control rehti hai.\n- **Foran madad:** uljhan, ulti ke sath tez saans, ya behoshi.'],
  [/stomach|diarr|vomit|loose motion|acidity|gas\b|\bpet\b|ulti|dast|qabz|constipation|पेट|پیٹ/, 10,
    '### Stomach problems\n- Take small sips of water or ORS often, and eat plain food.\n- Avoid oily and spicy food until you feel better.\n- **See a doctor** for blood, severe pain, high fever, or signs of dehydration such as very little urine.',
    '### Pet ki takleef\n- Pani ya ORS thora thora karke piyein aur saada khana khayein.\n- Behtar hone tak chikna aur masaledar khana na khayein.\n- **Doctor ko dikhayein** agar khoon aaye, dard shadeed ho, tez bukhar ho, ya peshab bohat kam ho.'],
  [/back pain|joint|knee|fracture|haddi|kamar|ghutn|jor(on)? ka dard|कमर|کمر/, 6,
    '### Back and joint pain\n- Keep moving gently, and use a warm pack.\n- Avoid heavy lifting for a few days.\n- **See a doctor** if there is numbness, leg weakness, fever, an injury, or loss of bladder control (urgent).',
    '### Kamar aur joron ka dard\n- Halki harkat jari rakhein aur garam takor karein.\n- Chand din bhari cheez na uthayein.\n- **Doctor ko dikhayein** agar sunn ho, taang mein kamzori ho, bukhar ho ya chot lagi ho. Peshab par control na rahe to foran hospital jayein.'],
  [/allerg|itch|rash|acne|pimple|\bskin|jild|kharish|daane|एलर्जी|الرجی/, 7,
    '### Allergy and itching\n- Avoid the trigger if you know it, and keep the skin cool.\n- An allergy tablet such as cetirizine may help. Ask a pharmacist first.\n- **Emergency:** swelling of the face or tongue, or trouble breathing.',
    '### Allergy aur kharish\n- Jis cheez se allergy ho us se bachein aur jild ko thanda rakhein.\n- Cetirizine jaisi goli madad kar sakti hai, pehle pharmacist se poochein.\n- **Emergency:** chehre ya zuban ki soojan, ya saans mein mushkil.'],
  [/asthma|wheez|\bdama\b|दमा|دمہ/, 3,
    '### Asthma\n- Keep your reliever inhaler with you and avoid smoke and dust.\n- See a doctor if you need the reliever more often than usual.\n- **Emergency:** you cannot speak a full sentence, or the inhaler is not helping.',
    '### Dama (asthma)\n- Apna inhaler sath rakhein, dhuein aur mitti se bachein.\n- Agar inhaler pehle se zyada lena par raha ho to doctor ko dikhayein.\n- **Emergency:** poora jumla na bol sakein, ya inhaler asar na kare.'],
  [/stress|anxiety|anxious|depress|\bsad\b|pareshan|udaas|tension|तनाव|پریشان/, 11,
    '### Stress and low mood\n- I am sorry it feels heavy. Talking to someone you trust can help.\n- Regular sleep, walking and less caffeine can ease stress.\n- If it lasts more than 2 weeks or affects daily life, please speak to a doctor.',
    '### Pareshani aur udaasi\n- Afsos hai ke aap mushkil mein hain. Kisi bharose wale se baat karna madad karta hai.\n- Waqt par neend, walk aur kam chai coffee se tension kam hoti hai.\n- Agar 2 hafte se zyada rahe ya rozmarra kaam mutasir hon to doctor se baat karein.'],
  [/sleep|insomnia|neend|नींद|نیند/, 11,
    '### Sleep\n- Go to bed and wake up at the same time each day.\n- Stop screens and caffeine well before bed.\n- See a doctor if poor sleep lasts a month, or you snore loudly and feel sleepy all day.',
    '### Neend\n- Roz aik hi waqt par soyein aur uthein.\n- Sone se pehle mobile aur chai coffee band kar dein.\n- Agar aik mahine tak neend kharab rahe, ya zor ke kharate aur din bhar neend aaye to doctor ko dikhayein.'],
  [/\beyes?\b|vision|aankh|ankh|nazar|glasses|आंख|آنکھ/, 9,
    '### Eye problems\n- Do not rub the eye, and rinse it with clean water if something got in.\n- Rest your eyes from screens every 20 minutes.\n- **Get urgent help** for sudden loss of vision, a chemical splash, an injury or severe eye pain.',
    '### Aankh ki takleef\n- Aankh ko na ragrein, kuch gir jaye to saaf pani se dhoyein.\n- Har 20 minute baad screen se nazar hatayein.\n- **Foran madad lein** agar nazar achanak kam ho, chemical gire, chot lage ya shadeed dard ho.'],
  [/\bears?\b|sinus|tonsil|hearing|\bkaan\b|naak|कान|کان /, 8,
    '### Ear, nose and sinus\n- Do not put cotton buds or oil in the ear.\n- Steam and saline drops can ease a blocked nose.\n- **See a doctor** for ear discharge, hearing loss, high fever, or pain beyond 2 days.',
    '### Kaan, naak aur sinus\n- Kaan mein cotton bud ya tel na daalein.\n- Bhaap aur saline drops band naak mein madad karte hain.\n- **Doctor ko dikhayein** agar kaan se paani aaye, kam sunai de, tez bukhar ho ya dard 2 din se zyada rahe.'],
  [/tooth|teeth|dental|\bgum|daant|dant |दांत|دانت/, 5,
    '### Tooth pain\n- Rinse with warm salt water and keep the area clean.\n- Do not put aspirin on the gum.\n- **See a dentist soon** if pain lasts more than 2 days. Face swelling, fever or trouble swallowing is urgent.',
    '### Daant ka dard\n- Neem garam namak wale pani se kulli karein aur jagah saaf rakhein.\n- Masoore par aspirin na lagayein.\n- **Jald dentist ko dikhayein** agar dard 2 din se zyada rahe. Chehre par soojan, bukhar ya nigalne mein mushkil ho to foran jayein.'],
  [/pregnan|hamal|haamla|गर्भ|حمل/, 4,
    '### Pregnancy\n- Have regular checkups, and ask your doctor before taking any medicine.\n- **Go to hospital now** for bleeding, severe pain, a severe headache with blurred vision, or if the baby moves less.',
    '### Hamal\n- Baqaida checkup karwayein aur koi bhi dawa doctor se pooch kar lein.\n- **Foran hospital jayein** agar khoon aaye, shadeed dard ho, tez sar dard ke sath dhundla dikhe, ya bachay ki harkat kam ho.'],
  [/dengue|malaria|ڈینگی|डेंगू/, 3,
    '### Dengue and malaria\n- Both need a blood test, so see a doctor for fever after mosquito bites.\n- Drink plenty of fluids. **Avoid aspirin and ibuprofen** until dengue is ruled out.\n- **Emergency:** bleeding, severe belly pain, repeated vomiting or drowsiness.',
    '### Dengue aur malaria\n- Dono ke liye khoon ka test zaroori hai, is liye machhar ke baad bukhar ho to doctor ko dikhayein.\n- Pani zyada piyein. Jab tak dengue na hone ka pata na chale, **aspirin aur ibuprofen na lein**.\n- **Emergency:** khoon aana, pet mein shadeed dard, bar bar ulti ya ghunoodgi.'],
  [/vitamin|weak|tired|thakan|kamzori|कमजोरी|کمزوری/, 3,
    '### Tiredness and vitamins\n- Common causes are poor sleep, stress, low iron and low vitamin D or B12.\n- A blood test can find the cause. Avoid high-dose supplements without advice.\n- See a doctor if it lasts more than 2 weeks, or you lose weight without trying.',
    '### Kamzori aur vitamin\n- Aam wajuhat: kam neend, tension, khoon ki kami, vitamin D ya B12 ki kami.\n- Khoon ke test se wajah pata chalti hai. Bina mashware ke zyada taqat wale supplement na lein.\n- 2 hafte se zyada rahe ya wazan khud kam ho to doctor ko dikhayein.'],
];

const medicines: [RegExp, string, string, string][] = [
  [/paracetamol|panadol/, 'Paracetamol', 'for pain and fever. Many cold medicines also contain it, so do not take two together', 'dard aur bukhar ke liye. Nazle ki kai dawaon mein bhi hoti hai, dono sath na lein'],
  [/ibuprofen|brufen/, 'Ibuprofen', 'for pain and swelling. Take with food. Not suitable for some people with ulcers, kidney disease or in pregnancy', 'dard aur soojan ke liye. Khane ke sath lein. Ulcer, gurday ki bimari ya hamal mein munasib nahi ho sakti'],
  [/aspirin|disprin/, 'Aspirin', 'a blood thinner used for heart patients on a doctor\'s advice. Not for children', 'khoon patla karti hai, dil ke mareez doctor ke kehne par lete hain. Bachon ke liye nahi'],
  [/amoxicillin|augmentin|azithromycin|antibiotic/, 'Antibiotics (Amoxicillin, Azithromycin)', 'for bacterial infections, by prescription. Finish the course your doctor gives', 'bacteria ke infection ke liye, sirf nuskhay par. Doctor ka diya hua course poora karein'],
  [/metformin|glucophage/, 'Metformin', 'for type 2 diabetes, by prescription. Usually taken with meals', 'type 2 sugar ke liye, nuskhay par. Aam taur par khane ke sath li jati hai'],
  [/atorvastatin|statin/, 'Atorvastatin', 'lowers cholesterol, by prescription. Tell your doctor about muscle pain', 'cholesterol kam karti hai, nuskhay par. Pathon mein dard ho to doctor ko batayein'],
  [/lisinopril/, 'Lisinopril', 'for blood pressure, by prescription. Not for use in pregnancy', 'blood pressure ke liye, nuskhay par. Hamal mein istemal nahi hoti'],
  [/cetirizine|loratadine/, 'Cetirizine and Loratadine', 'for allergies. Cetirizine can make some people sleepy', 'allergy ke liye. Cetirizine se kuch logon ko neend aati hai'],
  [/albuterol|ventolin|inhaler/, 'Albuterol inhaler', 'opens the airways in asthma, by prescription', 'dame mein saans ki naali kholta hai, nuskhay par'],
];

const who: [RegExp, number][] = [
  [/bilal|cardio|heart|\bdil\b|दिल|دل /, 0], [/ayesha|pediatric|child|\bkid|baby|bach|बच्च|بچ/, 1],
  [/usman|neuro|brain|nerve|dimagh|दिमाग|دماغ/, 2], [/imran|general physician|\bgp\b/, 3],
  [/sana|gyn|women|khawateen/, 4], [/hina|dentist|dental|daant/, 5],
  [/hamza|ortho|bone|haddi|joint/, 6], [/mahnoor|derma|skin|jild/, 7], [/faisal|\bent\b|\bear\b|kaan/, 8], [/sadia|\beye|aankh|ankh/, 9], [/kamran|gastro|stomach|liver|\bpet\b/, 10], [/rabia|psych|mental/, 11],
];
const doctorIn = (t: string) => { const w = who.find(([k]) => k.test(t.toLowerCase())); return w && doctors[w[1]]; };
const card = (d: Doctor, ur: boolean) => `**${d.name}**, ${d.role}\n- ${ur ? 'Din' : 'Days'}: ${d.when}, ${d.hours}\n- Branch: ${d.branch}\n- Fee: ${d.fee}`;
const table = (ur: boolean) => `| Doctor | ${ur ? 'Shoba' : 'Specialty'} | ${ur ? 'Din aur waqt' : 'Days and hours'} | Fee |\n|---|---|---|---|\n` + doctors.map((d) => `| ${d.name} | ${d.role} | ${d.when}, ${d.hours} | ${d.fee} |`).join('\n');

const ROMAN = /\b(hai|hain|kya|kia|kaise|kaisay|mujhe|mujhay|mera|meri|mere|ka|ki|ke|ko|se|nahi|nahin|aap|kab|kahan|kitni|kitna|karo|karna|chahiye|chahie|batao|bukhar|dard|dawa|dawai|salam|assalam|shukriya|kal|aaj|bachay|theek|raha|rahi|ho|hoon)\b/;
const URDU = /[\u0600-\u06ff\u0900-\u097f]/;

function dateIn(q: string): string | undefined {
  const iso = q.match(/\d{4}-\d{2}-\d{2}/);
  if (iso && !isNaN(+new Date(iso[0] + 'T12:00'))) return iso[0];
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDay(d); };
  if (/day after|parson|parso/.test(q)) return day(2);
  if (/tomorrow|\bkal\b|कल|کل/.test(q)) return day(1);
  if (/today|\baaj\b|\baj\b|आज|آج/.test(q)) return day(0);
  const names = [/sun|itwar/, /mon|peer|somwar/, /tue|mangal/, /wed|budh/, /thu|jumerat/, /fri|juma/, /sat|hafta/];
  const i = names.findIndex((r) => r.test(q));
  if (i >= 0) return day((i - new Date().getDay() + 7) % 7 || 7);
}

export async function hospitalAnswer(messages: { sender: string; text: string }[], attachment: any, me?: any): Promise<string> {
  const said = (messages[messages.length - 1]?.text || '').trim();
  const q = said.toLowerCase();
  const past = messages.slice(0, -1);
  const last = [...past].reverse().find((m) => m.sender === 'ai')?.text || '';
  const inFlow = /Step [123] of 3/.test(last);
  const ur = ROMAN.test(q) || URDU.test(q) || (inFlow && last.includes('Marhala'));
  const say = (t: Two) => t[ur ? 1 : 0];

  if (/suicid|kill myself|end my life|self.?harm|want to die|khud ?kushi|marna chaht|खुदकुशी|خودکشی/.test(q)) return say([
    "I'm really sorry you are going through this, and I'm glad you said it. Are you safe right now?\n\n- If you are in danger, call your local emergency number (Pakistan: 1122 or 115).\n- Please call or sit with someone you trust, and tell them what you told me.\n- [findahelpline.com](https://findahelpline.com) lists free helplines in your country.",
    'Mujhe afsos hai ke aap is takleef se guzar rahe hain, aur acha kiya ke bataya. Kya aap abhi mehfooz hain?\n\n- Agar khatra ho to foran 1122 ya 115 par call karein.\n- Kisi bharose wale ko abhi call karein ya un ke paas bethein, aur yehi baat batayein.\n- [findahelpline.com](https://findahelpline.com) par muft helpline mil sakti hai.']);
  if (/chest pain|heart attack|\bstroke\b|can'?t breathe|cannot breathe|trouble breathing|difficulty breathing|unconscious|overdose|poison|severe bleeding|seizure|emergency|seen[ae] (mein|me|main|mai) dard|saans (nahi|nahin|mein|me|band)|behosh|zeher|सीने में दर्द|سینے میں درد/.test(q)) return say([
    '### This may be an emergency\n**Call your local emergency number now** (Pakistan: 1122 or 115, USA: 911, Europe: 112) or go to the nearest emergency room. Do not drive yourself.',
    '### Ye emergency ho sakti hai\n**Foran 1122 ya 115 par call karein** ya qareebi emergency mein jayein. Khud gari na chalayein.']);
  if (attachment) return say(['I received your file. To read files and images, press **Connect AI** at the top and add a Gemini key.', 'File mil gayi. File ya tasveer parhne ke liye upar **Connect AI** dabayein aur Gemini key daalein.']);

  // Booking: name, then doctor, then day
  if (inFlow && /cancel|stop|rehne do|chhoro/.test(q)) return say(['Booking stopped. What else can I help with?', 'Booking rok di. Aur kya madad karoon?']);
  if (inFlow && last.includes('Step 1 of 3')) return say([
    `Step 2 of 3. Thank you, **${said.replace(/[*|]/g, '').slice(0, 50)}**. Which doctor would you like to see?\n\n${table(false)}`,
    `Step 2 of 3 (Marhala 2). Shukriya, **${said.replace(/[*|]/g, '').slice(0, 50)}**. Kis doctor ko dikhana hai?\n\n${table(true)}`]);
  if (inFlow && last.includes('Step 2 of 3')) {
    const d = doctorIn(q);
    const name = last.match(/\*\*(.+?)\*\*/)?.[1];
    return d ? say([`Step 3 of 3. **${name}** will see **${d.name}**. Which day? The doctor works ${d.when}. You can type "tomorrow", "Monday" or a date like ${isoDay()}.`,
      `Step 3 of 3 (Marhala 3). **${name}** ke liye **${d.name}**. Kis din aana hai? Doctor ${d.when} ko hote hain. "kal", "Monday" ya ${isoDay()} jaisi tareekh likhein.`])
      : last;
  }
  if (inFlow) {
    const [name, dn] = [...last.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
    const d = doctors.find((x) => x.name === dn);
    const date = dateIn(q);
    const taken: any[] = [];
    (await getDocs(collection(db, 'bookings'))).forEach((x: any) => taken.push(x.data()));
    if (d && (!date || !freeSlots(d, date, taken).length)) return say([
      `Step 3 of 3. **${name}** will see **${d.name}**. That day is not available. The doctor works ${d.when}. Which day suits you?`,
      `Step 3 of 3 (Marhala 3). **${name}** ke liye **${d.name}**. Us din doctor nahi hote. Doctor ${d.when} ko hote hain. Kaunsa din theek hai?`]);
    if (d && date) {
      const b = newBooking(d, { patientName: name, email: me?.email || '', appointmentDate: date, appointmentTime: freeSlots(d, date, taken)[0], userId: me?.uid || 'anonymous' });
      await addDoc(collection(db, 'bookings'), b);
      sendEmail(b, 'booked');
      return say([`### Your visit is booked\n- Token: \`${b.tokenNumber}\`\n- Patient: ${name}\n- Doctor: ${d.name}\n- Time: ${showDay(date)}, ${showTime(b.appointmentTime)}\n- Branch: ${d.branch}\n- Fee: ${d.fee}\n\nSee it in **My Appointments**. This is a demo hospital, so the token is not real.`,
        `### Booking ho gayi\n- Token: \`${b.tokenNumber}\`\n- Mareez: ${name}\n- Doctor: ${d.name}\n- Waqt: ${showDay(date)}, ${showTime(b.appointmentTime)}\n- Branch: ${d.branch}\n- Fee: ${d.fee}\n\n**My Appointments** mein dekh sakte hain. Ye demo hospital hai, token asli nahi.`]);
    }
  }
  if (/\bbook|appointment|token|queue|milna hai|number lag|अपॉइंटमेंट|اپائنٹمنٹ/.test(q)) return say(['Step 1 of 3. Sure, let us book it. What is the patient\'s full name?', 'Step 1 of 3 (Marhala 1). Zaroor. Mareez ka poora naam kya hai?']);

  const med = medicines.filter(([k]) => k.test(q));
  const hits = topics.filter(([k]) => k.test(q)).sort((a, b) => Number(b[1] === 4) - Number(a[1] === 4));
  if (med.length) return med.map((m) => `- **${m[1]}**: ${ur ? m[3] : m[2]}.`).join('\n') + say(['\n\nAsk a doctor or pharmacist about the right dose for you.', '\n\nApni khuraak ke liye doctor ya pharmacist se poochein.']) + say(NOTE);
  if (hits.length) {
    const d = /child|\bkid|baby|bach|son\b|daughter|beta|beti|बच्च|بچ/.test(q) ? doctors[1] : doctors[hits[0][1]];
    return hits.slice(0, 2).map((h) => (ur ? h[3] : h[2])).join('\n\n') + say([`\n\nYou can see **${d.name}** (${d.role}), ${d.when}. Type **book** to get a token.`, `\n\nAap **${d.name}** (${d.role}) ko dikha sakte hain, ${d.when}. Token ke liye **book** likhein.`]) + say(NOTE);
  }

  const named = doctorIn(q) || (/^(and |aur )?.{0,30}(fee|timing|time|when|kab|kitni|branch|where|kahan)/.test(q) && q.length < 40 ? doctorIn(last.match(/^\*\*(Dr\. .+?)\*\*/)?.[1] || '') : undefined);
  if (named) return card(named, ur) + say(['\n\nType **book** to get a token.', '\n\nToken ke liye **book** likhein.']);
  if (/doctor|\bdr\b|\bfee|timing|schedule|specialist|available|डॉक्टर|ڈاکٹر/.test(q)) return table(ur) + say(['\n\nType **book** to get a token.', '\n\nToken ke liye **book** likhein.']);
  if (/\blab\b|\btest|\becg\b|x-?ray|\bcbc\b/.test(q)) return labTests.map((t) => `- **${t.name}**: ${rs(t.price)}. ${t.prep}.`).join('\n') + say(['\n\nBook on the [Lab Tests](#lab) page.', '\n\n[Lab Tests](#lab) page par book karein.']);
  if (/review|rating|feedback/.test(q)) return say(['Read or add reviews on the [Reviews](#reviews) page.', 'Reviews [yahan](#reviews) parhein ya likhein.']);
  if (/branch|location|address|\bmap|where|kahan|hospital|contact|phone|अस्पताल|ہسپتال/.test(q)) return branches.map((b) => `**${b.name}**\n- ${b.address}\n- ${b.phone}\n- ${b.hours}\n- [${ur ? 'Naqsha kholein' : 'Open map'}](${b.map})`).join('\n\n');
  if (/medicine|medication|pharmacy|tablet|drug|dawa|दवा|دوا/.test(q)) return say(['### Medicines at our pharmacy\n', '### Hamari pharmacy ki dawayein\n']) + stock.map((m) => `- **${m.name}**: ${m.kind}, ${rs(m.price)}${m.rx ? (ur ? ' (nuskha zaroori)' : ' (prescription)') : ''}`).join('\n') + say(['\n\nOrder on the [Pharmacy](#pharmacy) page.', '\n\n[Pharmacy](#pharmacy) page par order karein.']);
  if (/thank|shukriya|jazak|शुक्रिया|شکریہ/.test(q)) return say(['You are welcome. Take care!', 'Koi baat nahi. Apna khayal rakhein!']);
  if (/^(hi|hello|hey|salam|assalam|aoa|नमस्ते|سلام)/.test(q)) return say([
    'Hello, I am Aurora. I can help with:\n- **Doctors**, timings and fees\n- **Booking** a visit\n- **Branches** and maps\n- **Medicines**\n- Symptoms such as fever, headache, cough, stomach pain or allergy',
    'Walaikum salam, main Aurora hoon. Main in cheezon mein madad kar sakti hoon:\n- **Doctors**, waqt aur fee\n- Appointment **book** karna\n- **Branches** aur naqsha\n- **Dawayein**\n- Bukhar, sar dard, khansi, pet dard ya allergy jaisi alamaat']);
  return say([
    'I do not have a ready answer for that. I can help with doctors, booking, branches, medicines and common symptoms.\n\nFor any other question, press **Connect AI** at the top and add a Gemini key.',
    'Is ka tayyar jawab mere paas nahi hai. Main doctors, booking, branches, dawaon aur aam alamaat mein madad kar sakti hoon.\n\nBaqi har sawal ke liye upar **Connect AI** dabayein aur Gemini key daalein.']);
}
