import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: "http://localhost:8080", //the address of Keycloak server
  realm: "dentacare",
  clientId: "dentacare-frontend", //the React client registered in Keycloak
  
});
export default keycloak;
