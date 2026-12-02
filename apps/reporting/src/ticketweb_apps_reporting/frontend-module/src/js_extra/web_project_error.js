import * as authsystem_network from "authsystem_network";
import * as rt_network from "rt_network";

class FormValidationError extends Error {
  constructor() {
    super("Form validation error");
    this.name = "FormValidationError";
  }
}

function get_error_params(e) {
  const return_val = {};
  if (
    e instanceof FormValidationError ||
    e instanceof rt_network.NetworkError ||
    e instanceof authsystem_network.NetworkError
  ) {
    return_val.error_type = e.name;
    if (
      e instanceof rt_network.HTTPResponseError ||
      e instanceof authsystem_network.HTTPResponseError
    ) {
      const status_code = e.status_code.toString() || "0";
      return_val.status_code = status_code;
    }
  } else {
    return_val.error_type = "Uncategorized";
  }
  return return_val;
}

export { FormValidationError, get_error_params };



