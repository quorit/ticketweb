class NetworkError extends Error {
  constructor(message) {
    super(message);
    this.name = "AuthSystemNetworkError";
  }
}

class HTTPResponseError extends NetworkError {
  // Any HTTP response error that is not failed session authentication
  constructor(status_code, message) {
    super(message);
    this.status_code = status_code;
    this.name = "AuthSystemHTTPResponseError";
  }
}

class SessionAuthenticationError extends HTTPResponseError {
  // Thrown on HTTP 401 for session operations
  constructor(message) {
    super(401, message);
    this.name = "SessionAuthenticationError";
  }
}

class ConnectionError extends NetworkError {
  // Thrown when fetch fails and no HTTP response is received
  constructor(message) {
    super(message);
    this.name = "AuthSystemConnectionError";
  }
}

class StateMismatchError extends Error {
  constructor(state, returned_state) {
    super(`Url query state ${returned_state} doesn't match stored state ${state}.`);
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

function assert_ok(response) {
  if (response.ok) {
    return response;
  }

  const msg = `Server returned ${response.status} : ${response.statusText}`;
  if (response.status === 401) {
    // 401 = not authenticated; 403 = forbidden (not authorized)
    throw new SessionAuthenticationError(msg);
  }
  throw new HTTPResponseError(response.status, msg);
}

async function extended_fetch(opts, authsystem_path, app_name) {
  const url = window.location.origin + authsystem_path + "session/" + app_name;
  let response;
  try {
    response = await fetch(url, opts);
  } catch (err) {
    throw new ConnectionError(err?.message || "Failed to connect to auth system");
  }
  return assert_ok(response);
}

async function get_app_token(authsystem_path, app_name, auth_token = null) {
  const opts = {
    method: "GET",
    mode: "cors"
  };

  if (auth_token) {
    opts.headers = new Headers({
      Authorization: "Bearer " + auth_token
    });
  }

  const response = await extended_fetch(opts, authsystem_path, app_name);
  return response.json();
}

async function getIdToken_ms(code, redirect_uri, client_id, tenant_id, verifier) {
  const params = new URLSearchParams({
    client_id,
    grant_type: "authorization_code",
    code,
    redirect_uri,
    code_verifier: verifier
  });

  const fetch_url = `https://login.microsoftonline.com/${tenant_id}/oauth2/v2.0/token`;
  let response;
  try {
    response = await fetch(fetch_url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params
    });
  } catch (err) {
    throw new ConnectionError(
      `Network error during token exchange: ${err?.message || err}`
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON error body; handled below via response.ok
  }

  if (!response.ok || !data?.id_token) {
    const detail = data?.error_description || data?.error || response.statusText;
    throw new HTTPResponseError(
      response.status || 502,
      `Microsoft token exchange failed (${response.status}): ${detail}`
    );
  }

  return data.id_token;
}

async function redirect_to_login({ login_portal_info, redirect_uri }) {
  const portal_type = login_portal_info.portal_type;
  const portal_data = login_portal_info.data;
  let login_url;

  if (portal_type === "ticketweb") {
    const params = new URLSearchParams({ redirect_uri });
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
          if (code !== lastCode) {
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

async function delete_session(authsystem_path, app_name) {
  await extended_fetch(
    {
      method: "DELETE",
      mode: "cors"
    },
    authsystem_path,
    app_name
  );
  return true;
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