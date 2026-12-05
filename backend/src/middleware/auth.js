import jwt from "jsonwebtoken";

const PUBLIC_PATHS = [
  { method: "POST", path: "/users/login" },
  { method: "POST", path: "/users/logout" },
];

const isPublicRoute = (req) => {
  if (req.method === "OPTIONS") return true;
  if (req.path.startsWith("/api-docs")) return true;
  return PUBLIC_PATHS.some(
    (route) => route.method === req.method && route.path === req.path
  );
};

export const authenticate = (req, res, next) => {
  if (isPublicRoute(req)) {
    return next();
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Authorization token is required",
    });
  }

  const token = header.slice(7);

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({
      error: "Invalid or expired token",
    });
  }
};
