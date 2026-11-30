
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";

import keycloak from "../config/keycloak";

interface AuthContextType {
  isAuthenticated: boolean;
  username: string | undefined;
  roles: string[];
  login: () => void;
  logout: () => void;
  getAccessToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState(
    keycloak.authenticated ?? false
  );

  const [username, setUsername] = useState<string | undefined>(
    keycloak.tokenParsed?.preferred_username
  );

  const [roles, setRoles] = useState<string[]>(
    keycloak.tokenParsed?.realm_access?.roles ?? []
  );

  useEffect(() => {
    keycloak.onAuthSuccess = () => {
      setIsAuthenticated(true);
      setUsername(keycloak.tokenParsed?.preferred_username);
      setRoles(keycloak.tokenParsed?.realm_access?.roles ?? []);
    };

    keycloak.onAuthLogout = () => {
      setIsAuthenticated(false);
      setUsername(undefined);
      setRoles([]);
    };

    keycloak.onAuthRefreshSuccess = () => {
      setUsername(keycloak.tokenParsed?.preferred_username);
      setRoles(keycloak.tokenParsed?.realm_access?.roles ?? []);
    };
  }, []);

  const login = () => {
    keycloak.login();
  };

  const logout = () => {
    keycloak.logout({
      redirectUri: window.location.origin,
    });
  };

  const getAccessToken = useCallback(async (): Promise<string> => {
    if (!keycloak.authenticated) {
      throw new Error("User is not authenticated.");
    }

    await keycloak.updateToken(30);

    if (!keycloak.token) {
      throw new Error("Unable to retrieve the access token.");
    }

    return keycloak.token;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        username,
        roles,
        login,
        logout,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
