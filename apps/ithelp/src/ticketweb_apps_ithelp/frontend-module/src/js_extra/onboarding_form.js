export const LAPTOP_EXPLANATION_HW_CHOICES = new Set([
  "hw_choice2",
  "hw_choice4"
]);

export function createInitialOnboardingState() {
  return {
    employee_name: "",
    employee_net_id: "",
    start_date: "",
    replacement_pos: true,
    former_employee: "",
    job_title_ids: [],
    position_descr: "",
    selected_roles: [],
    work_model_selection: "hybrid",
    room_selection: "gor110",
    room_sublocation: "",
    hw_choice: "hw_choice1",
    laptop_explanation: "",
    extra_hardware_reqs: "",
    phone_ext_choice: "has_phone_not_required",
    call_queues: [],
    ring_groups: [],
    supp_print_choice: [],
    selected_file_shares: [],
    supp_ml_choice: [],
    shared_emails: [],
    spec_software_items: []
  };
}

export const onboardingRules = {
  employee_name: [(v) => !!v || "Employee full name is required"],
  employee_net_id: [
    (v) => /^([a-z0-9])*$/.test(v || "") || "Must be lower-case alphanumeric"
  ],
  start_date: [(v) => !!v || "Start date is required"],
  former_employee: [(v) => !!v || "Answer is required"],
  job_title_ids: [
    (v) => (Array.isArray(v) && v.length > 0) || "You must select a job title"
  ],
  position_descr: [(v) => !!v || "Input required"],
  laptop_explanation: [(v) => !!v || "Input required"],
  shared_emails: [
    (v) => {
      if (!Array.isArray(v)) return true;
      for (const email of v) {
        if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
          return `Invalid email: '${email}'`;
        }
      }
      return true;
    }
  ]
};

export function formatIsoDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function needsLaptopExplanation(hwChoice) {
  return LAPTOP_EXPLANATION_HW_CHOICES.has(hwChoice);
}

export function getAvailableHwChoices(hwChoices, workModel) {
  return workModel === "hybrid" ? hwChoices.hybrid : hwChoices.other;
}

export function getDefaultHwChoice(workModel) {
  return workModel === "hybrid" ? "hw_choice1" : "hw_choice3";
}

export function buildOrgTree(orgTreeInit, xlat) {
  const job_title_id_map = [];

  function buildTreeData(parentPath, tree) {
    const nodes = [];
    for (const key of Object.keys(tree)) {
      const id = job_title_id_map.length;
      const path = [...parentPath, key];
      job_title_id_map.push(path);

      const child = tree[key];
      const node = {
        id,
        name: xlat[key]
      };
      if (!Array.isArray(child)) {
        node.children = buildTreeData(path, child);
      }
      nodes.push(node);
    }
    return nodes;
  }

  const org_tree = buildTreeData([], orgTreeInit);
  org_tree.push({
    id: job_title_id_map.length,
    name: "Other..."
  });

  return {
    org_tree_init: orgTreeInit,
    org_tree,
    job_title_id_map
  };
}

export function isOtherJobTitleSelected(jobTitleIds, orgTree) {
  return (
    Array.isArray(jobTitleIds) &&
    jobTitleIds.length > 0 &&
    jobTitleIds[0] === orgTree.job_title_id_map.length
  );
}

export function getRoleChoices(jobTitleIds, orgTree, xlat) {
  if (
    !Array.isArray(jobTitleIds) ||
    jobTitleIds.length === 0 ||
    isOtherJobTitleSelected(jobTitleIds, orgTree)
  ) {
    return [];
  }
  const path = orgTree.job_title_id_map[jobTitleIds[0]];
  let node = orgTree.org_tree_init;
  for (const segment of path) {
    node = node[segment];
  }
  return Array.isArray(node) ? node.map((role) => xlat[role]) : [];
}

export function resolveJobTitlePath(jobTitleIds, positionDescr, orgTree) {
  if (!Array.isArray(jobTitleIds) || jobTitleIds.length === 0) {
    return null;
  }
  if (isOtherJobTitleSelected(jobTitleIds, orgTree)) {
    return {
      job_title_type: "other",
      position_descr: positionDescr
    };
  }
  return {
    job_title_type: "standard",
    job_title_path: orgTree.job_title_id_map[jobTitleIds[0]]
  };
}

export function buildOnboardingSubmission(form, orgTree) {
  const json = {
    start_date: form.start_date,
    employee_name: form.employee_name,
    job_title_path: resolveJobTitlePath(
      form.job_title_ids,
      form.position_descr,
      orgTree
    ),
    replacement_pos: form.replacement_pos,
    work_model_selection: form.work_model_selection,
    hw_choice: form.hw_choice,
    phone_ext_choice: form.phone_ext_choice
  };

  if (form.selected_roles.length > 0) {
    json.selected_roles = form.selected_roles;
  }
  if (form.employee_net_id) {
    json.employee_net_id = form.employee_net_id;
  }
  if (form.replacement_pos) {
    json.former_employee = form.former_employee;
  }
  if (form.work_model_selection !== "remote") {
    json.room_selection = form.room_selection;
    if (form.room_sublocation) {
      json.room_sublocation = form.room_sublocation;
    }
  }
  if (form.call_queues.length > 0) {
    json.call_queues = form.call_queues;
  }
  if (form.ring_groups.length > 0) {
    json.ring_groups = form.ring_groups;
  }
  if (needsLaptopExplanation(form.hw_choice)) {
    json.laptop_explanation = form.laptop_explanation;
  }
  if (form.extra_hardware_reqs) {
    json.extra_hardware_reqs = form.extra_hardware_reqs;
  }
  if (form.supp_print_choice.length > 0) {
    json.supp_print_choice = form.supp_print_choice;
  }
  if (form.selected_file_shares.length > 0) {
    json.selected_file_shares = form.selected_file_shares;
  }
  if (form.spec_software_items.length > 0) {
    json.spec_software_items = form.spec_software_items;
  }
  if (form.supp_ml_choice.length > 0) {
    json.supp_ml_choice = form.supp_ml_choice;
  }
  if (form.shared_emails.length > 0) {
    json.shared_emails = form.shared_emails;
  }

  return {
    json,
    attachments: []
  };
}

export function buildOnboardingReviewSections(json, xlat) {
  const hrItems = [
    { label: "Employee full name", value: json.employee_name }
  ];
  if ("employee_net_id" in json) {
    hrItems.push({ label: "Employee net id", value: json.employee_net_id });
  }
  hrItems.push({ label: "Start date", value: json.start_date });

  const posItems = [
    {
      label: "Is the employee replacing a former/outgoing one?",
      value: json.replacement_pos ? "Yes" : "No"
    }
  ];
  if (json.replacement_pos) {
    posItems.push({
      label: "Name of former/outgoing employee",
      value: json.former_employee
    });
  }
  if (json.job_title_path) {
    if (json.job_title_path.job_title_type === "standard") {
      posItems.push({
        label: "Employee position",
        value: json.job_title_path.job_title_path
          .map((key) => xlat[key])
          .join(" >> ")
      });
    } else {
      posItems.push({
        label: "Employee position",
        value: json.job_title_path.position_descr,
        italicNote: "(manually input)"
      });
    }
  }
  if ("selected_roles" in json) {
    posItems.push({ label: "Job roles", list: json.selected_roles });
  }

  const workModelItems = [
    { label: "Employee work model", value: xlat[json.work_model_selection] }
  ];
  if ("room_selection" in json) {
    workModelItems.push({
      label: "Employee in-office location",
      value: xlat[json.room_selection]
    });
  }
  if ("room_sublocation" in json) {
    workModelItems.push({
      label: "Employee sublocation",
      value: json.room_sublocation
    });
  }

  const hwItems = [
    { label: "Employee hardware configuration", value: xlat[json.hw_choice] }
  ];
  if ("laptop_explanation" in json) {
    hwItems.push({
      label: "Reason for provision of laptop",
      value: json.laptop_explanation
    });
  }
  if ("extra_hardware_reqs" in json) {
    hwItems.push({
      label: "Extra hardware requirements",
      value: json.extra_hardware_reqs
    });
  }

  const phoneItems = [];
  if ("phone_ext_choice" in json) {
    phoneItems.push({
      label: "Personal phone extension info",
      value: xlat[json.phone_ext_choice]
    });
  }
  if ("call_queues" in json) {
    phoneItems.push({ label: "Call queues", list: json.call_queues });
  }
  if ("ring_groups" in json) {
    phoneItems.push({ label: "Ring groups", list: json.ring_groups });
  }

  const printerItems = [];
  if ("supp_print_choice" in json) {
    printerItems.push({
      label: "Supplemental printers needed by new employee",
      list: json.supp_print_choice.map((key) => xlat[key])
    });
  }

  const fileShareItems = [];
  if ("selected_file_shares" in json) {
    fileShareItems.push({
      label: "File share locations needed by new employee",
      list: json.selected_file_shares
    });
  }

  const emailItems = [];
  if ("supp_ml_choice" in json) {
    emailItems.push({
      label: "Supplementary mailing lists needed by new employee",
      list: json.supp_ml_choice.map((key) => xlat[key])
    });
  }
  if ("shared_emails" in json) {
    emailItems.push({
      label: "Shared email accounts needed by new employee",
      list: json.shared_emails
    });
  }

  const softwareItems = [];
  if ("spec_software_items" in json) {
    softwareItems.push({
      label: "Supplementary specialised software items required by new employee",
      list: json.spec_software_items
    });
  }

  return [
    { num: 1, title: "Employee HR Info", items: hrItems },
    { num: 2, title: "Employee Position Info", items: posItems },
    { num: 3, title: "Employee Work-Model and Location Info", items: workModelItems },
    { num: 4, title: "Employee Hardware Requirements", items: hwItems },
    { num: 5, title: "Employee Phone Requirements", items: phoneItems },
    { num: 6, title: "Supplemental Printers", items: printerItems },
    { num: 7, title: "File Share Locations", items: fileShareItems },
    { num: 8, title: "Supplementary Mailing Lists and Shared Email Accounts", items: emailItems },
    { num: 9, title: "Supplementary Specialised Software Items", items: softwareItems }
  ];
}