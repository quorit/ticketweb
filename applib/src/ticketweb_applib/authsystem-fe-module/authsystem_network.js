class NetworkError extends Error {
  constructor(message) {
    super(message);
    this.name = "AuthSystemNetworkError";
  }
}

class HTTPResponseError extends NetworkError {
  // this error is for any http response error that is not failed session authentication
  constructor(status_code, message) {
    super(message);
    this.status_code = status_code;
    this.name = "AuthSystemHTTPResponseError";
  }
}

class SessionAuthenticationError extends HTTPResponseError {
  // we throw this on a 401 for session operations
  constructor(message) {
    super(401, message);
    this.name = "SessionAuthenticationError";
  }
}

class ConnectionError extends NetworkError {
  // this is for when a fetch fails and we don't even get a response
  constructor(message) {
    super(message);
    this.name = "AuthSystemConnectionError";
  }
}

class StateMismatchError extends Error {
  constructor(state, returned_state) {
    const message = `Url query state ${returned_state} doesn't match stored state ${state}. `;
    super(message);
    this.name = "StateMismatchError";
  }
}

function generateRandomSequence(length = 43) {
  const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  let seq = "";
  const randomValues = new Uint32Array(length);
  window.crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    seq += charset[randomValues[i] % charset.length];
  }
  return seq;
}

async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  const base64String = btoa(String.fromCharCode(...new Uint8Array(digest)));

  return base64String
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function test_ok(response) {
  return new Promise((resolve, reject) => {
    if (response.ok) {
      console.log("About to resolve response");
      resolve(response);
    } else {
      console.log(response);
      console.log(response.status);
      const str = "Server returned " + response.status + " : " + response.statusText;
      if (response.status) {
        if (response.status == 401) {
          // 401 is HTTPUnauthorized but that really means not authenticated
          // 403 HTTPForbidden is what really means unauthorized
          reject(new SessionAuthenticationError(str));
        } else {
          reject(new HTTPResponseError(response.status, str));
        }
      } else {
        reject(new ConnectionError("No response status. Probably no connection to auth system"));
      }
    }
  });
}

function extended_fetch(opts, authsystem_path, app_name) {
  const url = window.location.origin + authsystem_path + "session/" + app_name;
  console.log(url);
  const result = fetch(url, opts).then(
    (response) => response,
    (err) => new ConnectionError(err.message)
  );
  console.log(url);
  console.log(opts);
  console.log(result);
  return result;
}

function get_app_token(authsystem_path, app_name, auth_token = null) {
  // The auth token is a jwt token, either from our own devel portal, or from the ms portal
  // It's used to set up a session, if we don't already have one.
  const opts = {
    method: "GET",
    mode: "cors"
  };

  if (auth_token) {
    opts.headers = new Headers({
      Authorization: "Bearer " + auth_token
    });
  }

  return extended_fetch(
    // should send cookie
    opts,
    authsystem_path,
    app_name
  )
    .then((response) => test_ok(response, true))
    .then((response) => response.json());
}

async function getIdToken_ms(code, redirect_uri, client_id, tenant_id, verifier) {
  const params = new URLSearchParams();
  params.append("client_id", client_id);
  params.append("grant_type", "authorization_code");
  params.append("code", code);
  params.append("redirect_uri", redirect_uri);
  params.append("code_verifier", verifier);

  try {
    const fetch_url = `https://login.microsoftonline.com/${tenant_id}/oauth2/v2.0/token`;
    const response = await fetch(fetch_url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params
    });

    const data = await response.json();

    if (data.id_token) {
      console.log("Tokens received:", data);
      return data.id_token;
    } else {
      console.error("Token error:", data.error_description);
    }
  } catch (error) {
    console.error("Network error during token exchange:", error);
  }
}

async function redirect_to_login({ login_portal_info, redirect_uri }) {
  const portal_type = login_portal_info.portal_type;
  const portal_data = login_portal_info.data;
  let login_url;

  if (portal_type === "ticketweb") {
    const params = new URLSearchParams({
      redirect_uri
    });
    login_url = `${portal_data.server_root}?${params.toString()}`;
  } else {
    const verifier = generateRandomSequence();
    const state = generateRandomSequence();
    window.sessionStorage.setItem("oauth_state", state);
    window.sessionStorage.setItem("pkce_verifier", verifier);

    const challenge = await generateCodeChallenge(verifier);
    const params = new URLSearchParams({
      client_id: portal_data.client_id,
      response_type: "code",
      redirect_uri,
      scope: "openid profile email User.Read",
      response_mode: "query",
      code_challenge: challenge,
      code_challenge_method: "S256",
      state,
      prompt: "login"
    });
    login_url = `https://login.microsoftonline.com/${portal_data.tenant_id}/oauth2/v2.0/authorize?${params.toString()}`;
  }

  window.location.replace(login_url);
}

/**
 * Ensures the user has a valid TicketWeb app session.
 * Returns the session payload ({ jwt_token, user_data }) on success,
 * or null if authentication failed and a redirect to the login portal was triggered.
 * Rethrows non-auth errors (network errors, HTTP 5xx, etc.) for caller error handling.
 */
async function ensure_session({
  authsystem_path,
  app_name,
  login_portal_info,
  redirect_uri,
  query = {}
}) {
  const portal_type = login_portal_info.portal_type;
  const portal_data = login_portal_info.data;

  try {
    let id_token = null;

    if (portal_type === "ticketweb") {
      id_token = query.id_token || null;
    } else {
      const code = query.code;
      const state = window.sessionStorage.getItem("oauth_state");
      const returned_state = query.state;
      const verifier = window.sessionStorage.getItem("pkce_verifier");

      try {
        if (code && state && returned_state && verifier) {
          const lastCode = window.sessionStorage.getItem("last_consumed_code");
          if (code === lastCode) {
            console.log("Blocking re-consumption of code:", code);
          } else {
            try {
              if (state !== returned_state) {
                console.warn(
                  "State mismatch in OAuth flow. Potential CSRF attack. Expected:",
                  state,
                  "Received:",
                  returned_state
                );
                throw new StateMismatchError(state, returned_state);
              }
              id_token = await getIdToken_ms(
                code,
                redirect_uri,
                portal_data.client_id,
                portal_data.tenant_id,
                verifier
              );
            } finally {
              window.sessionStorage.setItem("last_consumed_code", code);
            }
          }
        }
      } finally {
        window.sessionStorage.removeItem("pkce_verifier");
        window.sessionStorage.removeItem("oauth_state");
      }
    }

    return id_token
      ? await get_app_token(authsystem_path, app_name, id_token)
      : await get_app_token(authsystem_path, app_name);
  } catch (e) {
    if (e instanceof SessionAuthenticationError || e instanceof StateMismatchError) {
      await redirect_to_login({ login_portal_info, redirect_uri });
      return null;
    }
    throw e;
  }
}

function delete_session(authsystem_path, app_name) {
  return extended_fetch(
    {
      method: "DELETE",
      mode: "cors"
    },
    authsystem_path,
    app_name
  )
    .then((response) => test_ok(response))
    .then(() => true);
}

export {
  get_app_token,
  delete_session,
  ensure_session,
  redirect_to_login,
  SessionAuthenticationError,
  StateMismatchError,
  ConnectionError,
  HTTPResponseError,
  NetworkError,
  getIdToken_ms
};

export default {
  get_app_token,
  delete_session,
  ensure_session,
  redirect_to_login,
  SessionAuthenticationError,
  StateMismatchError,
  ConnectionError,
  HTTPResponseError,
  NetworkError,
  getIdToken_ms
};