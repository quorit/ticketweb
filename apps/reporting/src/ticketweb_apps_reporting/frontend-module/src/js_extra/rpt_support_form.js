import { is_n_busdays_hence } from "./utils.js";

export function createInitialRptSupportState() {
  return {
    requestor_dept: "",
    requestor_position: "",
    due_date: "",
    support_request_descr: "",
    source_choice: null,
    files: []
  };
}

export function createRptSupportRules(getHolidays) {
  return {
    due_date: [
      (v) => !!v || "Due date is required",
      (v) =>
        is_n_busdays_hence(v, 5, getHolidays()) ||
        "Due date must be at least five business days in the future"
    ],
    support_request_descr: [
      (v) => !!v || "Problem description is required."
    ]
  };
}

export function buildRptSupportSubmission(form) {
  const json = {
    due_date: form.due_date
  };

  if (form.requestor_dept) {
    json.requestor_dept = form.requestor_dept;
  }
  if (form.requestor_position) {
    json.requestor_position = form.requestor_position;
  }
  if (form.support_request_descr) {
    json.support_request_descr = form.support_request_descr;
  }
  if (form.source_choice) {
    json.source_choice = form.source_choice;
  }

  return {
    json,
    attachments: form.files
  };
}