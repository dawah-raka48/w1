/* ==========================================
   Weekly Reports System API
   Code.gs
========================================== */

/* ==========================
   ARCHIVE-ONLY MODE
========================== */
function isArchiveMode_() {
  return PropertiesService.getScriptProperties().getProperty("W1_ARCHIVE_ONLY") === "true";
}
function isArchiveReadAction_(action) {
  return ["getEmployees","getReports","getWeeklyTopEmployees","checkWeeklyReport","getSettings","getWhatsAppCenter","getHatifConnectionStatus","getHatifTemplates","getHatifTemplateAssignments","getAccountabilityCenter"].includes(String(action || ""));
}
/** Run ONCE from the Apps Script editor to close the platform and disable WhatsApp. */
function activateArchiveMode() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty("W1_ARCHIVE_ONLY", "true");
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const settings = ss.getSheetByName("WhatsAppSettings");
  if (settings && settings.getLastRow() > 1) {
    const rows = settings.getRange(2,1,settings.getLastRow()-1,2).getValues();
    rows.forEach((r,i) => { if (String(r[0]) === "enabled") settings.getRange(i+2,2).setValue("false"); });
  }
  const acc = ss.getSheetByName("WhatsAppAccountability");
  if (acc && acc.getLastRow() > 1) {
    const rows = acc.getRange(2,1,acc.getLastRow()-1,2).getValues();
    rows.forEach((r,i) => { if (String(r[0]) === "enabled") acc.getRange(i+2,2).setValue("false"); });
  }
  ["runScheduledWhatsAppReminders","runMediaManagerWhatsAppReminder","runScheduledAccountability_"].forEach(name => {
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === name).forEach(t => ScriptApp.deleteTrigger(t));
  });
  props.setProperty("WA_MANAGER_REMINDER_ENABLED","false");
  return "تم إغلاق المنصة وتفعيل وضع الأرشيف فقط. تم إيقاف جدولة ورسائل واتساب.";
}

/* ==========================
   Constants
========================== */

const USERS_SHEET = "Users";
const REPORTS_SHEET = "Reports";
const SETTINGS_SHEET = "Settings";
const W1_TIME_ZONE = "Asia/Riyadh";

const DRIVE_FOLDER_ID =
  "1mj2oW5oJrtBhV9eA_7Dh08jjB62dFxhA";

/* ==========================
   GET
========================== */

function doGet(e) {

  return handleRequest(e);

}

/* ==========================
   POST
========================== */

function doPost(e) {

  return handleRequest(e);

}

/* ==========================
   Router
========================== */

function handleRequest(e) {
  try {
    const data = getRequestData(e) || {};
    const action = String(data.action || "");
    if (action === "login") return json(login(data));
    if (action === "logout") return json(logoutSession_(data.sessionToken));

    const session = requireSession_(data.sessionToken);
    if (!session) return json({ success: false, code: "SESSION_EXPIRED", message: "انتهت الجلسة. سجل الدخول مرة أخرى." });

    if (isArchiveMode_() && !isArchiveReadAction_(action)) {
      return json({ success: false, code: "ARCHIVE_ONLY", message: "تم إغلاق المنصة. المنصة متاحة للأرشيف والاطلاع فقط، وتم إيقاف جميع عمليات التعديل والإرسال." });
    }

    switch (action) {
      case "getEmployees":
        requireRole_(session, ["admin", "manager"]);
        return json(getEmployees(session));
      case "addEmployee":
        requireRole_(session, ["admin"]);
        return json(addEmployee(data));
      case "updateEmployee":
        requireRole_(session, ["admin"]);
        return json(updateEmployee(data));
      case "deleteEmployee":
        requireRole_(session, ["admin"]);
        return json(deleteEmployee(data));
      case "getReports":
        requireRole_(session, ["admin", "manager", "employee"]);
        return json(getReports(Object.assign({}, data, { role: session.role, employeeId: session.id, department: session.department })));
      case "getWeeklyTopEmployees":
        return json(getWeeklyTopEmployees(data));
      case "checkWeeklyReport":
        requireRole_(session, ["employee"]);
        data.employeeId = session.id;
        return json(checkWeeklyReport(data));
      case "uploadReport":
        requireRole_(session, ["employee"]);
        data.employeeId = session.id;
        data.employeeName = session.name;
        data.department = session.department;
        return json(uploadReport(data));
      case "deleteReport":
        requireRole_(session, ["admin"]);
        return json(deleteReport(data));
      case "getSettings":
        return json(getSettings());
      case "saveSettings":
        requireRole_(session, ["admin"]);
        return json(saveSettings(data));
      case "getWhatsAppCenter":
        requireRole_(session, ["admin"]);
        return json(getWhatsAppCenter_());
      case "getHatifConnectionStatus":
        requireRole_(session, ["admin"]);
        return json(getHatifConnectionStatus_());
      case "saveHatifConnection":
        requireRole_(session, ["admin"]);
        return json(saveHatifConnection_(data));
      case "testHatifConnection":
        requireRole_(session, ["admin"]);
        return json(testHatifConnection_());
      case "getHatifTemplates":
        requireRole_(session, ["admin"]);
        return json(getHatifTemplates_());
      case "getHatifTemplateAssignments":
        requireRole_(session, ["admin"]);
        return json(getHatifTemplateAssignments_());
      case "saveHatifTemplateAssignments":
        requireRole_(session, ["admin"]);
        return json(saveHatifTemplateAssignments_(data));
      case "setManagerReminderEnabled":
        requireRole_(session, ["admin"]);
        return json(setManagerReminderEnabled_(data.enabled));
      case "sendManagerWhatsAppReminders":
        requireRole_(session, ["admin"]);
        return json(sendManagerWhatsAppReminders_());
      case "saveWhatsAppSettings":
        requireRole_(session, ["admin"]);
        return json(saveWhatsAppSettings_(data));
      case "sendWhatsAppReminders":
        requireRole_(session, ["admin"]);
        return json(sendWhatsAppReminders_({ source: "manual", templateName: data.templateName }));
      case "retryWhatsAppFailed":
        requireRole_(session, ["admin"]);
        return json(retryWhatsAppFailed_());
      case "getAccountabilityCenter":
        requireRole_(session, ["admin"]);
        return json(getAccountabilityCenter_());
      case "saveAccountabilitySettings":
        requireRole_(session, ["admin"]);
        return json(saveAccountabilitySettings_(data));
      case "sendAccountability":
        requireRole_(session, ["admin"]);
        return json(sendAccountability_(data));
      default:
        return json({ success: false, message: "Unknown Action" });
    }
  } catch (err) {
    return json({ success: false, message: err && err.message ? err.message : String(err) });
  }
}

// Server-side opaque sessions. Only a digest of the bearer token is used as the cache key.
const W1_SESSION_TTL_SECONDS = 21600; // 6 hours
function sessionCacheKey_(token) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token), Utilities.Charset.UTF_8);
  return "w1_session_" + Utilities.base64EncodeWebSafe(digest).replace(/=+$/g, "");
}
function createSession_(user) {
  const token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  const createdAt = Date.now();
  const record = { id: String(user.id), name: String(user.name || ""), role: String(user.role || "employee").trim().toLowerCase(), department: String(user.department || ""), username: String(user.username || ""), createdAt: createdAt, expiresAt: createdAt + W1_SESSION_TTL_SECONDS * 1000 };
  CacheService.getScriptCache().put(sessionCacheKey_(token), JSON.stringify(record), W1_SESSION_TTL_SECONDS);
  return token;
}
function requireSession_(token) {
  if (!token || typeof token !== "string" || token.length < 40) return null;
  const raw = CacheService.getScriptCache().get(sessionCacheKey_(token));
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (!session.expiresAt || Date.now() >= Number(session.expiresAt)) {
      CacheService.getScriptCache().remove(sessionCacheKey_(token));
      return null;
    }
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(USERS_SHEET);
    const rows = sheet.getDataRange().getValues();
    const row = rows.slice(1).find(r => String(r[0]) === String(session.id));
    if (!row || String(row[6]).trim().toLowerCase() !== "active") return null;
    // Refresh authorization attributes from the current Users record, not the browser.
    session.name = String(row[1] || "");
    session.username = String(row[2] || "");
    session.department = String(row[4] || "");
    session.role = String(row[5] || "employee").trim().toLowerCase();
    return session;
  } catch (e) { return null; }
}
function requireRole_(session, allowed) {
  if (!session || !allowed.includes(String(session.role).toLowerCase())) throw new Error("ليس لديك صلاحية لتنفيذ هذا الإجراء.");
}
function logoutSession_(token) {
  if (token && typeof token === "string") CacheService.getScriptCache().remove(sessionCacheKey_(token));
  return { success: true };
}

/* ==========================
   Read Request
========================== */

function getRequestData(e) {

  if (!e) return {};

  if (e.postData) {

    return JSON.parse(
      e.postData.contents
    );

  }

  return e.parameter;

}

/* ==========================
   JSON Response
========================== */

function json(data) {

  return ContentService

    .createTextOutput(
      JSON.stringify(data)
    )

    .setMimeType(
      ContentService.MimeType.JSON
    );

}

/* ==========================================
   Login
========================================== */

function login(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(USERS_SHEET);
  ensureEmployeePhoneColumn_(sheet);
  const values = sheet.getDataRange().getValues();
  values.shift();
  for (const row of values) {
    if (String(row[2]).trim() === String(data.username || "").trim() &&
        String(row[3]).trim() === String(data.password || "").trim() &&
        String(row[6]).trim().toLowerCase() === "active") {
      const user = { id: row[0], name: row[1], username: row[2], department: row[4], role: String(row[5]).trim().toLowerCase() };
      return { success: true, user: user, sessionToken: createSession_(user), expiresIn: W1_SESSION_TTL_SECONDS };
    }
  }
  return { success: false, message: "بيانات الدخول غير صحيحة" };
}

/* Add the optional WhatsApp phone field without changing existing employee columns. */
function ensureEmployeePhoneColumn_(sheet) {
  if (!sheet.getRange(1, 9).getValue()) {
    sheet.getRange(1, 9).setValue("phone");
  }
}

/* ==========================================
   Get Employees
========================================== */

function getEmployees(session) {

  const sheet = SpreadsheetApp

    .getActiveSpreadsheet()

    .getSheetByName(USERS_SHEET);

  ensureEmployeePhoneColumn_(sheet);

  const values =
    sheet.getDataRange().getValues();

  values.shift();

  let employees = values.map(row => ({

    id: row[0],

    name: row[1],

    username: row[2],


    department: row[4],

    role: String(row[5])
      .trim()
      .toLowerCase(),

    status: row[6],

    createdAt: row[7],

    phone: row[8] || ""

  }));

  if (session && session.role === "manager") {
    employees = employees.filter(employee => String(employee.department || "").trim() === String(session.department || "").trim());
  }

  return {
    success: true,
    employees
  };

}
/* ==========================================
   Add Employee
========================================== */

function addEmployee(data) {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(USERS_SHEET);

  ensureEmployeePhoneColumn_(sheet);

  const id = sheet.getLastRow();

  sheet.appendRow([

    id,

    data.name,

    data.username,

    data.password,

    data.department,

    data.role,

    "active",

    Utilities.formatDate(

      new Date(),

      W1_TIME_ZONE,

      "yyyy-MM-dd HH:mm:ss"

    ),

    data.phone || ""

  ]);

  return {

    success: true,

    message: "تمت إضافة الموظف"

  };

}


/* ==========================================
   Update Employee
========================================== */

function updateEmployee(data) {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(USERS_SHEET);

  ensureEmployeePhoneColumn_(sheet);

  const values =
    sheet.getDataRange().getValues();

  for (
    let i = 1;
    i < values.length;
    i++
  ) {

    if (
      Number(values[i][0]) ===
      Number(data.id)
    ) {

      sheet
        .getRange(i + 1, 2)
        .setValue(data.name);

      sheet
        .getRange(i + 1, 3)
        .setValue(data.username);

      if (data.password && String(data.password).trim()) {
        sheet.getRange(i + 1, 4).setValue(String(data.password).trim());
      }

      sheet
        .getRange(i + 1, 5)
        .setValue(data.department);

      sheet
        .getRange(i + 1, 6)
        .setValue(data.role);

      sheet
        .getRange(i + 1, 9)
        .setValue(data.phone || "");

      return {

        success: true,

        message: "تم تحديث الموظف"

      };

    }

  }

  return {

    success: false,

    message: "الموظف غير موجود"

  };

}


/* ==========================================
   Delete Employee
========================================== */

function deleteEmployee(data) {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(USERS_SHEET);

  const values =
    sheet.getDataRange().getValues();

  for (
    let i = 1;
    i < values.length;
    i++
  ) {

    if (
      Number(values[i][0]) ===
      Number(data.id)
    ) {

      sheet.deleteRow(i + 1);

      return {

        success: true,

        message: "تم حذف الموظف"

      };

    }

  }

  return {

    success: false,

    message: "الموظف غير موجود"

  };

}


/* ==========================================
   Reports
========================================== */

function getReports(data) {

  data = data || {};

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(REPORTS_SHEET);

  const values =
    sheet.getDataRange().getValues();

  values.shift();

  values.reverse();

  let reports = values;


/* ==========================
   Department Manager
========================== */

  if (
    String(data.role || "")
      .trim()
      .toLowerCase() === "manager"
  ) {

    reports = reports.filter(r =>

      String(r[3]).trim() ===
      String(data.department).trim()

    );

  }


/* ==========================
   Employee
========================== */

  else if (
    String(data.role || "")
      .trim()
      .toLowerCase() === "employee"
  ) {

    reports = reports.filter(r =>

      String(r[1]).trim() ===
      String(data.employeeId).trim()

    );

  }


/* ==========================
   Admin
========================== */

  else if (
    String(data.role || "")
      .trim()
      .toLowerCase() === "admin"
  ) {

    // المدير العام يرى جميع التقارير

  }


/* ==========================
   Convert Reports
========================== */

  reports = reports.map(r => ({

    id: r[0],

    employeeId: r[1],

    employeeName: r[2],

    department: r[3],

    week: r[4],

    uploadDate: r[5],

    url: r[6],

    fileName: r[7],

    status: r[8]

  }));


  return {

    success: true,

    reports: reports

  };

}
/* ==========================================
   Upload Report
========================================== */

function uploadReport(data) {
  if (isArchiveMode_()) return { success:false, code:"ARCHIVE_ONLY", message:"تم إغلاق المنصة. لا يمكن رفع تقارير جديدة؛ المنصة مخصصة للأرشيف والاطلاع فقط." };

  try {

    const sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName(REPORTS_SHEET);


    /* ==========================
       Check Weekly Upload
    ========================== */

    const reports =
      sheet.getDataRange().getValues();

    for (
      let i = 1;
      i < reports.length;
      i++
    ) {

      if (

        String(reports[i][1]).trim() ===
        String(data.employeeId).trim()

        &&

        String(reports[i][4]).trim() ===
        String(data.week).trim()

      ) {

        return {

          success: false,

          uploaded: true,

          message:
            "تم رفع تقرير هذا الأسبوع مسبقاً."

        };

      }

    }


    /* ==========================
       Create File
    ========================== */

    const folder =
      DriveApp.getFolderById(
        DRIVE_FOLDER_ID
      );

    const bytes =
      Utilities.base64Decode(
        data.fileData
      );

    const blob =
      Utilities.newBlob(

        bytes,

        data.mimeType,

        data.fileName

      );

    const file =
      folder.createFile(blob);


    /* ==========================
       File Permission
    ========================== */

    file.setSharing(

      DriveApp.Access.ANYONE_WITH_LINK,

      DriveApp.Permission.VIEW

    );


    /* ==========================
       Report ID
    ========================== */

    const id =
      sheet.getLastRow();


    /* ==========================
       Save Report
    ========================== */

    sheet.appendRow([

      id,

      data.employeeId,

      data.employeeName,

      data.department,

      data.week,

      Utilities.formatDate(

        new Date(),

        W1_TIME_ZONE,

        "yyyy-MM-dd HH:mm:ss"

      ),

      file.getUrl(),

      data.fileName,

      "تم الرفع"

    ]);


    return {

      success: true,

      url: file.getUrl()

    };


  }

  catch (err) {

    return {

      success: false,

      message: err.toString()

    };

  }

}



/* ==========================================
   Weekly Top 3 Employees
   Returns only public leaderboard fields.
========================================== */

function parseW1SaudiDate_(value) {
  const raw = String(value || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return new Date(raw);
  return new Date(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] || "00"}+03:00`);
}

function getWeeklyTopEmployees(data) {

  data = data || {};
  const requestedWeek = String(data.week || "").trim();
  if (!requestedWeek) {
    return { success: false, message: "مفتاح الأسبوع غير محدد" };
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName(REPORTS_SHEET);
  if (!sheet || sheet.getLastRow() < 2) {
    return { success: true, week: requestedWeek, leaders: [] };
  }

  const values = sheet.getDataRange().getValues();
  values.shift();
  const firstByEmployee = new Map();

  values.forEach(row => {
    if (String(row[4]).trim() !== requestedWeek) return;
    const employeeId = String(row[1] || "").trim();
    if (!employeeId) return;

    const rawDate = row[5];
    // Stored timestamps are Saudi wall-clock strings; parse them explicitly as UTC+3.
    const uploadDate = rawDate instanceof Date
      ? rawDate
      : parseW1SaudiDate_(rawDate);
    if (isNaN(uploadDate.getTime())) return;

    const existing = firstByEmployee.get(employeeId);
    if (!existing || uploadDate.getTime() < existing.timestamp) {
      firstByEmployee.set(employeeId, {
        employeeId: employeeId,
        name: String(row[2] || "موظف"),
        department: String(row[3] || ""),
        uploadDate: Utilities.formatDate(uploadDate, W1_TIME_ZONE, "yyyy-MM-dd HH:mm:ss"),
        timestamp: uploadDate.getTime()
      });
    }
  });

  const leaders = Array.from(firstByEmployee.values())
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(0, 3)
    .map((item, index) => ({
      rank: index + 1,
      name: item.name,
      department: item.department,
      uploadDate: item.uploadDate
    }));

  return { success: true, week: requestedWeek, leaders: leaders };

}

/* ==========================================
   Check Weekly Report
========================================== */

function checkWeeklyReport(data) {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(REPORTS_SHEET);

  const values =
    sheet.getDataRange().getValues();


  for (
    let i = 1;
    i < values.length;
    i++
  ) {

    if (

      String(values[i][1]).trim() ===
      String(data.employeeId).trim()

      &&

      String(values[i][4]).trim() ===
      String(data.week).trim()

    ) {

      return {

        success: true,

        uploaded: true

      };

    }

  }


  return {

    success: true,

    uploaded: false

  };

}
/* ==========================================
   Settings
========================================== */

function getSettings() {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(SETTINGS_SHEET);

  const values =
    sheet.getDataRange()
      .getDisplayValues();

  values.shift();

  const settings = {};

  values.forEach(row => {

    settings[row[0]] = row[1];

  });

  return {

    success: true,

    settings: settings

  };

}


/* ==========================================
   Save Settings
========================================== */

function saveSettings(data) {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(SETTINGS_SHEET);

  const values =
    sheet.getDataRange().getValues();

  for (
    let i = 1;
    i < values.length;
    i++
  ) {

    switch (values[i][0]) {

      case "uploadDay":

        sheet
          .getRange(i + 1, 2)
          .setValue(data.uploadDay);

        break;


      case "startTime":

        sheet
          .getRange(i + 1, 2)
          .setValue(data.startTime);

        break;


      case "endTime":

        sheet
          .getRange(i + 1, 2)
          .setValue(data.endTime);

        break;

    }

  }

  return {

    success: true,

    message: "تم حفظ الإعدادات"

  };

}


/* ==========================================
   Delete Report
========================================== */

function deleteReport(data) {

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(REPORTS_SHEET);

  const values =
    sheet.getDataRange().getValues();

  for (
    let i = 1;
    i < values.length;
    i++
  ) {

    if (
      Number(values[i][0]) ===
      Number(data.id)
    ) {

      try {

        const fileId =
          values[i][6]
            .match(/[-\w]{25,}/);

        if (fileId) {

          DriveApp
            .getFileById(fileId[0])
            .setTrashed(true);

        }

      }

      catch (err) {

        Logger.log(err);

      }


      sheet.deleteRow(i + 1);


      return {

        success: true,

        message: "تم حذف التقرير"

      };

    }

  }


  return {

    success: false,

    message: "التقرير غير موجود"

  };

}


/* ==========================================
   WhatsApp Reminder Center (Hatif)
   Sheets are created lazily and independently of existing data.
========================================== */
const WA_SETTINGS_SHEET = "WhatsAppSettings";
const WA_LOGS_SHEET = "WhatsAppLogs";
const WA_QUEUE_SHEET = "WhatsAppQueue";
const WA_TEMPLATE_NAME = "weekly_report_reminder202612";
const WA_TEMPLATE_LANGUAGE = "ar";

function setupWhatsAppCenter() {
  // Create or verify the original WhatsApp center sheets.
  ensureWhatsAppSheets_();

  // Create or verify the employee-accountability settings and log sheets.
  ensureAccountabilitySheets_();

  Logger.log("تم إنشاء/التحقق من جميع أوراق واتساب: WhatsAppSettings وWhatsAppLogs وWhatsAppQueue وWhatsAppAccountability وWhatsAppAccountabilityLogs. لم يتم إرسال أي رسائل ولم يتم تفعيل أي جدولة.");
  return "All WhatsApp and accountability sheets are ready";
}

function ensureWhatsAppSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const definitions = [
    [WA_SETTINGS_SHEET, ["key", "value", "updatedAt"]],
    [WA_LOGS_SHEET, ["id", "createdAt", "week", "employeeId", "employeeName", "department", "phone", "templateName", "status", "providerStatus", "providerResponse", "source", "attempt"]],
    [WA_QUEUE_SHEET, ["id", "createdAt", "week", "employeeId", "employeeName", "department", "phone", "reminderKey", "status", "lastAttemptAt", "attempts", "lastError"]]
  ];
  definitions.forEach(([name, headers]) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(headers);
    else {
      const first = sh.getRange(1, 1, 1, Math.max(headers.length, sh.getLastColumn())).getDisplayValues()[0];
      if (!first[0]) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  });
  const settings = ss.getSheetByName(WA_SETTINGS_SHEET);
  const current = settings.getLastRow() > 1 ? settings.getRange(2, 1, settings.getLastRow()-1, 2).getDisplayValues() : [];
  const existing = new Set(current.map(r => r[0]));
  const defaults = [
    ["enabled", "false"], ["day", "THU"], ["time1", "10:00"], ["time2", "16:00"], ["time3", "19:00"],
    ["templateName", WA_TEMPLATE_NAME], ["language", WA_TEMPLATE_LANGUAGE], ["timezone", W1_TIME_ZONE],
    ["lastScheduleUpdate", ""]
  ];
  defaults.forEach(r => { if (!existing.has(r[0])) settings.appendRow([r[0], r[1], new Date()]); });
  return { settings, logs: ss.getSheetByName(WA_LOGS_SHEET), queue: ss.getSheetByName(WA_QUEUE_SHEET) };
}

function readWhatsAppSettings_() {
  const sh = ensureWhatsAppSheets_().settings;
  const rows = sh.getLastRow() > 1 ? sh.getRange(2,1,sh.getLastRow()-1,2).getDisplayValues() : [];
  const out = {};
  rows.forEach(r => out[r[0]] = r[1]);
  return out;
}
function writeWhatsAppSetting_(key, value) {
  const sh = ensureWhatsAppSheets_().settings;
  const rows = sh.getLastRow() > 1 ? sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues() : [];
  const idx = rows.findIndex(r => r[0] === key);
  if (idx >= 0) sh.getRange(idx+2,2,1,2).setValues([[String(value), new Date()]]);
  else sh.appendRow([key, String(value), new Date()]);
}
function getWhatsAppCenter_() {
  const sheets = ensureWhatsAppSheets_();
  const settings = readWhatsAppSettings_();
  const pending = getPendingWhatsAppEmployees_();
  const logs = sheets.logs;
  const rows = logs.getLastRow() > 1 ? logs.getRange(2,1,logs.getLastRow()-1,13).getValues() : [];
  const today = Utilities.formatDate(new Date(), W1_TIME_ZONE, "yyyy-MM-dd");
  const todayRows = rows.filter(r => r[1] && Utilities.formatDate(new Date(r[1]), W1_TIME_ZONE, "yyyy-MM-dd") === today);
  const accepted = todayRows.filter(r => String(r[8]) === "accepted").length;
  const failed = todayRows.filter(r => String(r[8]) === "failed").length;
  return { success:true, settings, managerReminderEnabled: isManagerReminderEnabled_(), week:getCurrentWeekLabel_(), pendingCount:pending.length, pendingEmployees:pending,
    acceptedToday:accepted, failedToday:failed, logs:rows.slice(-100).reverse().map(r => ({id:r[0],createdAt:r[1],week:r[2],employeeId:r[3],employeeName:r[4],department:r[5],phone:maskPhone_(r[6]),status:r[8],providerStatus:r[9],source:r[11],attempt:r[12]})) };
}
function getCurrentWeekLabel_() {
  const parts = Utilities.formatDate(new Date(), W1_TIME_ZONE, "dd|MM").split("|");
  const day = Number(parts[0]), month = Number(parts[1]);
  const names = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const ordinals = ["الأول","الثاني","الثالث","الرابع","الخامس"];
  return "الأسبوع " + ordinals[Math.min(4, Math.ceil(day/7)-1)] + " - " + names[month-1];
}
function normalizeWhatsAppPhone_(value) {
  let phone = String(value || "").trim().replace(/[\s()\-]/g, "");
  if (phone.startsWith("00")) phone = "+" + phone.slice(2);
  if (/^05\d{8}$/.test(phone)) phone = "+966" + phone.slice(1);
  if (/^5\d{8}$/.test(phone)) phone = "+966" + phone;
  if (/^9665\d{8}$/.test(phone)) phone = "+" + phone;
  return /^\+?[1-9]\d{7,14}$/.test(phone) ? (phone.startsWith("+") ? phone : "+"+phone) : "";
}
function maskPhone_(value) { const s=String(value||""); return s.length>5 ? s.slice(0,4)+"••••"+s.slice(-3) : s; }
function getPendingWhatsAppEmployees_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const users = ss.getSheetByName(USERS_SHEET).getDataRange().getValues();
  const reports = ss.getSheetByName(REPORTS_SHEET).getDataRange().getValues();
  const week = getCurrentWeekLabel_();
  const uploaded = new Set(reports.slice(1).filter(r => String(r[4]||"").trim() === week).map(r => String(r[1]||"").trim()));
  return users.slice(1).filter(r => {
    const role=String(r[5]||"").trim().toLowerCase();
    const status=String(r[6]||"").trim().toLowerCase();
    return role === "employee" && status === "active" && !uploaded.has(String(r[0]||"").trim());
  }).map(r => ({id:String(r[0]),name:String(r[1]||""),department:String(r[4]||""),phone:normalizeWhatsAppPhone_(r[8])}));
}
function saveWhatsAppSettings_(data) {
  const selectedTemplate = String(data.templateName || WA_TEMPLATE_NAME);
  const assignedTemplates=getHatifTemplateAssignments_().assignments;
  const allowedTemplates=Object.keys(assignedTemplates).filter(k=>k.indexOf("reminder")===0).map(k=>assignedTemplates[k].name);
  if(!allowedTemplates.includes(selectedTemplate))throw new Error("القالب المختار غير مخصص للتذكيرات في صفحة إدارة قوالب هاتف");
  const times = [data.time1, data.time2, data.time3];
  times.forEach((t,i) => { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t||""))) throw new Error("وقت التذكير " + (i+1) + " غير صحيح"); });
  const sortedTimes = times.map(timeMinutes_).sort((a,b)=>a-b);
  if (sortedTimes.some((value,index)=>index>0 && value-sortedTimes[index-1] < 31)) throw new Error("اترك 31 دقيقة على الأقل بين مواعيد التذكير لتجنب تداخل مواعيد التشغيل");
  const enabled = data.enabled === true || String(data.enabled) === "true";
  // All three weekly reminder times are scheduled for Thursday (Saudi time).
  writeWhatsAppSetting_("day", "THU");
  ["time1","time2","time3"].forEach((k,i)=>writeWhatsAppSetting_(k,times[i]));
  writeWhatsAppSetting_("enabled", enabled ? "true" : "false");
  writeWhatsAppSetting_("templateName", selectedTemplate);
  writeWhatsAppSetting_("language", getHatifTemplateLanguage_(selectedTemplate));
  writeWhatsAppSetting_("timezone", W1_TIME_ZONE);
  writeWhatsAppSetting_("lastScheduleUpdate", new Date().toISOString());
  syncWhatsAppTriggers_(enabled, times);
  return {success:true,message:enabled?"تم حفظ الجدولة وتشغيل التذكيرات الأسبوعية كل يوم خميس":"تم حفظ المواعيد مع إبقاء الإرسال التلقائي متوقفًا"};
}
function syncWhatsAppTriggers_(enabled, times) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "runScheduledWhatsAppReminders").forEach(t => ScriptApp.deleteTrigger(t));
  if (!enabled) return;
  times.forEach(time => { const p=String(time).split(":"); ScriptApp.newTrigger("runScheduledWhatsAppReminders").timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(Number(p[0])).nearMinute(Number(p[1])).inTimezone(W1_TIME_ZONE).create(); });
}
function runScheduledWhatsAppReminders() {
  if (isArchiveMode_()) return {success:true, skipped:true, reason:"archive_only"};
  const settings=readWhatsAppSettings_();
  if (String(settings.enabled||"").trim().toLowerCase()!=="true") return {success:true,skipped:true,reason:"disabled"};
  const configuredDay = String(settings.day || "THU").toUpperCase();
  const weekday = Utilities.formatDate(new Date(), W1_TIME_ZONE, "u"); // Monday=1 ... Thursday=4
  if (configuredDay !== "THU" || weekday !== "4") return {success:true,skipped:true,reason:"not_thursday"};
  const current=Utilities.formatDate(new Date(),W1_TIME_ZONE,"HH:mm");
  const slots=[
    {time:settings.time1, operation:"reminder1", template:getHatifTemplateConfigForOperation_("reminder1","weekly_report_reminder202612")},
    {time:settings.time2, operation:"reminder2", template:getHatifTemplateConfigForOperation_("reminder2","weekly_report_reminder2026121")},
    {time:settings.time3, operation:"reminder3", template:getHatifTemplateConfigForOperation_("reminder3","weekly_report_reminder2026121")}
  ].filter(x=>x.time);
  const nearest=slots.map(x=>({time:x.time,templateName:x.template.name,language:x.template.language,diff:Math.abs(timeMinutes_(x.time)-timeMinutes_(current))})).sort((a,b)=>a.diff-b.diff)[0];
  if (!nearest || nearest.diff > 15) return {success:true,skipped:true,reason:"outside_schedule"};
  return sendWhatsAppReminders_({source:"scheduled", reminderKey:nearest.time, templateName:nearest.templateName, language:nearest.language});
}
function timeMinutes_(v){const p=String(v||"0:0").split(":");return Number(p[0])*60+Number(p[1]);}
function getW1HatifAccessToken_() {
  const props=PropertiesService.getScriptProperties();
  const clientId=props.getProperty("HATIF_CLIENT_ID"), clientSecret=props.getProperty("HATIF_CLIENT_SECRET");
  if(!clientId||!clientSecret) throw new Error("إعدادات اتصال هاتف غير مكتملة في Script Properties");
  const response=UrlFetchApp.fetch(PropertiesService.getScriptProperties().getProperty("HATIF_TOKEN_URL")||getHatifEndpointDefaults_().tokenUrl,{method:"post",contentType:"application/x-www-form-urlencoded",payload:{client_id:clientId,client_secret:clientSecret,grant_type:"client_credentials",scope:"VoxaAPI"},muteHttpExceptions:true});
  if(response.getResponseCode()!==200) throw new Error("تعذر الحصول على رمز اتصال هاتف (HTTP "+response.getResponseCode()+")");
  const data=JSON.parse(response.getContentText()); if(!data.access_token) throw new Error("لم يرجع مزود هاتف رمز الدخول"); return data.access_token;
}
function sendHatifTemplate_(phone, name, token, templateName, language) {
  const channelId=PropertiesService.getScriptProperties().getProperty("HATIF_CHANNEL_ID");
  if(!channelId) throw new Error("HATIF_CHANNEL_ID غير مضبوط");
  const response=UrlFetchApp.fetch(PropertiesService.getScriptProperties().getProperty("HATIF_SEND_URL")||getHatifEndpointDefaults_().sendUrl,{method:"post",contentType:"application/json",headers:{Authorization:"Bearer "+token},payload:JSON.stringify({ChannelId:channelId,TemplateName:templateName || WA_TEMPLATE_NAME,Language:language || getHatifTemplateLanguage_(templateName || WA_TEMPLATE_NAME),ToNumber:phone,Parameters:[{Type:"Body",Values:[{Type:"text",Text:name||""}]}]}),muteHttpExceptions:true});
  const code=response.getResponseCode(), body=response.getContentText();
  return {accepted:code>=200&&code<300,code,body};
}
function sendWhatsAppReminders_(options) {
  if (isArchiveMode_()) return {success:false,code:"ARCHIVE_ONLY",message:"تم إغلاق المنصة؛ إرسال واتساب متوقف."};
  options=options||{};
  const lock=LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sheets=ensureWhatsAppSheets_(), pending=getPendingWhatsAppEmployees_(), week=getCurrentWeekLabel_();
    const queueRows=sheets.queue.getLastRow()>1?sheets.queue.getRange(2,1,sheets.queue.getLastRow()-1,12).getValues():[];
    const todayKey=Utilities.formatDate(new Date(),W1_TIME_ZONE,"yyyyMMdd");
    const templateName = String(options.templateName || readWhatsAppSettings_().templateName || "weekly_report_reminder202612");
    const assignedTemplates=getHatifTemplateAssignments_().assignments;
    const allowedTemplates=Object.keys(assignedTemplates).map(k=>assignedTemplates[k].name);
    if(!allowedTemplates.includes(templateName))throw new Error("القالب المختار غير مخصص لأي عملية في إعدادات قوالب هاتف");
    const slotKey=(options.reminderKey || ("manual-"+todayKey))+"-"+templateName;
    const done=new Set(queueRows.filter(r=>String(r[2])===week&&String(r[7])===slotKey&&["accepted","sent"].includes(String(r[8]))).map(r=>String(r[3])));
    const allowedIds=Array.isArray(options.employeeIds)?new Set(options.employeeIds.map(String)):null;
    const candidates=pending.filter(e=>e.phone&&!done.has(e.id)&&(!allowedIds||allowedIds.has(e.id)));
    if(!candidates.length) return {success:true,sent:0,skipped:pending.length,message:"لا يوجد موظفون مستهدفون بأرقام صالحة أو لم يسبق تذكيرهم"};
    const token=getW1HatifAccessToken_(); let accepted=0,failed=0;
    candidates.forEach(emp=>{
      const id=Utilities.getUuid(), now=new Date(), reminderKey=slotKey;
      let result;
      try { result=sendHatifTemplate_(emp.phone,emp.name,token,templateName,options.language||getHatifTemplateLanguage_(templateName)); }
      catch(err){result={accepted:false,code:"ERROR",body:String(err.message||err)};}
      const status=result.accepted?"accepted":"failed"; if(result.accepted)accepted++;else failed++;
      const previous=queueRows.findIndex(r=>String(r[2])===week&&String(r[3])===emp.id&&String(r[7])===reminderKey);
      const attempts=previous>=0?Number(queueRows[previous][10]||0)+1:1;
      if(previous>=0){const row=previous+2;sheets.queue.getRange(row,9,1,4).setValues([[status,now,attempts,result.accepted?"":String(result.body).slice(0,500)]]);}
      else sheets.queue.appendRow([id,now,week,emp.id,emp.name,emp.department,emp.phone,reminderKey,status,now,attempts,result.accepted?"":String(result.body).slice(0,500)]);
      sheets.logs.appendRow([id,now,week,emp.id,emp.name,emp.department,emp.phone,templateName,status,result.code,String(result.body).slice(0,1000),options.source||"manual",attempts]);
    });
    return {success:true,sent:accepted,failed,attempted:candidates.length,message:"تمت معالجة "+candidates.length+" رسالة. القبول من المزود لا يعني تأكيد التسليم."};
  } finally { lock.releaseLock(); }
}
function retryWhatsAppFailed_() {
  if (isArchiveMode_()) return {success:false,code:"ARCHIVE_ONLY",message:"تم إغلاق المنصة؛ إعادة إرسال واتساب متوقفة."};
  const sheets=ensureWhatsAppSheets_();
  const rows=sheets.queue.getLastRow()>1?sheets.queue.getRange(2,1,sheets.queue.getLastRow()-1,12).getValues():[];
  const week=getCurrentWeekLabel_();
  const pendingIds=new Set(getPendingWhatsAppEmployees_().filter(e=>e.phone).map(e=>e.id));
  const failed=rows.filter(r=>String(r[2])===week&&String(r[8])==="failed"&&pendingIds.has(String(r[3])));
  const ids=[...new Set(failed.map(r=>String(r[3])))];
  if(!ids.length)return {success:true,sent:0,failed:0,message:"لا توجد رسائل فاشلة مؤهلة حاليًا"};
  return sendWhatsAppReminders_({source:"retry",reminderKey:"retry-"+Utilities.formatDate(new Date(),W1_TIME_ZONE,"yyyyMMdd-HHmm"),employeeIds:ids,templateName:readWhatsAppSettings_().templateName || "weekly_report_reminder202612"});
}


function testHatifConnection() {
  const props = PropertiesService.getScriptProperties();

  const clientId = props.getProperty('HATIF_CLIENT_ID');
  const clientSecret = props.getProperty('HATIF_CLIENT_SECRET');
  const channelId = props.getProperty('HATIF_CHANNEL_ID');

  if (!clientId || !clientSecret || !channelId) {
    throw new Error('تأكد من إضافة خصائص HATIF الثلاث في إعدادات المشروع');
  }

  // 1) الحصول على Access Token
  const tokenResponse = UrlFetchApp.fetch(
    'https://api.voxa.sa/connect/token',
    {
      method: 'post',
      contentType: 'application/x-www-form-urlencoded',
      payload: {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
        scope: 'VoxaAPI'
      },
      muteHttpExceptions: true
    }
  );

  const tokenCode = tokenResponse.getResponseCode();
  const tokenBody = tokenResponse.getContentText();

  if (tokenCode !== 200) {
    Logger.log('فشل تسجيل الدخول. HTTP: ' + tokenCode);
    Logger.log(tokenBody);
    return;
  }

  const tokenData = JSON.parse(tokenBody);
  if (!tokenData.access_token) {
    Logger.log('لم يتم استلام Access Token');
    return;
  }

  // 2) التحقق من القناة والقوالب
  const templatesResponse = UrlFetchApp.fetch(
    'https://api.voxa.sa/v1/whatsapp/service-account/templates?channelId='
      + encodeURIComponent(channelId),
    {
      method: 'get',
      headers: {
        Authorization: 'Bearer ' + tokenData.access_token
      },
      muteHttpExceptions: true
    }
  );

  Logger.log('Token: SUCCESS');
  Logger.log('Templates HTTP: ' + templatesResponse.getResponseCode());
  Logger.log('Templates response: ' + templatesResponse.getContentText());
}

/* ==========================================
   WhatsApp Trigger Authorization Check
   Run manually once from the Apps Script editor.
   This function does not create/delete triggers,
   create sheets, or send WhatsApp messages.
========================================== */
function authorizeWhatsAppTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  Logger.log("تم التحقق من صلاحية الوصول إلى مشغلات المشروع.");
  Logger.log("عدد المشغلات الحالية: " + triggers.length);
  return { success: true, triggerCount: triggers.length };
}


/* =====================================================
   Weekly manager reminders - ALL DEPARTMENTS
   Thursday 19:00 Asia/Riyadh. Uses existing Users,
   Reports and WhatsAppLogs sheets. No immediate send.
===================================================== */
const WA_MANAGER_TEMPLATE_NAME = "weekly_report01";
const WA_MANAGER_TRIGGER_HANDLER = "runMediaManagerWhatsAppReminder"; // Keep handler name to preserve an already-installed trigger.

/** Run once manually only if the Thursday trigger has not already been installed. */
function installMediaManagerReminderTrigger() {
  PropertiesService.getScriptProperties().setProperty("WA_MANAGER_REMINDER_ENABLED", "true");
  const triggers = ScriptApp.getProjectTriggers();
  triggers.filter(t => t.getHandlerFunction() === WA_MANAGER_TRIGGER_HANDLER)
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(WA_MANAGER_TRIGGER_HANDLER)
    .timeBased().onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(19)
    .inTimezone(W1_TIME_ZONE).create();
  Logger.log("تم إنشاء التذكير الأسبوعي لجميع رؤساء الأقسام يوم الخميس الساعة 7 مساءً بتوقيت السعودية. لم يتم إرسال أي رسالة الآن.");
  return "All-departments manager reminder trigger installed";
}

function pauseMediaManagerReminderTrigger() {
  PropertiesService.getScriptProperties().setProperty("WA_MANAGER_REMINDER_ENABLED", "false");
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === WA_MANAGER_TRIGGER_HANDLER)
    .forEach(t => ScriptApp.deleteTrigger(t));
  Logger.log("تم إيقاف التذكير الأسبوعي لجميع رؤساء الأقسام.");
}

function isManagerReminderEnabled_() {
  return PropertiesService.getScriptProperties().getProperty("WA_MANAGER_REMINDER_ENABLED") === "true";
}

function setManagerReminderEnabled_(enabled) {
  const turnOn = enabled === true || String(enabled) === "true";
  const props = PropertiesService.getScriptProperties();
  const triggers = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === WA_MANAGER_TRIGGER_HANDLER);
  if (turnOn) {
    if (!triggers.length) {
      ScriptApp.newTrigger(WA_MANAGER_TRIGGER_HANDLER)
        .timeBased().onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(19)
        .inTimezone(W1_TIME_ZONE).create();
    }
    props.setProperty("WA_MANAGER_REMINDER_ENABLED", "true");
    return {success:true, enabled:true, message:"تم تشغيل تذكير جميع رؤساء الأقسام كل خميس الساعة 7 مساءً بتوقيت السعودية."};
  }
  triggers.forEach(t => ScriptApp.deleteTrigger(t));
  props.setProperty("WA_MANAGER_REMINDER_ENABLED", "false");
  return {success:true, enabled:false, message:"تم إيقاف التذكير التلقائي لجميع رؤساء الأقسام."};
}

/** Existing trigger handler name retained so the installed trigger continues to work. */
function runMediaManagerWhatsAppReminder() {
  if (isArchiveMode_()) return {success:true, skipped:true, reason:"archive_only"};
  return processManagerWhatsAppReminders_(false);
}

// Manual send from the admin platform. Does not depend on the scheduled toggle.
function sendManagerWhatsAppReminders_() {
  return processManagerWhatsAppReminders_(true);
}

function processManagerWhatsAppReminders_(manual) {
  if (isArchiveMode_()) return {success:false,code:"ARCHIVE_ONLY",message:"تم إغلاق المنصة؛ إرسال تذكيرات المديرين متوقف."};
  if (!manual && !isManagerReminderEnabled_()) return {success:true, skipped:true, reason:"disabled", message:"تذكير رؤساء الأقسام متوقف من إعدادات المنصة."};
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = ss.getSheetByName(USERS_SHEET);
    const reportsSheet = ss.getSheetByName(REPORTS_SHEET);
    if (!usersSheet || !reportsSheet) throw new Error("تعذر العثور على شيت Users أو Reports");
    const userRows = usersSheet.getDataRange().getValues().slice(1);
    const reportRows = reportsSheet.getDataRange().getValues().slice(1);
    const managers = userRows.filter(r =>
      String(r[5] || "").trim().toLowerCase() === "manager" &&
      String(r[6] || "").trim().toLowerCase() === "active" &&
      String(r[4] || "").trim()
    );
    const employeesByDepartment = new Map();
    userRows.filter(r => String(r[5] || "").trim().toLowerCase() === "employee" && String(r[6] || "").trim().toLowerCase() === "active")
      .forEach(r => {
        const key = normalizeArabicDepartment_(r[4]);
        if (!key) return;
        if (!employeesByDepartment.has(key)) employeesByDepartment.set(key, []);
        employeesByDepartment.get(key).push(r);
      });
    if (!managers.length) return {success:true,sent:0,message:"لم يتم العثور على رؤساء أقسام نشطين."};

    const week = getCurrentWeekLabel_();
    const uploaded = new Set(reportRows.filter(r => String(r[4] || "").trim() === week).map(r => String(r[1] || "").trim()));
    const sheets = ensureWhatsAppSheets_();
    const logSheet = sheets.logs;
    const existingLogs = logSheet.getLastRow() > 1 ? logSheet.getRange(2,1,logSheet.getLastRow()-1,13).getValues() : [];
    const token = getW1HatifAccessToken_();
    const managerTemplateConfig = getHatifTemplateConfigForOperation_("manager", WA_MANAGER_TEMPLATE_NAME);
    const managerTemplateName = managerTemplateConfig.name;
    let accepted = 0, failed = 0, skipped = 0, noOverdue = 0;
    managers.forEach(manager => {
      const managerId = String(manager[0] || "").trim();
      const managerName = String(manager[1] || "").trim();
      const department = String(manager[4] || "").trim();
      const departmentKey = normalizeArabicDepartment_(department);
      const phone = normalizeWhatsAppPhone_(manager[8]);
      const deptEmployees = employeesByDepartment.get(departmentKey) || [];
      const overdue = deptEmployees.filter(r => !uploaded.has(String(r[0] || "").trim()));
      if (!overdue.length) { noOverdue++; return; }
      const alreadyAccepted = existingLogs.some(r => String(r[2]) === week && String(r[3]) === managerId && String(r[7]) === managerTemplateName && ["accepted","sending"].includes(String(r[8])) && ["manager-weekly","manager-manual"].includes(String(r[11])));
      if (alreadyAccepted || !phone) { skipped++; return; }

      // The approved WhatsApp template weekly_report01 requires exactly 9
      // non-empty Body parameters: manager, department, overdue count, and 6 names.
      const names = overdue.slice(0, 6).map(r =>
        String(r[1] || "").trim() || "غير محدد"
      );
      while (names.length < 6) {
        names.push("لا يوجد");
      }

      const values = [
        String(managerName || "رئيس القسم").trim(),
        String(department || "القسم").trim(),
        String(overdue.length),
        ...names
      ];

      // Guard against missing/empty values before calling the provider.
      if (values.length !== 9 || values.some(value => !String(value).trim())) {
        throw new Error("بيانات قالب تذكير رؤساء الأقسام غير مكتملة؛ يجب إرسال 9 متغيرات غير فارغة.");
      }
      const logId = Utilities.getUuid();
      const logCreatedAt = new Date();
      const logSource = manual ? "manager-manual" : "manager-weekly";

      // Write a durable STARTED record before contacting Hatif. This makes a stalled
      // provider request visible in WhatsAppLogs instead of leaving no trace at all.
      logSheet.appendRow([logId,logCreatedAt,week,managerId,managerName,department,phone,managerTemplateName,"sending","PENDING","بدأ الاتصال بمزود Hatif؛ لم تصل نتيجة الإرسال بعد.",logSource,1]);
      const logRow = logSheet.getLastRow();
      SpreadsheetApp.flush();
      Logger.log("Manager reminder started for manager ID " + managerId + ", log row " + logRow);

      try {
        const response = UrlFetchApp.fetch("https://api.voxa.sa/v1/whatsapp/service-account/sendTemplate", {
          method:"post", contentType:"application/json",
          headers:{Authorization:"Bearer "+token},
          payload:JSON.stringify({ChannelId:PropertiesService.getScriptProperties().getProperty("HATIF_CHANNEL_ID"),TemplateName:managerTemplateName,Language:managerTemplateConfig.language||WA_TEMPLATE_LANGUAGE,ToNumber:phone,Parameters:[{Type:"Body",Values:values.map(v=>({Type:"text",Text:String(v || "")}))}]}),
          muteHttpExceptions:true
        });
        const code = response.getResponseCode(), body = response.getContentText();
        const ok = code >= 200 && code < 300;
        if (ok) accepted++; else failed++;
        logSheet.getRange(logRow, 9, 1, 3).setValues([[ok?"accepted":"failed",code,String(body).slice(0,1000)]]);
        SpreadsheetApp.flush();
        Logger.log("Manager reminder completed for manager ID " + managerId + ": HTTP " + code);
      } catch (sendError) {
        failed++;
        const errorText = String(sendError && sendError.message ? sendError.message : sendError);
        logSheet.getRange(logRow, 9, 1, 3).setValues([["failed","FETCH_ERROR",errorText.slice(0,1000)]]);
        SpreadsheetApp.flush();
        Logger.log("Manager reminder failed for manager ID " + managerId + ": " + errorText);
      }
    });
    return {success:true,sent:accepted,failed,skipped,noOverdue,message:(manual?"تم تنفيذ الإرسال اليدوي لرؤساء الأقسام. ":"تمت معالجة التذكيرات المجدولة لرؤساء الأقسام. ")+"قبول المزود لا يؤكد التسليم."};
  } finally {
    lock.releaseLock();
  }
}

function normalizeArabicDepartment_(value) {
  return String(value || "").replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g,"ا").replace(/\s+/g," ").trim();
}


/* =====================================================
   Employee accountability - Hatif template
   Template: weekly_report_missing_explanation
   Body parameters: {{1}} employee name, {{2}} department
   Weekly schedule is opt-in and separate from reminders.
===================================================== */
const WA_ACCOUNTABILITY_TEMPLATE = "weekly_report_missing_explanation";
const WA_ACCOUNTABILITY_SHEET = "WhatsAppAccountability";
const WA_ACCOUNTABILITY_LOG_SHEET = "WhatsAppAccountabilityLogs";
const WA_ACCOUNTABILITY_HANDLER = "runScheduledAccountability_";
const WA_ACCOUNTABILITY_DAYS = {SUN:ScriptApp.WeekDay.SUNDAY,MON:ScriptApp.WeekDay.MONDAY,TUE:ScriptApp.WeekDay.TUESDAY,WED:ScriptApp.WeekDay.WEDNESDAY,THU:ScriptApp.WeekDay.THURSDAY,FRI:ScriptApp.WeekDay.FRIDAY,SAT:ScriptApp.WeekDay.SATURDAY};

function ensureAccountabilitySheets_() {
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  let settings=ss.getSheetByName(WA_ACCOUNTABILITY_SHEET);
  if(!settings){settings=ss.insertSheet(WA_ACCOUNTABILITY_SHEET);settings.appendRow(["key","value","updatedAt"]);}
  let logs=ss.getSheetByName(WA_ACCOUNTABILITY_LOG_SHEET);
  const headers=["id","createdAt","week","employeeId","employeeName","department","phone","templateName","status","providerStatus","providerResponse","source","scheduledDay","scheduledTime"];
  if(!logs){logs=ss.insertSheet(WA_ACCOUNTABILITY_LOG_SHEET);logs.appendRow(headers);}
  else if(logs.getLastRow()===0) logs.appendRow(headers);
  const rows=settings.getLastRow()>1?settings.getRange(2,1,settings.getLastRow()-1,2).getDisplayValues():[];
  const keys=new Set(rows.map(r=>r[0]));
  [["enabled","false"],["day","FRI"],["time","10:00"],["templateName",WA_ACCOUNTABILITY_TEMPLATE],["timezone",W1_TIME_ZONE]].forEach(r=>{if(!keys.has(r[0]))settings.appendRow([r[0],r[1],new Date()]);});
  return {settings,logs};
}
function readAccountabilitySettings_(){
  const sh=ensureAccountabilitySheets_().settings, out={};
  if(sh.getLastRow()>1)sh.getRange(2,1,sh.getLastRow()-1,2).getDisplayValues().forEach(r=>out[r[0]]=r[1]);
  return out;
}
function writeAccountabilitySetting_(key,value){
  const sh=ensureAccountabilitySheets_().settings;
  const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues():[];
  const i=rows.findIndex(r=>r[0]===key);
  if(i>=0)sh.getRange(i+2,2,1,2).setValues([[String(value),new Date()]]);else sh.appendRow([key,String(value),new Date()]);
}
function getAccountabilityCenter_(){
  const sheets=ensureAccountabilitySheets_(), settings=readAccountabilitySettings_();
  const pending=getPendingWhatsAppEmployees_();
  const rows=sheets.logs.getLastRow()>1?sheets.logs.getRange(2,1,sheets.logs.getLastRow()-1,14).getValues():[];
  return {success:true,settings,week:getCurrentWeekLabel_(),pendingEmployees:pending.map(e=>({id:e.id,name:e.name,department:e.department,phone:maskPhone_(e.phone),hasPhone:!!e.phone})),logs:rows.slice(-100).reverse().map(r=>({id:r[0],createdAt:r[1],week:r[2],employeeId:r[3],employeeName:r[4],department:r[5],phone:maskPhone_(r[6]),templateName:r[7],status:r[8],providerStatus:r[9],source:r[11],scheduledDay:r[12],scheduledTime:r[13]}))};
}
function saveAccountabilitySettings_(data){
  const day=String(data.day||"").toUpperCase(), time=String(data.time||"");
  if(!Object.prototype.hasOwnProperty.call(WA_ACCOUNTABILITY_DAYS,day))throw new Error("اختر يومًا صحيحًا للمساءلة");
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error("وقت الإرسال غير صحيح");
  const enabled=data.enabled===true||String(data.enabled)==="true";
  writeAccountabilitySetting_("day",day);writeAccountabilitySetting_("time",time);writeAccountabilitySetting_("templateName",WA_ACCOUNTABILITY_TEMPLATE);writeAccountabilitySetting_("timezone",W1_TIME_ZONE);writeAccountabilitySetting_("enabled",enabled?"true":"false");
  const triggers=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()===WA_ACCOUNTABILITY_HANDLER);
  triggers.forEach(t=>ScriptApp.deleteTrigger(t));
  if(enabled){const p=time.split(":");ScriptApp.newTrigger(WA_ACCOUNTABILITY_HANDLER).timeBased().onWeekDay(WA_ACCOUNTABILITY_DAYS[day]).atHour(Number(p[0])).nearMinute(Number(p[1])).inTimezone(W1_TIME_ZONE).create();}
  return {success:true,enabled,day,time,message:enabled?"تم حفظ وجدولة مساءلة الموظفين أسبوعيًا.":"تم حفظ الإعدادات مع إبقاء الإرسال التلقائي متوقفًا."};
}
function runScheduledAccountability_(){
  if (isArchiveMode_()) return {success:true, skipped:true, reason:"archive_only"};
  const s=readAccountabilitySettings_();if(String(s.enabled)!=="true")return {success:true,skipped:true,reason:"disabled"};
  const ids=getPendingWhatsAppEmployees_().map(e=>e.id);
  if(!ids.length)return {success:true,skipped:true,reason:"no_pending_employees",message:"لا يوجد موظفون مستحقون للمساءلة هذا الأسبوع."};
  return sendAccountability_({source:"scheduled",employeeIds:ids});
}
function isAfterWeeklyUploadDeadline_(){
  const now=new Date();
  const localDate=Utilities.formatDate(now,W1_TIME_ZONE,"yyyy-MM-dd");
  const parts=localDate.split("-").map(Number);
  const weekday=Number(Utilities.formatDate(now,W1_TIME_ZONE,"u")); // Monday=1 ... Sunday=7
  const settingsSheet=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SETTINGS_SHEET);
  let endTime="22:00";
  if(settingsSheet&&settingsSheet.getLastRow()>1){
    const rows=settingsSheet.getRange(2,1,settingsSheet.getLastRow()-1,2).getDisplayValues();
    const configured=rows.find(r=>String(r[0])==="endTime");
    if(configured&&/^([01]\d|2[0-3]):[0-5]\d$/.test(String(configured[1])))endTime=String(configured[1]);
  }
  const daysSinceThursday=(weekday-4+7)%7;
  const lastThursday=new Date(Date.UTC(parts[0],parts[1]-1,parts[2]-daysSinceThursday));
  const y=lastThursday.getUTCFullYear(),m=String(lastThursday.getUTCMonth()+1).padStart(2,"0"),d=String(lastThursday.getUTCDate()).padStart(2,"0");
  const deadlineKey=`${y}-${m}-${d} ${endTime}`;
  const nowKey=Utilities.formatDate(now,W1_TIME_ZONE,"yyyy-MM-dd HH:mm");
  return nowKey>=deadlineKey;
}

function sendAccountability_(data){
  if (isArchiveMode_()) throw new Error("تم إغلاق المنصة؛ رسائل المساءلة متوقفة.");
  data=data||{};
  const accountabilityTemplateConfig=getHatifTemplateConfigForOperation_("accountability", WA_ACCOUNTABILITY_TEMPLATE);
  const accountabilityTemplateName=accountabilityTemplateConfig.name;
  if(!isAfterWeeklyUploadDeadline_())throw new Error("لا يمكن إرسال المساءلة قبل إغلاق رفع التقارير يوم الخميس الساعة 10:00 مساءً بتوقيت السعودية.");
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const sheets=ensureAccountabilitySheets_(), pending=getPendingWhatsAppEmployees_(), week=getCurrentWeekLabel_();
    const ids=Array.isArray(data.employeeIds)?data.employeeIds.map(String):[];
    if(!ids.length)throw new Error("حدد موظفًا واحدًا على الأقل للإرسال");
    const chosen=pending.filter(e=>ids.includes(String(e.id)));
    if(!chosen.length)throw new Error("لا يوجد موظفون محددون تنطبق عليهم المساءلة؛ قد يكون التقرير رُفع بالفعل");
    const logRows=sheets.logs.getLastRow()>1?sheets.logs.getRange(2,1,sheets.logs.getLastRow()-1,14).getValues():[];
    const already=new Set(logRows.filter(r=>String(r[2])===week&&String(r[7])===accountabilityTemplateName&&["accepted","sending"].includes(String(r[8]))).map(r=>String(r[3])));
    const targets=chosen.filter(e=>e.phone&&!already.has(String(e.id)));
    const noPhone=chosen.filter(e=>!e.phone).length, duplicates=chosen.length-targets.length-noPhone;
    if(!targets.length)return {success:true,sent:0,failed:0,skipped:chosen.length,message:"لم تُرسل رسائل: تحقق من أرقام الجوال أو سبق إرسال مساءلة لهذا الأسبوع."};
    const token=getW1HatifAccessToken_(), channelId=PropertiesService.getScriptProperties().getProperty("HATIF_CHANNEL_ID");
    if(!channelId)throw new Error("HATIF_CHANNEL_ID غير مضبوط");
    const settings=readAccountabilitySettings_();let sent=0,failed=0;
    targets.forEach(emp=>{
      const id=Utilities.getUuid(), now=new Date();
      sheets.logs.appendRow([id,now,week,emp.id,emp.name,emp.department,emp.phone,accountabilityTemplateName,"sending","PENDING","بدأ الاتصال بمزود Hatif",data.source||"manual",settings.day||"",settings.time||""]);
      const row=sheets.logs.getLastRow();SpreadsheetApp.flush();
      try{
        const payload={ChannelId:channelId,TemplateName:accountabilityTemplateName,Language:accountabilityTemplateConfig.language||WA_TEMPLATE_LANGUAGE,ToNumber:emp.phone,Parameters:[{Type:"Body",Values:[{Type:"text",Text:String(emp.name||"موظف")},{Type:"text",Text:String(emp.department||"القسم")}]}]};
        const response=UrlFetchApp.fetch("https://api.voxa.sa/v1/whatsapp/service-account/sendTemplate",{method:"post",contentType:"application/json",headers:{Authorization:"Bearer "+token},payload:JSON.stringify(payload),muteHttpExceptions:true});
        const code=response.getResponseCode(),body=response.getContentText(),ok=code>=200&&code<300;
        if(ok)sent++;else failed++;
        sheets.logs.getRange(row,9,1,3).setValues([[ok?"accepted":"failed",code,String(body).slice(0,1000)]]);
      }catch(err){failed++;sheets.logs.getRange(row,9,1,3).setValues([["failed","FETCH_ERROR",String(err.message||err).slice(0,1000)]]);}
    });
    SpreadsheetApp.flush();
    return {success:true,sent,failed,skipped:duplicates+noPhone,noPhone,duplicates,attempted:targets.length,message:"تمت معالجة رسائل المساءلة. قبول المزود لا يؤكد التسليم النهائي."};
  }finally{lock.releaseLock();}
}

/* Hatif/Voxa connection settings — admin-only, secrets never returned to browser. */
function getHatifEndpointDefaults_() {
  return {
    tokenUrl:"https://api.voxa.sa/connect/token",
    templatesUrl:"https://api.hatif.io/v1/whatsapp/service-account/templates?channelId={channelId}",
    sendUrl:"https://api.voxa.sa/v1/whatsapp/service-account/sendTemplate"
  };
}
function validateHatifEndpoint_(value,label) {
  const url=String(value||"").trim();
  if(!/^https:\/\//i.test(url)) throw new Error(label+" يجب أن يبدأ بـ https://");
  const match=url.match(/^https:\/\/([^\/?#]+)/i);
  const host=match?match[1].toLowerCase().split(":")[0]:"";
  if(host!=="api.voxa.sa" && host!=="api.hatif.io") throw new Error(label+" يجب أن يكون على نطاق منصة هاتف المعتمد (api.voxa.sa أو api.hatif.io).");
  if(/[<>\s]/.test(url)) throw new Error(label+" يحتوي على أحرف غير صالحة.");
  return url;
}
function getHatifConnectionStatus_() {
  const p=PropertiesService.getScriptProperties(),d=getHatifEndpointDefaults_();
  const id=p.getProperty("HATIF_CLIENT_ID")||"",secret=p.getProperty("HATIF_CLIENT_SECRET")||"",channel=p.getProperty("HATIF_CHANNEL_ID")||"";
  return {success:true,configured:!!(id&&secret&&channel),clientId:id?(id.length>8?id.slice(0,4)+"••••"+id.slice(-4):"••••"):"",hasClientSecret:!!secret,channelId:channel?(channel.length>8?channel.slice(0,4)+"••••"+channel.slice(-4):"••••"):"",endpoints:{
    tokenUrl:p.getProperty("HATIF_TOKEN_URL")||d.tokenUrl,
    templatesUrl:p.getProperty("HATIF_TEMPLATES_URL")||d.templatesUrl,
    sendUrl:p.getProperty("HATIF_SEND_URL")||d.sendUrl
  }};
}
function saveHatifConnection_(data) {
  data=data||{};
  const p=PropertiesService.getScriptProperties(),d=getHatifEndpointDefaults_();
  const id=String(data.clientId||"").trim(),secret=String(data.clientSecret||"").trim(),channel=String(data.channelId||"").trim();
  const nextId=id||p.getProperty("HATIF_CLIENT_ID")||"",nextSecret=secret||p.getProperty("HATIF_CLIENT_SECRET")||"",nextChannel=channel||p.getProperty("HATIF_CHANNEL_ID")||"";
  if(!nextId||!nextSecret||!nextChannel)throw new Error("أكمل Client ID وClient Secret وChannel ID قبل الحفظ.");
  const tokenUrl=validateHatifEndpoint_(data.tokenUrl||p.getProperty("HATIF_TOKEN_URL")||d.tokenUrl,"رابط المصادقة");
  const templatesUrl=validateHatifEndpoint_(data.templatesUrl||p.getProperty("HATIF_TEMPLATES_URL")||d.templatesUrl,"رابط جلب القوالب");
  const sendUrl=validateHatifEndpoint_(data.sendUrl||p.getProperty("HATIF_SEND_URL")||d.sendUrl,"رابط إرسال الرسائل");
  if(id)p.setProperty("HATIF_CLIENT_ID",id);if(secret)p.setProperty("HATIF_CLIENT_SECRET",secret);if(channel)p.setProperty("HATIF_CHANNEL_ID",channel);
  p.setProperties({HATIF_TOKEN_URL:tokenUrl,HATIF_TEMPLATES_URL:templatesUrl,HATIF_SEND_URL:sendUrl},false);
  return {success:true,message:"تم حفظ بيانات الاتصال وروابط API في Script Properties داخل مشروع Google Apps Script."};
}
function testHatifConnection_() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty("HATIF_CHANNEL_ID")) throw new Error("Channel ID غير محفوظ.");
  const token = getW1HatifAccessToken_();
  if (!token) throw new Error("لم يتم الحصول على رمز اتصال.");
  return {success:true,message:"نجح الاتصال بمنصة هاتف وتم الحصول على رمز الدخول. لم يتم إرسال أي رسالة."};
}


/* Fetch the live template catalogue from Hatif. Secrets and bearer tokens stay server-side. */
function getHatifTemplates_() {
  const channelId=String(PropertiesService.getScriptProperties().getProperty("HATIF_CHANNEL_ID")||"").trim();
  if(!channelId) throw new Error("Channel ID غير محفوظ في إعدادات الربط.");
  const token=getW1HatifAccessToken_();
  const templateEndpoint=PropertiesService.getScriptProperties().getProperty("HATIF_TEMPLATES_URL")||getHatifEndpointDefaults_().templatesUrl;
  const url=templateEndpoint.indexOf("{channelId}")>=0?templateEndpoint.split("{channelId}").join(encodeURIComponent(channelId)):(templateEndpoint.indexOf("channelId=")>=0?templateEndpoint:templateEndpoint+(templateEndpoint.indexOf("?")>=0?"&":"?")+"channelId="+encodeURIComponent(channelId));
  const response=UrlFetchApp.fetch(url,{method:"get",headers:{Authorization:"Bearer "+token},muteHttpExceptions:true});
  const code=response.getResponseCode(),body=response.getContentText();
  if(code<200||code>=300){
    let detail=body;try{const p=JSON.parse(body);detail=p.message||(p.error&&p.error.message)||body;}catch(_){}
    throw new Error("رفضت منصة هاتف جلب القوالب (HTTP "+code+"): "+String(detail).slice(0,500));
  }
  const parsed=body?JSON.parse(body):[];
  const list=Array.isArray(parsed)?parsed:(parsed.templates||parsed.items||[]);
  return {success:true,count:list.length,fetchedAt:new Date().toISOString(),templates:list.map(t=>({
    name:String(t.name||""),language:String(t.language||""),status:String(t.status||""),category:String(t.category||""),
    canBeSent:t.canBeSent===true,rejectedReason:t.rejectedReason||"",bodyText:t.bodyText||"",headerFormat:t.headerFormat||"",
    requiredParameters:Array.isArray(t.requiredParameters)?t.requiredParameters:[],hasPlaceholderValues:t.hasPlaceholderValues===true
  }))};
}
function defaultHatifTemplateAssignments_(){return {
  reminder1:{name:"weekly_report_reminder202612",language:"ar"},
  reminder2:{name:"weekly_report_reminder2026121",language:"ar"},
  reminder3:{name:"weekly_report_reminder2026121",language:"ar"},
  manager:{name:"weekly_report01",language:"ar"},
  accountability:{name:"weekly_report_missing_explanation",language:"ar"}
};}
function getHatifTemplateAssignments_(){
  const raw=PropertiesService.getScriptProperties().getProperty("HATIF_TEMPLATE_ASSIGNMENTS");let saved={};
  try{saved=raw?JSON.parse(raw):{};}catch(_){}
  const defaults=defaultHatifTemplateAssignments_(),assignments={};
  Object.keys(defaults).forEach(k=>assignments[k]=Object.assign({},defaults[k],saved[k]||{}));
  return {success:true,assignments};
}
function saveHatifTemplateAssignments_(data){
  const incoming=data&&data.assignments||{},keys=["reminder1","reminder2","reminder3","manager","accountability"],next={};
  keys.forEach(k=>{
    const x=incoming[k]||{},name=String(x.name||"").trim(),language=String(x.language||"ar").trim();
    if(!name||!/^[a-zA-Z0-9_]+$/.test(name))throw new Error("اختر قالبًا صالحًا لكل عملية إرسال.");
    next[k]={name,language};
  });
  const live=getHatifTemplates_().templates;
  keys.forEach(k=>{
    const found=live.find(t=>t.name===next[k].name&&t.language===next[k].language);
    if(!found)throw new Error("القالب "+next[k].name+" ("+next[k].language+") غير موجود في قائمة هاتف.");
    if(!found.canBeSent)throw new Error("القالب "+next[k].name+" غير قابل للإرسال. الحالة: "+(found.status||"غير معروفة"));
  });
  PropertiesService.getScriptProperties().setProperty("HATIF_TEMPLATE_ASSIGNMENTS",JSON.stringify(next));
  return {success:true,message:"تم حفظ تخصيص القوالب بعد التحقق من وجودها واعتمادها في هاتف.",assignments:next};
}
function getHatifTemplateConfigForOperation_(operation,fallbackName){
  const item=getHatifTemplateAssignments_().assignments[operation];
  return item&&item.name?item:{name:fallbackName,language:WA_TEMPLATE_LANGUAGE};
}
function getHatifTemplateForOperation_(operation,fallbackName){return getHatifTemplateConfigForOperation_(operation,fallbackName).name;}
function getHatifTemplateLanguage_(templateName){
  const a=getHatifTemplateAssignments_().assignments;
  const item=Object.keys(a).map(k=>a[k]).find(x=>x.name===templateName);
  return item&&item.language?item.language:WA_TEMPLATE_LANGUAGE;
}
