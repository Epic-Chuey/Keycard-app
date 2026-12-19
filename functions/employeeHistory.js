// Employee Submission History (added 2026-09-26, per Huy's request - rename
// Electrical into Employee, keep all the Submission-history features Wi-Fi's
// own tab already has) - same shape as functions/wifiHistory.js, sanitizing
// the New Hire/End Assignment entry shape buildEmployee() (functions/
// emailRequest.js) reads instead of Wi-Fi's Office/Warehouse/Company shape.
// See functions/index.js's recordEmployeeSubmission/deleteEmployeeHistory/
// setEmployeeHistoryStatus callables and docs/email-request-attachments-embed-tab.md.
//
// One doc per submission at employeeRequestHistory/{requestId}, requestId is
// minted CLIENT-SIDE (public/index.html embed script) the first time an
// Employee send succeeds. All writes are `.set(..., {merge:true})` from
// functions/index.js's onCall handlers (Admin SDK) - this file only holds
// the pure, dependency-free sanitizers those handlers share.

const EMPLOYEE_REQUEST_HISTORY_COLLECTION = "employeeRequestHistory";
const EMPLOYEE_REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

// Two entry shapes share this one sanitizer (2026-09-26, later pass, once
// New Hire's wizard got its own real submission): the OLD session-based
// shape (action "newHire"/"endAssignment" - employeeName/position/
// department/startDate/manager/endDate/reason/notes) and the NEW wizard
// shape (action "newHireV2" - fullName/employeeId/hiringType[]/etc., see
// buildEmployeeNewHire()/eraRecordEmpNhHistoryOnSend(), functions/
// emailRequest.js and public/index.html respectively). Dispatched by
// e.action so a differently-shaped entry never gets silently mapped onto
// the wrong field whitelist (which would just produce a record full of
// empty strings, discarding every real value - the exact failure mode the
// distinct "newHireV2" action string exists to avoid).
function sanitizeEmployeeEntriesSummary(arr) {
  if (!Array.isArray(arr)) return [];
  const sanitizeStringArray = (v, maxLen, maxItemLen) =>
    Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, maxLen).map((x) => x.trim().slice(0, maxItemLen)) : [];
  return arr
    .filter((e) => e && typeof e === "object")
    .slice(0, 20)
    .map((e) => {
      const action = typeof e.action === "string" ? e.action.trim().slice(0, 40) : "";
      if (action === "newHireV2") {
        return {
          action,
          fullName: typeof e.fullName === "string" ? e.fullName.trim().slice(0, 200) : "",
          employeeId: typeof e.employeeId === "string" ? e.employeeId.trim().slice(0, 100) : "",
          position: typeof e.position === "string" ? e.position.trim().slice(0, 200) : "",
          reportsTo: typeof e.reportsTo === "string" ? e.reportsTo.trim().slice(0, 200) : "",
          department: typeof e.department === "string" ? e.department.trim().slice(0, 200) : "",
          company: typeof e.company === "string" ? e.company.trim().slice(0, 200) : "",
          locationSite: typeof e.locationSite === "string" ? e.locationSite.trim().slice(0, 300) : "",
          hireDate: typeof e.hireDate === "string" ? e.hireDate.trim().slice(0, 40) : "",
          hiringType: sanitizeStringArray(e.hiringType, 10, 60),
          agencyName: typeof e.agencyName === "string" ? e.agencyName.trim().slice(0, 200) : "",
          accessSetup: sanitizeStringArray(e.accessSetup, 20, 60),
          devices: sanitizeStringArray(e.devices, 10, 60),
          deviceOptions: sanitizeStringArray(e.deviceOptions, 20, 60),
        };
      }
      return {
        action,
        employeeName: typeof e.employeeName === "string" ? e.employeeName.trim().slice(0, 200) : "",
        position: typeof e.position === "string" ? e.position.trim().slice(0, 200) : "",
        department: typeof e.department === "string" ? e.department.trim().slice(0, 200) : "",
        startDate: typeof e.startDate === "string" ? e.startDate.trim().slice(0, 40) : "",
        manager: typeof e.manager === "string" ? e.manager.trim().slice(0, 200) : "",
        endDate: typeof e.endDate === "string" ? e.endDate.trim().slice(0, 40) : "",
        reason: typeof e.reason === "string" ? e.reason.trim().slice(0, 500) : "",
        notes: typeof e.notes === "string" ? e.notes.trim().slice(0, 2000) : "",
      };
    });
}

function sanitizeEmployeeExtraLocationLines(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((s) => typeof s === "string" && s.trim())
    .slice(0, 20)
    .map((s) => s.trim().slice(0, 300));
}

module.exports = {
  EMPLOYEE_REQUEST_HISTORY_COLLECTION,
  EMPLOYEE_REQUEST_ID_RE,
  sanitizeEmployeeEntriesSummary,
  sanitizeEmployeeExtraLocationLines,
};
