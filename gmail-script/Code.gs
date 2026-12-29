// Sends appointment emails from your own Gmail. Setup steps are in README.md.
var DOCTORS = ['Dr. Bilal Ahmed', 'Dr. Ayesha Khan', 'Dr. Usman Tariq', 'Dr. Imran Qureshi', 'Dr. Sana Malik', 'Dr. Hina Raza', 'Dr. Hamza Sheikh', 'Dr. Mahnoor Javed', 'Dr. Faisal Mehmood', 'Dr. Sadia Akram', 'Dr. Kamran Yousaf', 'Dr. Rabia Siddiqui'];
var MAPS = { 'Islamabad E-11': '33.697603,72.971038', 'Wah Cantt': '33.7774812,72.7311438' };
var TITLES = { booked: 'Your appointment is booked', confirmed: 'Your appointment is confirmed', cancelled: 'Your appointment is cancelled' };

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    // Only fixed wording and checked values are sent, so nobody can use this address to send their own text.
    if (!TITLES[b.kind] || DOCTORS.indexOf(b.doctor) < 0 || !MAPS[b.branch]) return reply(false);
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(b.email) || b.email.length > 100) return reply(false);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^\d{2}:\d{2}$/.test(b.time) || !/^#HOSP-\d{4}$/.test(b.token)) return reply(false);
    var name = String(b.patient || '').replace(/[^A-Za-z\u0600-\u06FF\u0900-\u097F .'-]/g, '').slice(0, 40);

    // At most 5 emails a day to one address and 60 in total.
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    var store = PropertiesService.getScriptProperties();
    var day = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');
    var used = JSON.parse(store.getProperty('used') || '{}');
    if (used.day !== day) used = { day: day, total: 0, to: {} };
    var key = b.email.toLowerCase();
    if (used.total >= 60 || (used.to[key] || 0) >= 5) return reply(false);
    used.total++;
    used.to[key] = (used.to[key] || 0) + 1;
    store.setProperty('used', JSON.stringify(used));
    lock.releaseLock();

    var when = Utilities.formatDate(new Date(b.date + 'T' + b.time + ':00+05:00'), 'Asia/Karachi', "EEEE, d MMMM yyyy 'at' h:mm a");
    MailApp.sendEmail({
      to: b.email, name: 'Healthcare Bot', subject: TITLES[b.kind] + ' ' + b.token,
      body: 'Assalam o Alaikum ' + name + ',\n\n' + TITLES[b.kind] + '.\n\nToken: ' + b.token + '\nDoctor: ' + b.doctor + '\nDate and time: ' + when + '\nBranch: ' + b.branch +
        '\nDirections: https://www.google.com/maps/dir/?api=1&destination=' + MAPS[b.branch] + '\n\nDemo hospital project. This is not a real appointment.'
    });
    return reply(true);
  } catch (err) {
    return reply(false);
  }
}
function reply(ok) { return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON); }
