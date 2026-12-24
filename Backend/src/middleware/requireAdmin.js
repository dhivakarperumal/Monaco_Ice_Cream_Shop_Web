import jwt from "jsonwebtoken";

function createAuthError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

export function requireAdmin(request, _response, next) {
  const authorization = request.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(createAuthError(401, "Sign in to manage products."));
  }

  try {
    const secret = process.env.JWT_SECRET;
    const payload = jwt.verify(token, secret);
    const role = String(payload.role || "").toLowerCase();
    if (!["admin", "superadmin"].includes(role)) {
      return next(createAuthError(403, "You are not authorized to manage products."));
    }
    const userId = Number(payload.sub);
    if (!Number.isSafeInteger(userId) || userId < 1) {
      return next(createAuthError(401, "Your sign-in session is invalid."));
    }
    request.user = {
      id: userId,
      user_id: userId,
      role,
    };
    return next();
  } catch {
    return next(createAuthError(401, "Your sign-in session is invalid or expired."));
  }
}
