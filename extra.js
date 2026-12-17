// Cloud (Supabase) mode, students, results, marksheet and backup.
// Cloud mode is on only when supabaseUrl and supabaseAnonKey are set in config.js.
const CLOUD = Boolean(APP_CONFIG.supabaseUrl && APP_CONFIG.supabaseAnonKey);
let token = "";
let contentLoaded = false; // never overwrite cloud content that was not read first
const $ = id => document.getElementById(id);
const esc = escapeHTML;

async function api(path, { method = "GET", body, prefer } = {}) {
  const res = await fetch(APP_CONFIG.supabaseUrl.replace(/\/$/, "") + path, {
    method,
    headers: {
      apikey: APP_CONFIG.supabaseAnonKey,
      Authorization: "Bearer " + (token || APP_CONFIG.supabaseAnonKey),
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(res.status === 401 ? "Session expired or wrong login. Please sign in again." : "Server error " + res.status);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const upsert = (table, row) => api("/rest/v1/" + table, { method: "POST", body: row, prefer: "resolution=merge-duplicates,return=minimal" });
const fail = err => showToast("Not saved online: " + err.message);

function refreshAll() { applyBrandingAndSettings(); renderCoursesList(); renderNotices(); }

// Persistence
const localSave = saveState;
saveState = function () {
  if (!CLOUD) return localSave();
  if (token && state.adminLoggedIn && contentLoaded) {
    upsert("site_content", { id: 1, data: { settings: state.settings, courses: state.courses, notices: state.notices } }).catch(fail);
  }
};

async function loadContent() {
  const rows = await api("/rest/v1/site_content?select=data&id=eq.1");
  const d = rows && rows[0] && rows[0].data;
  if (d) {
    state.settings = { ...state.settings, ...d.settings };
    state.courses = d.courses || state.courses;
    state.notices = d.notices || [];
  }
  contentLoaded = true;
  refreshAll();
}

// Login forms
function loginFields(prefix) {
  return `<div class="form-group"><label for="${prefix}Email">Email</label><input id="${prefix}Email" type="email" autocomplete="username" required></div>
    <div class="form-group"><label for="${prefix}Pass">Password</label><input id="${prefix}Pass" type="password" autocomplete="current-password" required></div>
    <button type="submit" class="btn btn-primary">Sign In</button>`;
}
async function signIn(prefix) {
  const data = await api("/auth/v1/token?grant_type=password", { method: "POST", body: { email: $(prefix + "Email").value.trim(), password: $(prefix + "Pass").value } });
  token = data.access_token;
}

const localAdminLogin = adminLoginSubmit;
adminLoginSubmit = async function (e) {
  if (!CLOUD) return localAdminLogin(e);
  e.preventDefault();
  const form = e.target;
  try {
    token = "";
    await signIn("admLogin");
    if (!(await api("/rest/v1/rpc/is_admin", { method: "POST", body: {} }))) throw new Error("This account is not an admin.");
    await loadContent();
    const [students, certs, enquiries] = await Promise.all([
      api("/rest/v1/students?select=data&order=enrollment_no"),
      api("/rest/v1/certificates?select=data&order=cert_no.desc"),
      api("/rest/v1/enquiries?select=data&order=created_at.desc")
    ]);
    state.students = students.map(r => r.data);
    state.certificates = certs.map(r => r.data);
    state.enquiries = enquiries.map(r => r.data);
    state.adminLoggedIn = true;
    form.reset();
    $("adminLoginCard").style.display = "none";
    $("adminWorkspace").style.display = "block";
    switchAdminTab(state.activeAdminTab);
  } catch (err) { token = ""; showToast(err.message); }
};

function clearPrivate() {
  if (!CLOUD) return;
  token = "";
  state.students = []; state.certificates = []; state.enquiries = [];
  $("adminTabContent").innerHTML = ""; $("studentTabContent").innerHTML = "";
}
const localAdminLogout = adminLogout;
adminLogout = function () { localAdminLogout(); clearPrivate(); };
const localStudentLogout = studentLogout;
studentLogout = function () { localStudentLogout(); clearPrivate(); };

const localStudentLogin = studentLoginSubmit;
studentLoginSubmit = async function (e) {
  if (!CLOUD) return localStudentLogin(e);
  e.preventDefault();
  const form = e.target;
  try {
    adminLogout();
    await signIn("stuLogin");
    const email = $("stuLoginEmail").value.trim().toLowerCase();
    const rows = (await api("/rest/v1/students?select=data")).filter(r => String(r.data.email).toLowerCase() === email);
    if (!rows.length) throw new Error("No student record is linked to this email.");
    state.students = rows.map(r => r.data);
    state.certificates = (await api("/rest/v1/certificates?select=data")).map(r => r.data);
    const stu = state.activeStudent = state.students[0];
    form.reset();
    $("studentLoginCard").style.display = "none";
    $("studentDashboardArea").style.display = "block";
    $("stuWelcomeTitle").textContent = "Welcome, " + stu.name;
    $("stuMetaText").textContent = `Enrollment: ${stu.enrollmentNo} • Course: ${stu.courseName} • Attendance: ${stu.attendancePct}% • Fees Paid: ${formatINR(stu.feePaid)} / ${formatINR(stu.feeTotal)}`;
    switchStudentTab(state.activeStudentTab);
  } catch (err) { token = ""; showToast(err.message); }
};

// Public enquiry and certificate verification
const netlifySend = sendNetlifyForm;
sendNetlifyForm = async function (formName, d) {
  let saved = false;
  if (CLOUD && formName === "admission") {
    try {
      await api("/rest/v1/enquiries", { method: "POST", prefer: "return=minimal", body: { ref: d.ref + "-" + Date.now(), data: {
        id: d.ref, studentName: d.student_name, guardianName: d.guardian_name, dob: d.dob, mobile: d.mobile, email: d.email,
        courseCode: d.course, qualification: d.qualification, admissionDate: d.admission_date, address: d.address, message: d.message, status: "New" } } });
      saved = true;
    } catch (err) { console.warn(err); }
  }
  return (await netlifySend(formName, d)) || saved;
};

const localVerify = verifyCertificateAction;
verifyCertificateAction = async function (e) {
  if (!CLOUD) return localVerify(e);
  e.preventDefault();
  try {
    const c = await api("/rest/v1/rpc/verify_certificate", { method: "POST", body: { p_no: $("verifyCertInput").value } });
    $("verifyResultBox").innerHTML = c
      ? `<div class="card"><strong>${esc(c.certNo)}</strong> <span class="badge ${c.status === "Valid" ? "badge-green" : "badge-red"}">${esc(c.status)}</span><p>${esc(c.studentName)} • ${esc(c.courseName)} • ${esc(c.issueDate)}</p></div>`
      : `<div class="card"><span class="badge badge-red">Not Found</span></div>`;
  } catch (err) { showToast(err.message); }
};

// Marks: one "Subject, obtained, maximum" per line
function parseMarks(text) {
  return text.split("\n").map(l => l.split(",").map(x => x.trim()))
    .filter(p => (p.length === 3 || p.length === 4) && p[0] && +p[2] > 0 && +p[1] >= 0 && +p[1] <= +p[2] && (!p[3] || (+p[3] >= 0 && +p[3] <= +p[2])))
    .map(([subject, got, max, min]) => ({ subject, got: +got, max: +max, min: min ? +min : Math.ceil(max * 0.4) }));
}

// Empty data must not crash the document builders
for (const [name, label] of [["buildCertificateHTML", "certificate"], ["buildAdmitCardHTML", "student"], ["buildIdCardHTML", "student"]]) {
  const original = window[name];
  window[name] = (item, ...rest) => item ? original(item, ...rest) : `<div class="card">No ${label} added yet.</div>`;
}

const localStudentTab = switchStudentTab;
switchStudentTab = function (tab) {
  if (tab !== "marks" && !(CLOUD && tab === "certificate")) return localStudentTab(tab);
  state.activeStudentTab = tab;
  const stu = state.activeStudent;
  if (!stu) return;
  $("studentTabContent").innerHTML = tab === "marks" ? marksheetHTML(stu)
    : buildCertificateHTML(state.certificates.find(c => c.enrollmentNo === stu.enrollmentNo));
};

// Admin: students, documents, backup
const FIELDS = [["enrollmentNo", "Enrollment No *"], ["name", "Name *"], ["guardianName", "Father's Name"], ["motherName", "Mother's Name"], ["rollNo", "Roll No"], ["session", "Session (2026-27)"], ["duration", "Course Duration"], ["dob", "Date of Birth", "date"], ["email", "Login Email", "email"], ["courseName", "Course *"], ["validity", "Valid Thru"], ["batch", "Batch"], ["attendancePct", "Attendance %", "number"], ["feeTotal", "Total Fee", "number"], ["feePaid", "Fee Paid", "number"]];
let docIndex = 0;
let editing = null;

function studentsTab() {
  const s = editing || {};
  return `<div class="card"><h2 class="card-title">${editing ? "Edit" : "Add"} Student</h2><form class="form-grid" onsubmit="saveStudent(event)">
    ${FIELDS.map(([k, label, type]) => `<div class="form-group"><label for="f_${k}">${label}</label><input id="f_${k}" type="${type || "text"}" ${type === "number" ? 'min="0"' : ""} value="${esc(s[k] ?? "")}" ${label.endsWith("*") ? "required" : ""} ${k === "enrollmentNo" && editing ? "readonly" : ""}></div>`).join("")}
    <div class="form-group full"><label for="f_photo">Student Photo</label>${s.photo ? `<img src="${esc(s.photo)}" alt="" width="70">` : ""}<input id="f_photo" type="file" accept="image/*"></div>
    <div class="form-group full"><label for="f_marks">Result (one per line: Subject, marks, max, pass marks)</label><textarea id="f_marks" rows="4">${esc((s.marks || []).map(m => `${m.subject}, ${m.got}, ${m.max}, ${m.min ?? Math.ceil(m.max * 0.4)}`).join("\n"))}</textarea></div>
    <div class="form-group full"><button class="btn btn-primary" type="submit">Save Student</button></div></form></div>
    <div class="table-wrap"><table><thead><tr><th>Enrollment</th><th>Name</th><th>Due</th><th>Action</th></tr></thead><tbody>${state.students.map((x, i) => `<tr><td>${esc(x.enrollmentNo)}</td><td>${esc(x.name)}</td><td>${formatINR((x.feeTotal || 0) - (x.feePaid || 0))}</td>
    <td><button class="btn btn-secondary btn-sm" onclick="editStudent(${i})">Edit</button> <button class="btn btn-danger btn-sm" onclick="deleteStudent(${i})">Delete</button></td></tr>`).join("")}</tbody></table></div>`;
}
function editStudent(i) { editing = state.students[i]; switchAdminTab("students"); }
async function saveStudent(e) {
  e.preventDefault();
  const s = { ...(editing || {}) }; // keeps photo and attendance on edit
  FIELDS.forEach(([k, , type]) => { const v = $("f_" + k).value.trim(); s[k] = type === "number" ? Number(v) || 0 : v; });
  s.enrollmentNo = s.enrollmentNo.toUpperCase();
  const raw = $("f_marks").value.trim();
  s.marks = parseMarks(raw);
  if (raw && s.marks.length !== raw.split("\n").filter(l => l.trim()).length) return showToast("Check result lines: Subject, marks, max, pass marks (optional)");
  const i = state.students.findIndex(x => x.enrollmentNo === s.enrollmentNo);
  if (i >= 0 && !editing) return showToast("This enrollment number already exists.");
  try {
    const file = $("f_photo").files[0];
    if (file) s.photo = await resizePhoto(file);
    if (CLOUD) await upsert("students", { enrollment_no: s.enrollmentNo, data: s });
    if (i >= 0) state.students[i] = s; else state.students.push(s);
    editing = null; saveState(); switchAdminTab("students"); showToast("Student saved.");
  } catch (err) { fail(err); }
}
async function deleteStudent(i) {
  const s = state.students[i];
  if (!confirm(`Delete student "${s.name}" permanently?`)) return;
  try {
    if (CLOUD) await api("/rest/v1/students?enrollment_no=eq." + encodeURIComponent(s.enrollmentNo), { method: "DELETE" });
    state.students.splice(i, 1); editing = null; docIndex = 0; saveState(); switchAdminTab("students");
  } catch (err) { fail(err); }
}
function pickStudent(i) { docIndex = +i; switchAdminTab(state.activeAdminTab); }

async function toggleRevoke(i) {
  const c = state.certificates[i];
  const next = { ...c, status: c.status === "Valid" ? "Revoked" : "Valid" };
  if (!confirm(`Mark ${c.certNo} as ${next.status}?`)) return;
  try {
    if (CLOUD) await upsert("certificates", { cert_no: next.certNo, data: next });
    state.certificates[i] = next; saveState(); switchAdminTab("certificate");
  } catch (err) { fail(err); }
}
const localIssue = issueCertificateFromAdmin;
issueCertificateFromAdmin = function (e) {
  const before = state.certificates.length;
  localIssue(e);
  const c = state.certificates[0];
  if (CLOUD && state.certificates.length > before) upsert("certificates", { cert_no: c.certNo, data: c }).catch(fail);
};
function deleteNotice(i) {
  if (!confirm("Delete this notice?")) return;
  state.notices.splice(i, 1); saveState(); renderNotices(); switchAdminTab("notices");
}

function downloadBackup() {
  const data = { settings: state.settings, courses: state.courses, notices: state.notices, students: state.students, certificates: state.certificates, enquiries: state.enquiries };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = "nlce-backup.json"; a.click(); URL.revokeObjectURL(url);
}
async function restoreBackup(input) {
  try {
    const d = JSON.parse(await input.files[0].text());
    if (!["courses", "notices", "students", "certificates", "enquiries"].every(k => Array.isArray(d[k])) || !d.settings) throw new Error("Not a valid backup file.");
    if (!confirm("Restore this backup? Matching records will be overwritten.")) return;
    if (CLOUD) {
      // Adds/updates records; does not delete newer ones. Enquiries stay as they are online.
      for (const s of d.students) await upsert("students", { enrollment_no: s.enrollmentNo, data: s });
      for (const c of d.certificates) await upsert("certificates", { cert_no: c.certNo, data: c });
      delete d.enquiries;
    }
    Object.assign(state, d); saveState(); refreshAll(); switchAdminTab("overview"); showToast("Backup restored.");
  } catch (err) { showToast("Restore failed: " + err.message); }
  finally { input.value = ""; }
}

const localAdminTab = switchAdminTab;
switchAdminTab = function (tab) {
  if (CLOUD && !token) return;
  localAdminTab(tab);
  const area = $("adminTabContent");
  if (tab === "students") area.innerHTML = studentsTab();
  if (tab === "admitcard" || tab === "idcard" || tab === "marksheet") {
    const stu = state.students[docIndex];
    const picker = `<select class="no-print" aria-label="Select student" onchange="pickStudent(this.value)">${state.students.map((x, i) => `<option value="${i}" ${i === docIndex ? "selected" : ""}>${esc(x.enrollmentNo)} - ${esc(x.name)}</option>`).join("")}</select>`;
    const doc = tab === "admitcard" ? buildAdmitCardHTML(stu, "Final Examination") : tab === "idcard" ? buildIdCardHTML(stu) : marksheetHTML(stu);
    area.innerHTML = `<div class="card">${picker}${doc}</div>`;
  }
  if (tab === "certificate") {
    if (CLOUD) ["crtNo", "crtName", "crtEnroll", "crtCourse", "crtGrade"].forEach(id => $(id).value = "");
    area.insertAdjacentHTML("beforeend", `<div class="card no-print">${state.certificates.map((c, i) => `<p>${esc(c.certNo)} • ${esc(c.studentName)} • ${esc(c.status)} <button class="btn btn-secondary btn-sm" onclick="toggleRevoke(${i})">${c.status === "Valid" ? "Revoke" : "Restore"}</button></p>`).join("")}</div>`);
  }
  if (tab === "notices") area.insertAdjacentHTML("beforeend", `<div class="card">${state.notices.map((n, i) => `<p>${esc(n.title)} <button class="btn btn-danger btn-sm" onclick="deleteNotice(${i})">Delete</button></p>`).join("")}</div>`);
  if (tab === "overview") area.insertAdjacentHTML("beforeend", `<div class="card" style="margin-top:1rem;"><h2 class="card-title">Students: ${state.students.length}</h2><h3>Backup & Restore</h3><button class="btn btn-secondary btn-sm" onclick="downloadBackup()">Download Backup</button> <label>Restore: <input type="file" accept=".json" onchange="restoreBackup(this)"></label></div>`);
};

// Public results page
async function checkResult(e) {
  e.preventDefault();
  const enroll = $("resEnroll").value.trim().toUpperCase(), dob = $("resDob").value;
  try {
    const r = CLOUD ? await api("/rest/v1/rpc/get_result", { method: "POST", body: { p_enroll: enroll, p_dob: dob } })
      : state.students.find(s => s.enrollmentNo === enroll && s.dob === dob);
    $("resultBox").innerHTML = r ? marksheetHTML(r) : `<div class="card">No result found. Check enrollment number and date of birth.</div>`;
  } catch (err) { showToast(err.message); }
}

// Start-up
document.querySelector('[data-atab="admissions"]').insertAdjacentHTML("beforebegin", `<button class="side-btn" data-atab="students" onclick="editing=null;switchAdminTab('students')">Students, Fees & Result</button>`);
document.querySelector('[data-atab="certificate"]').insertAdjacentHTML("afterend", `<button class="side-btn" data-atab="marksheet" onclick="switchAdminTab('marksheet')">Marksheet</button>`);
document.querySelector('button[onclick="switchStudentTab(\'admit\')"]').insertAdjacentHTML("beforebegin", `<button class="btn btn-secondary btn-sm" onclick="switchStudentTab('marks')">Result</button>`);

if (CLOUD) {
  state.students = []; state.certificates = []; state.enquiries = []; state.notices = [];
  try { localStorage.removeItem(APP_CONFIG.storageKey); } catch (e) {}
  $("modeBadge").hidden = true;
  for (const [card, prefix, title, handler] of [["adminLoginCard", "admLogin", "Admin Login", "adminLoginSubmit"], ["studentLoginCard", "stuLogin", "Student Login", "studentLoginSubmit"]]) {
    $(card).innerHTML = `<h1 class="section-title">${title}</h1><form class="form-grid" onsubmit="${handler}(event)">${loginFields(prefix)}</form>`;
  }
  renderNotices();
  loadContent().catch(() => showToast("Could not load latest content."));
}

// Student photo, resized so records stay small
async function resizePhoto(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 300 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
const photoTag = s => s && /^data:image\//.test(s.photo) ? `<img src="${esc(s.photo)}" alt="Student photo" style="width:80px;height:96px;object-fit:cover;border:1px solid #cbd5e1;margin:.5rem auto;">` : "";

// Photo on admit and ID cards
const admitBase = buildAdmitCardHTML;
buildAdmitCardHTML = (stu, exam) => admitBase(stu, exam).replace('<div style="display:grid;', () => photoTag(stu) + '<div style="display:grid;');
const idBase = buildIdCardHTML;
buildIdCardHTML = stu => idBase(stu).replace('<div style="padding:1rem;font-size:0.88rem;">', m => m + photoTag(stu));

// Registration numbers in Website Settings
const settingsTabBase = switchAdminTab;
switchAdminTab = function (tab) {
  settingsTabBase(tab);
  if (CLOUD && !token) return;
  if (tab === "settings") {
    const s = state.settings;
    $("setBrand").closest("form").lastElementChild.insertAdjacentHTML("beforebegin", `<div class="form-group"><label for="setMsmeNo">Udyam Registration No</label><input id="setMsmeNo" value="${esc(s.msmeNumber || "")}"></div><div class="form-group"><label for="setPlace">Place of Issue</label><input id="setPlace" value="${esc(s.placeOfIssue || "Chitrakoot")}"></div><div class="form-group"><label for="setIsoNo">ISO Certificate No</label><input id="setIsoNo" value="${esc(s.isoNumber || "")}"></div>`);
  }
  if (tab === "attendance") showAttendance("", new Date().toLocaleDateString("en-CA"));
};
const settingsSaveBase = saveWebsiteSettings;
saveWebsiteSettings = function (e) {
  state.settings.msmeNumber = $("setMsmeNo").value.trim();
  state.settings.isoNumber = $("setIsoNo").value.trim();
  state.settings.placeOfIssue = $("setPlace").value.trim();
  settingsSaveBase(e);
};

// Batch-wise, date-wise attendance
function showAttendance(batch, date) {
  const batches = [...new Set(state.students.map(s => s.batch).filter(Boolean))];
  const list = state.students.filter(s => !batch || s.batch === batch);
  $("adminTabContent").innerHTML = `<div class="card"><h2 class="card-title">Attendance</h2><div class="form-grid">
    <div class="form-group"><label for="attBatch">Batch</label><select id="attBatch" onchange="showAttendance(this.value, $('attDate').value)"><option value="">All batches</option>${batches.map(b => `<option value="${esc(b)}" ${b === batch ? "selected" : ""}>${esc(b)} (${state.students.filter(s => s.batch === b).length})</option>`).join("")}</select></div>
    <div class="form-group"><label for="attDate">Date</label><input id="attDate" type="date" value="${esc(date)}" onchange="showAttendance($('attBatch').value, this.value)"></div></div>
    ${list.map(s => { const v = (s.attendance || {})[date] || ""; return `<p><label>${esc(s.enrollmentNo)} • ${esc(s.name)} (${s.attendancePct || 0}%)<select data-enroll="${esc(s.enrollmentNo)}">${[["", "Not marked"], ["P", "Present"], ["A", "Absent"]].map(([k, t]) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select></label></p>`; }).join("") || "<p>No students yet.</p>"}
    <button class="btn btn-primary" onclick="saveAttendance()">Save Attendance</button></div>`;
}
async function saveAttendance() {
  const date = $("attDate").value, batch = $("attBatch").value;
  if (!date) return showToast("Choose a date.");
  try {
    for (const select of document.querySelectorAll("#adminTabContent select[data-enroll]")) {
      const i = state.students.findIndex(s => s.enrollmentNo === select.dataset.enroll);
      const old = state.students[i], attendance = { ...(old.attendance || {}) };
      if ((attendance[date] || "") === select.value) continue;
      if (select.value) attendance[date] = select.value; else delete attendance[date];
      const days = Object.values(attendance);
      const next = { ...old, attendance, attendancePct: days.length ? Math.round(days.filter(d => d === "P").length / days.length * 100) : 0 };
      if (CLOUD) await upsert("students", { enrollment_no: next.enrollmentNo, data: next });
      state.students[i] = next;
    }
    saveState(); showAttendance(batch, date); showToast("Attendance saved.");
  } catch (err) { fail(err); }
}
document.querySelector('[data-atab="students"]').insertAdjacentHTML("afterend", `<button class="side-btn" data-atab="attendance" onclick="switchAdminTab('attendance')">Batch & Attendance</button>`);

// Page links (#courses, #results, #verify=CERTNO)
const navigateBase = navigateTo;
navigateTo = function (page) {
  navigateBase(page);
  if (location.hash !== "#" + page) history.pushState(null, "", "#" + page);
};
function openFromHash() {
  const [page, value] = location.hash.slice(1).split("=");
  if (!page || !$("page-" + page)) return;
  navigateBase(page);
  if (page === "verify" && value) {
    try { $("verifyCertInput").value = decodeURIComponent(value); } catch (e) { return; }
    $("verifyCertInput").form.requestSubmit();
  }
}
window.addEventListener("popstate", openFromHash);
openFromHash();
