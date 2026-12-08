import { is_n_busdays_hence } from "./utils.js";

const FORM_CONFIG = {
  admissions: {
    heading: "Admissions data request",
    termRequired: true,
    termLabel: "Admit terms",
    showDaNotice: true,
    listKeys: ["careers_adm", "admit_types", "acad_loads_adm", "app_statuses"]
  },
  student: {
    heading: "Student data request",
    termRequired: false,
    termLabel: "Terms (if applicable)",
    showDaNotice: false,
    listKeys: [
      "careers_student",
      "term_statuses",
      "acad_loads_student",
      "student_statuses",
      "campuses"
    ]
  }
};

export function getReportingConfig(routeType) {
  if (routeType in FORM_CONFIG) {
    return FORM_CONFIG[routeType];
  }
  return {
    heading: routeType
      ? routeType.charAt(0).toUpperCase() + routeType.slice(1) + " data request"
      : "Data request",
    termRequired: false,
    termLabel: "Terms (if applicable)",
    showDaNotice: false,
    listKeys: FORM_CONFIG.student.listKeys
  };
}

export function createInitialReportingState(routeType) {
  const { listKeys } = getReportingConfig(routeType);
  const list_choices = {};
  for (const key of listKeys) {
    list_choices[key] = [];
  }

  return {
    requestor_dept: "",
    requestor_position: "",
    due_date: "",
    subject: "",
    requested_before: true,
    prev_report_info: "",
    report_purpose: "",
    extra_details: "",
    progs_selected: {},
    terms_selected: [],
    requested_fields: [],
    list_choices,
    files: [],
    da_confirm: false
  };
}

export function compareListItems(a, b) {
  return String(a).toUpperCase() === String(b).toUpperCase();
}

export function requiresDesignatedApprover(requestedFields) {
  return (
    Array.isArray(requestedFields) &&
    requestedFields.some((field) => compareListItems(field, "Applicant Email"))
  );
}

export function needsNoLoadHint({
  routeType,
  termsSelected,
  acadLoads,
  currentTerm
}) {
  if (routeType !== "student") {
    return false;
  }
  if (!Array.isArray(acadLoads) || acadLoads.includes("no_load")) {
    return false;
  }
  return (
    Array.isArray(termsSelected) &&
    termsSelected.some((term) => term > currentTerm)
  );
}

export function createReportingRules(getHolidays) {
  return {
    subject: [(v) => !!v || "Report title is required."],
    due_date: [
      (v) => !!v || "Due date is required",
      (v) =>
        is_n_busdays_hence(v, 5, getHolidays()) ||
        "Due date must be at least five business days in the future"
    ],
    prev_report_info: [
      (v) => !!v || "Information about the previous request is required."
    ],
    report_purpose: [(v) => !!v || "Report purpose is required."],
    requested_fields: [
      (v) =>
        (Array.isArray(v) && v.length > 0) ||
        "You must request one or more data fields."
    ]
  };
}

export function buildReportingSubmission(form) {
  const json = {
    subject: form.subject,
    requested_fields: form.requested_fields,
    due_date: form.due_date
  };

  if (form.requestor_dept) {
    json.requestor_dept = form.requestor_dept;
  }
  if (form.requestor_position) {
    json.requestor_position = form.requestor_position;
  }
  if (form.requested_before && form.prev_report_info) {
    json.prev_report_info = form.prev_report_info;
  }
  if (form.report_purpose) {
    json.report_purpose = form.report_purpose;
  }
  if (form.terms_selected.length > 0) {
    json.terms = form.terms_selected;
  }
  if (Object.keys(form.progs_selected).length > 0) {
    json.progs = form.progs_selected;
  }

  const list_choices = {};
  for (const [key, selected] of Object.entries(form.list_choices)) {
    if (selected.length > 0) {
      list_choices[key] = selected;
    }
  }
  if (Object.keys(list_choices).length > 0) {
    json.list_choices = list_choices;
  }

  if (form.extra_details) {
    json.extra_details = form.extra_details;
  }

  return {
    json,
    attachments: form.files
  };
}