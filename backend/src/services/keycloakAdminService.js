import { randomUUID } from "node:crypto";

import {
  KEYCLOAK_ISSUER,
  KEYCLOAK_REALM,
} from "../config/keycloak.js";
import { getKeycloakAdminConfig } from "../config/keycloakAdmin.js";

const adminBaseUrl = `${KEYCLOAK_ISSUER.replace(/\/realms\/[^/]+\/?$/, "")}/admin`;
const realmBaseUrl = `${adminBaseUrl}/realms/${KEYCLOAK_REALM}`;
const requiredActions = ["VERIFY_EMAIL", "UPDATE_PASSWORD"];

const keycloakError = async (response, fallback) => {
  let detail = "";

  try {
    const body = await response.json();
    detail = body.errorMessage || body.error_description || body.error || "";
  } catch {
    // Some Keycloak endpoints return an empty response body.
  }

  const error = new Error(detail ? `${fallback} ${detail}` : fallback);
  error.statusCode = response.status;
  error.keycloakStatus = response.status;

  if (response.status === 401 || response.status === 403) {
    error.code = "KEYCLOAK_ADMIN_PERMISSION_MISSING";
    error.statusCode = 503;
  }

  return error;
};

const request = async (url, options, fallback) => {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw await keycloakError(response, fallback);
  }

  return response;
};

const getAdminAccessToken = async () => {
  const config = getKeycloakAdminConfig();
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  const response = await request(
    `${KEYCLOAK_ISSUER}/protocol/openid-connect/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
    "Unable to obtain a Keycloak Admin API access token."
  );

  const data = await response.json();
  if (!data.access_token) {
    const error = new Error("Keycloak Admin API did not return an access token.");
    error.code = "KEYCLOAK_ADMIN_TOKEN_MISSING";
    throw error;
  }

  return data.access_token;
};

const adminHeaders = (accessToken) => ({
  Authorization: `Bearer ${accessToken}`,
  "Content-Type": "application/json",
});

const findExactUsers = async (accessToken, parameter, value) => {
  const url = new URL(`${realmBaseUrl}/users`);
  url.searchParams.set(parameter, value);
  url.searchParams.set("exact", "true");
  url.searchParams.set("max", "2");

  const response = await request(
    url,
    { headers: adminHeaders(accessToken) },
    `Unable to check Keycloak users by ${parameter}.`
  );

  return response.json();
};

const assertNoDuplicateKeycloakUser = async (accessToken, email) => {
  const [emailMatches, usernameMatches] = await Promise.all([
    findExactUsers(accessToken, "email", email),
    findExactUsers(accessToken, "username", email),
  ]);

  if (emailMatches.length > 0 || usernameMatches.length > 0) {
    const error = new Error("A Keycloak user with this email or username already exists.");
    error.code = "KEYCLOAK_USER_DUPLICATE";
    error.statusCode = 409;
    throw error;
  }
};

const getUserIdFromLocation = (location) => {
  if (!location) return null;
  return location.split("/").filter(Boolean).at(-1) || null;
};

const createUser = async (accessToken, { email, first_name, last_name }) => {
  const response = await request(
    `${realmBaseUrl}/users`,
    {
      method: "POST",
      headers: adminHeaders(accessToken),
      body: JSON.stringify({
        username: email,
        email,
        firstName: first_name,
        lastName: last_name,
        enabled: true,
        emailVerified: false,
        requiredActions,
      }),
    },
    "Unable to create the Keycloak dentist user."
  );

  const userId = getUserIdFromLocation(response.headers.get("location"));
  if (userId) return userId;

  const matches = await findExactUsers(accessToken, "username", email);
  if (matches.length !== 1 || !matches[0].id) {
    const error = new Error("Keycloak created the user but its ID could not be determined.");
    error.code = "KEYCLOAK_USER_ID_MISSING";
    throw error;
  }

  return matches[0].id;
};

const getDentistRealmRole = async (accessToken) => {
  const response = await request(
    `${realmBaseUrl}/roles/DENTIST`,
    { headers: adminHeaders(accessToken) },
    "Unable to retrieve the DENTIST realm role from Keycloak."
  );

  return response.json();
};

const assignDentistRole = async (accessToken, userId) => {
  const role = await getDentistRealmRole(accessToken);

  await request(
    `${realmBaseUrl}/users/${encodeURIComponent(userId)}/role-mappings/realm`,
    {
      method: "POST",
      headers: adminHeaders(accessToken),
      body: JSON.stringify([role]),
    },
    "Unable to assign the DENTIST realm role to the Keycloak user."
  );
};

export const deleteKeycloakUser = async (userId, correlationId = randomUUID()) => {
  const accessToken = await getAdminAccessToken();

  try {
    await request(
      `${realmBaseUrl}/users/${encodeURIComponent(userId)}`,
      {
        method: "DELETE",
        headers: adminHeaders(accessToken),
      },
      "Unable to remove the compensating Keycloak user."
    );
  } catch (error) {
    console.error("CRITICAL: Keycloak compensation cleanup failed.", {
      correlationId,
      keycloakUserId: userId,
      error: error.message,
    });
    throw error;
  }
};

export const createKeycloakDentistUser = async (dentistData) => {
  const correlationId = randomUUID();
  const accessToken = await getAdminAccessToken();
  let userId = null;

  try {
    await assertNoDuplicateKeycloakUser(accessToken, dentistData.email);
    userId = await createUser(accessToken, dentistData);
    await assignDentistRole(accessToken, userId);

    return { userId, correlationId };
  } catch (error) {
    if (userId) {
      try {
        await deleteKeycloakUser(userId, correlationId);
      } catch (cleanupError) {
        const compensationError = new Error(
          `${error.message} Keycloak cleanup also failed; manual recovery is required.`
        );
        compensationError.code = "KEYCLOAK_COMPENSATION_FAILED";
        compensationError.statusCode = 502;
        compensationError.cause = cleanupError;
        compensationError.correlationId = correlationId;
        compensationError.keycloakUserId = userId;
        throw compensationError;
      }
    }

    error.correlationId = correlationId;
    throw error;
  }
};

export const sendDentistRequiredActionsEmail = async (userId) => {
  const config = getKeycloakAdminConfig();

  if (!config.emailClientId) {
    const error = new Error(
      "KEYCLOAK_ADMIN_EMAIL_CLIENT_ID is required to send the dentist verification and password setup email."
    );
    error.code = "KEYCLOAK_EMAIL_CLIENT_CONFIG_MISSING";
    error.statusCode = 503;
    throw error;
  }

  const accessToken = await getAdminAccessToken();
  const url = new URL(
    `${realmBaseUrl}/users/${encodeURIComponent(userId)}/execute-actions-email`
  );
  url.searchParams.set("client_id", config.emailClientId);
  if (config.redirectUri) url.searchParams.set("redirect_uri", config.redirectUri);

  await request(
    url,
    {
      method: "PUT",
      headers: adminHeaders(accessToken),
      body: JSON.stringify(requiredActions),
    },
    "Unable to send the dentist verification and password setup email."
  );
};
