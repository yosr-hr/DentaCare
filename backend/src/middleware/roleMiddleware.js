export const requireRole = (...allowedRoles) => { //...allowedRoles? It allows us to specify one or several acceptable roles.
  return (req, res, next) => {

    // Get the user's roles from the verified token
    const userRoles = req.user?.realm_access?.roles || [];

    // Check whether the user has at least one required role
    const hasPermission = allowedRoles.some(role =>
      userRoles.includes(role)
    );

    // Deny access if the user doesn't have the required role
    if (!hasPermission) {
      return res.status(403).json({
        message: "Access forbidden. You don't have the required role."
      });
    }

    // User has the required role
    next();
  };
};
