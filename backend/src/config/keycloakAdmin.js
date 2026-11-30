import "./env.js";

export const KEYCLOAK_ADMIN_CLIENT_ID = process.env.KEYCLOAK_ADMIN_CLIENT_ID;
export const KEYCLOAK_ADMIN_CLIENT_SECRET = process.env.KEYCLOAK_ADMIN_CLIENT_SECRET;
export const KEYCLOAK_ADMIN_EMAIL_CLIENT_ID = process.env.KEYCLOAK_ADMIN_EMAIL_CLIENT_ID;
export const KEYCLOAK_ADMIN_REDIRECT_URI = process.env.KEYCLOAK_ADMIN_REDIRECT_URI;

export const getKeycloakAdminConfig = () => {
  const missing = [];

  if (!KEYCLOAK_ADMIN_CLIENT_ID) missing.push("KEYCLOAK_ADMIN_CLIENT_ID");
  if (!KEYCLOAK_ADMIN_CLIENT_SECRET) missing.push("KEYCLOAK_ADMIN_CLIENT_SECRET");

  if (missing.length > 0) {
    const error = new Error(
      `Keycloak Admin API configuration is incomplete. Missing: ${missing.join(", ")}.`
    );
    error.code = "KEYCLOAK_ADMIN_CONFIG_MISSING";
    error.statusCode = 503;
    throw error;
  }

  return {
    clientId: KEYCLOAK_ADMIN_CLIENT_ID,
    clientSecret: KEYCLOAK_ADMIN_CLIENT_SECRET,
    emailClientId: KEYCLOAK_ADMIN_EMAIL_CLIENT_ID,
    redirectUri: KEYCLOAK_ADMIN_REDIRECT_URI,
  };
};
