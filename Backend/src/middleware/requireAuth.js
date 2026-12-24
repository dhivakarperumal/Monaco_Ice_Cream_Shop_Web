import jwt from "jsonwebtoken";

function createAuthError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

export function requireAuth(request, _response, next) {
  const authorization = request.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(createAuthError(401, "Sign in to access your profile."));
  }

  try {
    const secret = process.env.JWT_SECRET;
    const payload = jwt.verify(token, secret);
    const id = Number(payload.sub);
    if (!Number.isSafeInteger(id) || id < 1) {
      return next(createAuthError(401, "Your sign-in session is invalid."));
    }
    request.user = {
      id,
      user_id: id,
      role: String(payload.role || "").toLowerCase(),
    };
    return next();
  } catch {
    return next(createAuthError(401, "Your sign-in session is invalid or expired."));
  }
}
