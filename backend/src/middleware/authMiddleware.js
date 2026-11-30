import { jwtVerify } from "jose";
import {
  JWKS,
  KEYCLOAK_ISSUER,
  KEYCLOAK_CLIENT_ID
} from "../config/keycloak.js";

export const verifyToken = async (req, res, next) => {
  try {
    // 1. Get the Authorization header
    const authHeader = req.headers.authorization;

    // 2. Check that the header contains a Bearer token
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access token is missing."
      });
    }

    // 3. Extract the token
    const token = authHeader.split(" ")[1];

    // 4. Verify the token's signature and issuer
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: KEYCLOAK_ISSUER,
      algorithms: ["RS256"]
    });

    // 5. Ensure this is an access token for our frontend client
    if (
      payload.typ !== "Bearer" ||
      payload.azp !== KEYCLOAK_CLIENT_ID
    ) {
      return res.status(401).json({
        message: "Invalid access token."
      });
    }

    // 6. Make user information available to the next middleware/route
    req.user = payload;

    // 7. Continue to the requested route
    next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired access token."
    });
  }
};