// Certificate eligibility and signature management. Loaded after documents.js.
// The same rules are enforced by a database trigger (database/setup.sql) in cloud mode.
const minAttendance = () => Number(state.settings.minAttendance ?? 75);

function certificateBlockers(stu) {
  if (!stu) return ["Student is not enrolled."];
  const out = [], r = resultSummary(stu);
  if (!stu.courseName) out.push("No course assigned.");
  if (stu.courseStatus !== "Completed") out.push("Course is not marked completed.");
  if ((stu.attendancePct || 0) < minAttendance()) out.push(`Attendance ${stu.attendancePct || 0}% is below ${minAttendance()}%.`);
  if (!r) out.push("Examination result is not added.");
  else if (!r.passed) out.push("Examination is not passed.");
  const due = (stu.feeTotal || 0) - (stu.feePaid || 0);
  if (due > 0) out.push(`Fee pending: ${formatINR(due)}.`);
  return out;
}

FIELDS.push(["completionDate", "Completion Date", "date"]);
const studentsTabBase = studentsTab;
studentsTab = () => studentsTabBase().replace('<div class="form-group full"><label for="f_photo">',
  () => `<div class="form-group"><label for="f_courseStatus">Course Status</label><select id="f_courseStatus">${["Ongoing", "Completed"].map(v => `<option ${editing && editing.courseStatus === v ? "selected" : ""}>${v}</option>`).join("")}</select></div><div class="form-group full"><label for="f_photo">`);
const saveStudentBase = saveStudent;
saveStudent = function (e) {
  // saveStudent copies "editing" first, so this field is carried into the saved record
  const status = $("f_courseStatus").value;
  const enroll = $("f_enrollmentNo").value.trim().toUpperCase();
  if (!editing && state.students.some(s => s.enrollmentNo === enroll)) return saveStudentBase(e);
  editing = { ...(editing || {}), courseStatus: status };
  return saveStudentBase(e);
};

// Signature: kept out of public website settings
const SIGN_KEY = APP_CONFIG.storageKey + "_signature";
let signature = null;
if (!CLOUD) { try { signature = JSON.parse(localStorage.getItem(SIGN_KEY)); } catch (e) {} }

async function storeSignature(next) {
  if (CLOUD) await upsert("signatures", { id: 1, data: next });
  else localStorage.setItem(SIGN_KEY, JSON.stringify(next));
  signature = next;
}
async function saveSignature(e) {
  e.preventDefault();
  const file = $("sigFile").files[0];
  try {
    let image = signature && signature.image;
    if (file) {
      if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 2e6) return showToast("Use a PNG or JPG under 2 MB.");
      const img = await createImageBitmap(file), scale = Math.min(1, 400 / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      image = c.toDataURL("image/png");
    }
    await storeSignature({ image, name: $("sigName").value.trim(), designation: $("sigRole").value.trim(), version: ((signature && signature.version) || 0) + 1 });
    switchAdminTab("signature"); showToast("Signature saved.");
  } catch (err) { showToast("Could not save signature: " + err.message); }
}
async function removeSignature() {
  if (!confirm("Remove the signature? Certificates already issued keep their copy.")) return;
  try { await storeSignature({ ...signature, image: "", version: signature.version + 1 }); switchAdminTab("signature"); }
  catch (err) { fail(err); }
}
const safeImage = v => /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v || "");

const eligibilityTabBase = switchAdminTab;
switchAdminTab = function (tab) {
  eligibilityTabBase(tab);
  if (CLOUD && !token) return;
  if (tab === "signature") {
    const s = signature || {};
    $("adminTabContent").innerHTML = `<div class="card"><h2 class="card-title">Signature Management</h2>
      ${safeImage(s.image) ? `<img src="${s.image}" alt="Current signature" style="max-width:200px;background:#fff;">` : "<p>No signature uploaded.</p>"}
      <form class="form-grid" onsubmit="saveSignature(event)">
      <div class="form-group"><label for="sigName">Signatory Name</label><input id="sigName" value="${esc(s.name || "")}" required></div>
      <div class="form-group"><label for="sigRole">Designation</label><input id="sigRole" value="${esc(s.designation || "Director")}" required></div>
      <div class="form-group full"><label for="sigFile">Signature image (PNG/JPG)</label><input id="sigFile" type="file" accept="image/png,image/jpeg"></div>
      <div class="form-group full"><button type="submit" class="btn btn-primary">Save</button> ${s.image ? `<button type="button" class="btn btn-danger" onclick="removeSignature()">Remove</button>` : ""}</div></form>
      <p>This is a scanned signature image, not a legal digital signature.</p></div>`;
  }
  if (tab === "settings") $("setBrand").closest("form").lastElementChild.insertAdjacentHTML("beforebegin", `<div class="form-group"><label for="setMinAtt">Minimum Attendance % for Certificate</label><input id="setMinAtt" type="number" min="0" max="100" value="${minAttendance()}"></div>`);
};
const eligibilitySettingsBase = saveWebsiteSettings;
saveWebsiteSettings = function (e) {
  const v = Number($("setMinAtt").value);
  state.settings.minAttendance = Math.min(100, Math.max(0, v));
  eligibilitySettingsBase(e);
};
const signatureLogin = adminLoginSubmit;
adminLoginSubmit = async function (e) {
  await signatureLogin(e);
  if (CLOUD && token) {
    try { const rows = await api("/rest/v1/signatures?select=data&id=eq.1"); signature = rows.length ? rows[0].data : null; }
    catch (err) { showToast("Signature not loaded: " + err.message); }
  }
};

// Issue: only for eligible students, one valid certificate per course
issueCertificateFromAdmin = async function (e) {
  e.preventDefault();
  const enroll = $("crtEnroll").value.trim().toUpperCase();
  const stu = state.students.find(s => s.enrollmentNo === enroll);
  const blockers = certificateBlockers(stu);
  if (blockers.length) return showToast("Not eligible: " + blockers.join(" "));
  const cert = {
    certNo: $("crtNo").value.trim().toUpperCase(), studentName: stu.name, enrollmentNo: enroll, courseName: stu.courseName,
    grade: resultSummary(stu).grade, issueDate: new Date().toLocaleDateString("en-CA"), completionDate: stu.completionDate || "",
    status: "Valid", signature: signature && signature.image ? { ...signature } : null
  };
  if (state.certificates.some(c => c.certNo === cert.certNo)) return showToast("This certificate number already exists.");
  if (state.certificates.some(c => c.enrollmentNo === enroll && c.courseName === cert.courseName && c.status === "Valid")) return showToast("This student already has a valid certificate.");
  if (!confirm(`Approve and issue certificate to ${stu.name}?`)) return;
  try {
    if (CLOUD) await upsert("certificates", { cert_no: cert.certNo, data: cert });
    state.certificates.unshift(cert); saveState();
    $("adminCertPreview").innerHTML = buildCertificateHTML(cert);
    showToast("Certificate issued: " + cert.certNo);
  } catch (err) { fail(err); }
};

// Student: locked until approved and eligible
const lockedStudentTab = switchStudentTab;
switchStudentTab = function (tab) {
  if (tab !== "certificate") return lockedStudentTab(tab);
  state.activeStudentTab = tab;
  const stu = state.activeStudent && (state.students.find(s => s.enrollmentNo === state.activeStudent.enrollmentNo) || null);
  if (!stu) return;
  const mine = state.certificates.filter(c => c.enrollmentNo === stu.enrollmentNo && c.courseName === stu.courseName);
  const cert = mine.find(c => c.status === "Valid");
  const reasons = certificateBlockers(stu);
  if (!cert) reasons.push(mine.length ? "Certificate has been revoked." : "Waiting for Admin approval.");
  $("studentTabContent").innerHTML = reasons.length
    ? `<div class="card"><h2 class="card-title">🔒 Certificate Locked</h2><ul>${reasons.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`
    : buildCertificateHTML(cert);
};

const signedCertificate = buildCertificateHTML;
buildCertificateHTML = function (cert) {
  let html = signedCertificate(cert);
  const sig = cert && cert.signature;
  if (cert && cert.completionDate) html = html.replace("<br>Place of Issue:", () => `<br>Completion Date: <b>${esc(dmy(cert.completionDate))}</b><br>Place of Issue:`);
  if (sig && safeImage(sig.image)) html = html.replace(/<div>[^<]*<\/div><\/div>\s*<div class="nl-foot">/, () => `<div><img class="nl-sign" src="${sig.image}" alt="Signature">${esc(sig.name)}<br>${esc(sig.designation)}</div></div>\n    <div class="nl-foot">`);
  return html;
};

document.querySelector('[data-atab="marksheet"]').insertAdjacentHTML("afterend", `<button class="side-btn" data-atab="signature" onclick="switchAdminTab('signature')">Signature</button>`);
