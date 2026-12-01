import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import express, { type CookieOptions, type Request } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { safeEnv } from "../lib/env.ts";
import { AuthError, ConflictError } from "../lib/errors.ts";
import { mapUser } from "../lib/mappers.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  loginSchema,
  registerSchema,
  type LoginBody,
  type RegisterBody,
  type TokenUser,
} from "../validation-schemas/auth.ts";

export const authRouter = express.Router();

const TOKEN_COOKIE = "flashcards_token";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: safeEnv.NODE_ENV === "production",
};

/// sign the JWT and put it in the flashcards_token cookie (7 days)
function setTokenCookie(res: express.Response, tokenPayload: TokenUser) {
  const token = jwt.sign(tokenPayload, safeEnv.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie(TOKEN_COOKIE, token, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

authRouter.post("/register",validateBody(registerSchema),async (req: Request<{}, {}, RegisterBody>, res) => {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, req.body.email))
      .limit(1);

    if (existingUser) {
      throw new ConflictError("Email is already registered");
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);

    const [user] = await db
      .insert(users)
      .values({
        email: req.body.email,
        password_hash: passwordHash,
      })
      .returning();

    if (!user) {
      throw new Error("could not create user");
    }

    setTokenCookie(res, { id: user.id, email: user.email });

    return res.status(201).json({
      user: mapUser(user),
    });
  },
);

authRouter.post(
  "/login",
  validateBody(loginSchema),
  async (req: Request<{}, {}, LoginBody>, res) => {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, req.body.email))
      .limit(1);

    if (!existingUser) {
      throw new AuthError("Invalid email or password");
    }

    const isValid = await bcrypt.compare(
      req.body.password,
      existingUser.password_hash,
    );

    if (!isValid) {
      throw new AuthError("Invalid email or password");
    }

    setTokenCookie(res, { id: existingUser.id, email: existingUser.email });

    return res.status(200).json({
      user: mapUser(existingUser),
    });
  },
);

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(TOKEN_COOKIE, cookieOptions);

  return res.status(200).json({
    ok: true,
  });
});

authRouter.get("/me", checkAuth, async (req, res) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, req.user!.id))
    .limit(1);

  /// token is valid but the user was deleted
  if (!user) {
    throw new AuthError();
  }

  return res.status(200).json({
    user: mapUser(user),
  });
});
