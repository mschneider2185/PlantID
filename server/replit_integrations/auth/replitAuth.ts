import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { authStorage } from "./storage";

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

// Compute the canonical production host from REPLIT_DOMAINS
function getProductionHost(): string | undefined {
  const replitDomains = process.env.REPLIT_DOMAINS;
  if (!replitDomains) return undefined;
  
  const domains = replitDomains.split(",").map(d => d.trim());
  // Prefer .replit.app domain for production
  return domains.find(d => d.endsWith(".replit.app")) || domains[0];
}

const productionHost = getProductionHost();
const isProduction = process.env.NODE_ENV === "production";

console.log("[Auth Config] Production host:", productionHost || "not set");
console.log("[Auth Config] Is production:", isProduction);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  console.log("[Session Debug] Configuring session store with DATABASE_URL:", !!process.env.DATABASE_URL);
  console.log("[Session Debug] SESSION_SECRET exists:", !!process.env.SESSION_SECRET);
  console.log("[Session Debug] Cookie domain:", productionHost || "not set (using default)");
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: sessionTtl,
      // Set domain to production host so cookie works across the same origin
      ...(isProduction && productionHost && { domain: productionHost }),
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(claims: any) {
  await authStorage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  // Keep track of registered strategies
  const registeredStrategies = new Set<string>();

  // Helper function to ensure strategy exists for a domain
  const ensureStrategy = (domain: string) => {
    const strategyName = `replitauth:${domain}`;
    if (!registeredStrategies.has(strategyName)) {
      const strategy = new Strategy(
        {
          name: strategyName,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify
      );
      passport.use(strategy);
      registeredStrategies.add(strategyName);
    }
  };

  // Get the canonical host for auth - in production, always use the production host
  const getAuthHost = (req: any): string => {
    if (isProduction && productionHost) {
      return productionHost;
    }
    return req.hostname;
  };

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    const authHost = getAuthHost(req);
    
    // In production, redirect to production host if we're on a different host
    if (isProduction && productionHost && req.hostname !== productionHost) {
      console.log("[Auth Debug] Redirecting login from", req.hostname, "to", productionHost);
      return res.redirect(`https://${productionHost}/api/login`);
    }
    
    ensureStrategy(authHost);
    passport.authenticate(`replitauth:${authHost}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    const authHost = getAuthHost(req);
    
    // In production, redirect to production host if we're on a different host
    if (isProduction && productionHost && req.hostname !== productionHost) {
      // Preserve query parameters when redirecting
      const queryString = req.url.split('?')[1] || '';
      const redirectUrl = `https://${productionHost}/api/callback${queryString ? '?' + queryString : ''}`;
      console.log("[Auth Debug] Redirecting callback from", req.hostname, "to", productionHost);
      return res.redirect(redirectUrl);
    }
    
    ensureStrategy(authHost);
    passport.authenticate(`replitauth:${authHost}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    }, (err: any, user: any, info: any) => {
      if (err) {
        console.log("[Auth Debug] Callback error:", err);
        return next(err);
      }
      if (!user) {
        console.log("[Auth Debug] Callback - no user, info:", info);
        return res.redirect("/api/login");
      }
      req.logIn(user, (loginErr) => {
        if (loginErr) {
          console.log("[Auth Debug] Login error:", loginErr);
          return next(loginErr);
        }
        console.log("[Auth Debug] Login successful, user:", user?.claims?.sub);
        console.log("[Auth Debug] Session ID after login:", req.sessionID);
        console.log("[Auth Debug] Hostname:", req.hostname);
        
        // Explicitly save session to ensure it's persisted
        req.session.save((saveErr: any) => {
          if (saveErr) {
            console.log("[Auth Debug] Session save error:", saveErr);
            return next(saveErr);
          }
          console.log("[Auth Debug] Session saved successfully");
          return res.redirect("/");
        });
      });
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    const logoutHost = isProduction && productionHost ? productionHost : req.hostname;
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `https://${logoutHost}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;
  
  // Debug logging to diagnose session issues
  console.log("[Auth Debug] Request hostname:", req.hostname);
  console.log("[Auth Debug] Session ID:", req.sessionID);
  console.log("[Auth Debug] isAuthenticated:", req.isAuthenticated());
  console.log("[Auth Debug] User exists:", !!user);
  console.log("[Auth Debug] User claims.sub:", user?.claims?.sub);
  console.log("[Auth Debug] User expires_at:", user?.expires_at);

  if (!req.isAuthenticated() || !user.expires_at) {
    console.log("[Auth Debug] Failing auth check - isAuthenticated:", req.isAuthenticated(), "expires_at:", user?.expires_at);
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};
