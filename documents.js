// NEXT LEVEL certificate and marksheet (A4 portrait). Loaded after extra.js.
const dmy = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d.split("-").reverse().join("-") : (d || "");

function resultSummary(stu) {
  const marks = (stu && stu.marks) || [];
  if (!marks.length) return null;
  const got = marks.reduce((a, m) => a + m.got, 0), max = marks.reduce((a, m) => a + m.max, 0);
  const pct = got / max * 100;
  const passed = pct >= 40 && marks.every(m => m.got >= (m.min ?? Math.ceil(m.max * 0.4)));
  return {
    marks, got, max, pct: pct.toFixed(2), passed,
    grade: !passed ? "F" : pct >= 80 ? "A+" : pct >= 70 ? "A" : pct >= 55 ? "B" : "C",
    division: !passed ? "-" : pct >= 60 ? "First" : pct >= 45 ? "Second" : "Third"
  };
}

function docSheet(leftLabel, leftValue, enroll, title, body, footNote) {
  const s = state.settings;
  const reg = [s.msmeCertified && (s.msmeBadgeText || "MSME Registered") + (s.msmeNumber ? " • Udyam No: " + s.msmeNumber : ""),
    s.isoCertified && (s.isoBadgeText || "ISO 9001") + (s.isoNumber ? " • Certificate No: " + s.isoNumber : "")].filter(Boolean);
  return `<div class="no-print" style="text-align:right;margin-bottom:.5rem;"><button class="btn btn-primary btn-sm" onclick="window.print()">Print / Save PDF</button></div>
  <div class="nl-doc"><div class="nl-in">
    <header class="nl-head">
      <img src="assets/images/logo.svg" alt="Logo">
      <div><h2>${esc(s.brandName)}</h2><div class="nl-tag">${esc(s.tagline)}</div><div>${esc(s.address)}</div>${reg.map(r => `<div class="nl-reg">${esc(r)}</div>`).join("")}</div>
    </header>
    <div class="nl-ids"><span>${leftLabel}: <b>${esc(leftValue)}</b></span><span>Enrollment No: <b>${esc(enroll)}</b></span></div>
    <h3 class="nl-title">${esc(title)}</h3>
    <div class="nl-body">${body}</div>
    <div class="nl-signs"><div>Checked By</div><div>Exam Controller</div><div>${esc(s.signatoryName || "Authorised Signatory")}</div></div>
    <div class="nl-foot">${footNote}</div>
  </div></div>`;
}
const qrBlock = certNo => `<div class="nl-qr">${QR(location.origin + location.pathname + "#verify=" + encodeURIComponent(certNo), "100%")}<span>Scan to verify</span></div>`;
const info = pairs => `<div class="nl-info">${pairs.filter(p => p[1]).map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>`;

buildCertificateHTML = function (cert) {
  if (!cert) return `<div class="card">No certificate added yet.</div>`;
  const s = state.settings;
  const stu = state.students.find(x => x.enrollmentNo === cert.enrollmentNo) || {};
  const r = resultSummary(stu);
  const body = `
    ${cert.status !== "Valid" ? `<div class="nl-revoked">REVOKED</div>` : ""}
    <p>${esc(s.certBodyPrefix || "This is to certify that")}</p>
    <div class="nl-name">${esc(cert.studentName)}</div>
    <div class="nl-person">${info([["Father's Name", stu.guardianName], ["Mother's Name", stu.motherName], ["Date of Birth", dmy(stu.dob)], ["Roll No", stu.rollNo]])}${photoTag(stu)}</div>
    <p>${esc(s.certBodyMiddle || "has successfully completed")}</p>
    <div class="nl-course">${esc(cert.courseName)}</div>
    <div class="nl-chips">${[["Percentage", r && r.pct + "%"], ["Division", r && r.division], ["Grade", r ? r.grade : cert.grade], ["Duration", stu.duration], ["Session", stu.session]].filter(c => c[1]).map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>
    <div class="nl-issue"><div>Issue Date: <b>${esc(dmy(cert.issueDate))}</b><br>Place of Issue: <b>${esc(s.placeOfIssue || "Chitrakoot")}</b></div>${qrBlock(cert.certNo)}</div>`;
  return docSheet("Certificate No", cert.certNo, cert.enrollmentNo, s.certTitle || "CERTIFICATE OF COURSE COMPLETION", body,
    `Verify this certificate at ${esc(location.host)} using Certificate No ${esc(cert.certNo)}`);
};

marksheetHTML = function (stu) {
  const r = resultSummary(stu);
  if (!r) return `<div class="card">Result has not been added yet.</div>`;
  const s = state.settings;
  const cert = state.certificates.find(c => c.enrollmentNo === stu.enrollmentNo);
  const code = String(stu.courseName || "SUB").split(/[\s–-]/)[0].toUpperCase();
  const body = `
    <div class="nl-course">${esc(stu.courseName)}</div>
    <div class="nl-person">${info([["Student Name", stu.name], ["Father's Name", stu.guardianName], ["Mother's Name", stu.motherName], ["Date of Birth", dmy(stu.dob)], ["Roll No", stu.rollNo], ["Duration", stu.duration], ["Session", stu.session]])}${photoTag(stu)}</div>
    <table class="nl-table"><thead><tr><th>Paper</th><th>Subject</th><th>Max</th><th>Min</th><th>Obtained</th></tr></thead><tbody>
      ${r.marks.map((m, i) => `<tr><td>${esc(code)}-${String(i + 1).padStart(2, "0")}</td><td>${esc(m.subject)}</td><td>${m.max}</td><td>${m.min ?? Math.ceil(m.max * 0.4)}</td><td>${m.got}</td></tr>`).join("")}
    </tbody></table>
    <div class="nl-chips">${[["Total", r.got + "/" + r.max], ["Percentage", r.pct + "%"], ["Grade", r.grade], ["Division", r.division], ["Result", r.passed ? "Passed" : "Failed"]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>
    <div class="nl-issue"><div>Issue Date: <b>${cert ? esc(dmy(cert.issueDate)) : "__________"}</b><br>Place of Issue: <b>${esc(s.placeOfIssue || "Chitrakoot")}</b></div>${cert ? qrBlock(cert.certNo) : ""}</div>`;
  return docSheet("Roll No", stu.rollNo || "-", stu.enrollmentNo, "STATEMENT OF MARKS", body, `${esc(s.brandName)} • ${esc(s.address)}`);
};

// Choose a saved student to fill the certificate form
function fillCertificate(i) {
  const stu = state.students[i];
  if (!stu) return;
  const r = resultSummary(stu);
  $("crtName").value = stu.name; $("crtEnroll").value = stu.enrollmentNo; $("crtCourse").value = stu.courseName;
  $("crtGrade").value = r ? `Grade ${r.grade} (${r.pct}%)` : "";
  if (r && !r.passed) showToast("Note: this student has not passed.");
}
const documentsTabBase = switchAdminTab;
switchAdminTab = function (tab) {
  documentsTabBase(tab);
  if (tab !== "certificate" || (CLOUD && !token)) return;
  const year = new Date().getFullYear();
  let n = 1;
  while (state.certificates.some(c => c.certNo === `NLCE-CERT-${year}-${String(n).padStart(3, "0")}`)) n++;
  $("crtNo").value = `NLCE-CERT-${year}-${String(n).padStart(3, "0")}`;
  ["crtName", "crtEnroll", "crtCourse", "crtGrade"].forEach(id => $(id).value = "");
  $("crtNo").closest(".card").classList.add("no-print");
  $("crtNo").closest("form").insertAdjacentHTML("afterbegin", `<div class="form-group full"><label for="crtPick">Select Student</label><select id="crtPick" onchange="fillCertificate(this.value)"><option value="">-- choose --</option>${state.students.map((x, i) => `<option value="${i}">${esc(x.enrollmentNo)} - ${esc(x.name)}</option>`).join("")}</select></div>`);
};

// Printing a document should print only the document
$("stuWelcomeTitle").closest(".card").classList.add("no-print");
