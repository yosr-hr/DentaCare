import { createRemoteJWKSet } from "jose";

// Keycloak realm information
export const KEYCLOAK_URL = "http://localhost:8080";
export const KEYCLOAK_REALM = "dentacare";
export const KEYCLOAK_CLIENT_ID = "dentacare-frontend";

// Expected token issuer
export const KEYCLOAK_ISSUER =
  `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}`;

// Keycloak public keys endpoint
const JWKS_URL = new URL(
  `${KEYCLOAK_ISSUER}/protocol/openid-connect/certs`
);

// Retrieve and cache Keycloak's public keys
export const JWKS = createRemoteJWKSet(JWKS_URL);
