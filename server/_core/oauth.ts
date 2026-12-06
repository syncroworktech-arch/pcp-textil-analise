import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import axios from "axios";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const STATE_COOKIE = "g_oauth_state";
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

function getRequestProtocol(req: Request): string {
  const forwarded = req.headers["x-forwarded-proto"];
  if (forwarded) {
    const list = Array.isArray(forwarded) ? forwarded : forwarded.split(",");
    const first = list[0]?.trim().toLowerCase();
    if (first) return first;
  }
  return req.protocol;
}

/**
 * O redirect_uri precisa ser IDÊNTICO nas duas chamadas (authorize e token)
 * e estar cadastrado em "URIs de redirecionamento autorizados" no Google Cloud Console.
 * Defina GOOGLE_REDIRECT_URI para fixar o valor (recomendado em produção/proxy).
 */
function getRedirectUri(req: Request): string {
  const configured = process.env.GOOGLE_REDIRECT_URI;
  if (configured) return configured;
  return `${getRequestProtocol(req)}://${req.get("host")}/api/oauth/callback/google`;
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/google", (req: Request, res: Response) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      res.status(500).json({ error: "GOOGLE_CLIENT_ID nao configurado" });
      return;
    }

    const redirectUri = getRedirectUri(req);
    const state = `${Date.now().toString(36)}.${Math.random().toString(36).slice(2)}`;

    res.cookie(STATE_COOKIE, state, {
      ...getSessionCookieOptions(req),
      maxAge: STATE_MAX_AGE_MS,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      include_granted_scopes: "true",
      prompt: "select_account",
      state,
    });

    console.log("[OAuth] Redirecionando ao Google com redirect_uri:", redirectUri);
    res.redirect(302, `${GOOGLE_AUTH_URL}?${params.toString()}`);
  });

  app.get("/api/oauth/callback/google", async (req: Request, res: Response) => {
    const oauthError = getQueryParam(req, "error");
    if (oauthError) {
      console.error("[OAuth] Google retornou erro:", oauthError);
      res.status(400).json({ error: oauthError });
      return;
    }

    const code = getQueryParam(req, "code");
    if (!code) {
      res.status(400).json({ error: "code is required" });
      return;
    }

    const state = getQueryParam(req, "state");
    const expectedState = req.headers.cookie
      ?.split(";")
      .map(part => part.trim())
      .find(part => part.startsWith(`${STATE_COOKIE}=`))
      ?.slice(STATE_COOKIE.length + 1);

    if (!state || !expectedState || state !== expectedState) {
      console.error("[OAuth] State invalido", { state, expectedState });
      res.status(400).json({ error: "invalid state" });
      return;
    }
    res.clearCookie(STATE_COOKIE, { path: "/" });

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      res.status(500).json({ error: "Credenciais Google nao configuradas" });
      return;
    }

    try {
      const { data: token } = await axios.post<{ access_token: string }>(
        GOOGLE_TOKEN_URL,
        new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: getRedirectUri(req),
          grant_type: "authorization_code",
        }).toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const { data: profile } = await axios.get<{
        sub?: string;
        name?: string;
        email?: string;
      }>(GOOGLE_USERINFO_URL, {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });

      if (!profile.sub) {
        res.status(400).json({ error: "sub missing from Google user info" });
        return;
      }

      const openId = `google:${profile.sub}`;
      const name = profile.name || profile.email || "Usuario Google";

      await db.upsertUser({
        openId,
        name,
        email: profile.email ?? null,
        loginMethod: "google",
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(openId, {
        name,
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.redirect(302, "/");
    } catch (error) {
      const detail = axios.isAxiosError(error) ? error.response?.data : error;
      console.error("[OAuth] Callback failed", detail);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
