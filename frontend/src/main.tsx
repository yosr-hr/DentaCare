import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import keycloak from "./config/keycloak";
import { AuthProvider } from "./context/AuthContext";

const theme = createTheme({
  palette: { primary: { main: "#0d9488" } },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif',
  },
});

async function initializeApp() {
  try {
    const authenticated = await keycloak.init({ //The await ensures initialization of keycloak finishes before React renders
      onLoad: "check-sso", //Keycloak checks whether the user already has an authenticated session
      pkceMethod: "S256",
      checkLoginIframe: false,
    });

    console.log("Keycloak initialized.");
    console.log("Authenticated:", authenticated);


    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <BrowserRouter>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <AuthProvider>
              <App />
            </AuthProvider>
          </ThemeProvider>
        </BrowserRouter>
      </StrictMode>,
    );
  } catch (error) {
    console.error("Keycloak initialization failed:", error);
  }
}

initializeApp();
