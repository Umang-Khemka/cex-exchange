import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";

/** Reads the signed-in user from a raw Cookie header, for requests outside Express. */
export function readSession(cookieHeader: string | undefined): { userId: number; expiresAt: number } | null {
  const req: any = { headers: { cookie: cookieHeader } };
  cookieParser()(req, {} as any, () => {});
  if (!req.cookies.jwt) return null;
  try {
    const { sub, exp } = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET!) as jwt.JwtPayload;
    const userId = Number(sub);
    return userId && exp ? { userId, expiresAt: exp * 1000 } : null;
  } catch {
    return null;
  }
}
