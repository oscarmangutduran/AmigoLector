import crypto from 'crypto';

export interface GoogleUserProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  givenName?: string;
  familyName?: string;
  picture?: string;
}

export type OAuthMode = 'popup' | 'redirect' | 'mobile';

export interface OAuthStatePayload {
  origin: string;
  mode: OAuthMode;
  mobileRedirect?: string;
  nonce: string;
  exp: number;
}

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutos

function getStateSecret(): string {
  return (
    process.env.JWT_SECRET?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    'amigolector-dev-secret-change-in-production'
  );
}

export function sanitizeClientOrigin(raw?: string): string {
  const allowedExtra = (process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (raw && typeof raw === 'string') {
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (
      /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/i.test(
        trimmed
      ) ||
      /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(trimmed) ||
      allowedExtra.includes(trimmed)
    ) {
      return trimmed;
    }
  }
  return allowedExtra[0] || 'http://localhost:8081';
}

export function sanitizeMobileRedirect(raw?: string): string {
  if (raw && /^(amigolector|exp|exps):\/\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]+$/i.test(raw.trim())) {
    return raw.trim();
  }
  return 'amigolector://auth/google';
}

export function createSignedOAuthState(input: {
  origin: string;
  mode: OAuthMode;
  mobileRedirect?: string;
}): string {
  const payload: OAuthStatePayload = {
    origin: sanitizeClientOrigin(input.origin),
    mode: input.mode,
    mobileRedirect: input.mode === 'mobile' ? sanitizeMobileRedirect(input.mobileRedirect) : undefined,
    nonce: crypto.randomBytes(12).toString('base64url'),
    exp: Date.now() + OAUTH_STATE_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getStateSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedOAuthState(raw?: string): OAuthStatePayload | null {
  if (!raw || !raw.includes('.')) return null;
  try {
    const [encoded, sig] = raw.split('.');
    if (!encoded || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', getStateSecret())
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OAuthStatePayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    const mode: OAuthMode =
      parsed.mode === 'redirect' || parsed.mode === 'mobile' ? parsed.mode : 'popup';
    return {
      origin: sanitizeClientOrigin(parsed.origin),
      mode,
      mobileRedirect: mode === 'mobile' ? sanitizeMobileRedirect(parsed.mobileRedirect) : undefined,
      nonce: String(parsed.nonce || ''),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function getGoogleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() || '';
}

export function isGoogleClientIdConfigured(): boolean {
  return Boolean(getGoogleClientId());
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(getGoogleClientId() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function getGoogleRedirectUri(): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) return configured;
  const vercelProdHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdHost) return `https://${vercelProdHost}/api/auth/google/callback`;
  return 'http://localhost:4000/api/auth/google/callback';
}

export function buildGoogleAuthUrl(state: string): string {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID no está configurado');
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getGoogleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCodeForProfile(code: string): Promise<GoogleUserProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET son obligatorios');
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getGoogleRedirectUri(),
      grant_type: 'authorization_code',
    }).toString(),
  });

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };

  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description || tokenData.error || 'No se pudo intercambiar el código de Google'
    );
  }

  return fetchGoogleProfileFromAccessToken(tokenData.access_token);
}

export async function fetchGoogleProfileFromAccessToken(
  accessToken: string,
  verifyAudience = false
): Promise<GoogleUserProfile> {
  if (verifyAudience) {
    const configuredClientId = getGoogleClientId();
    if (configuredClientId) {
      const infoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
      );
      const infoData = (await infoRes.json()) as {
        aud?: string;
        azp?: string;
        error_description?: string;
      };
      if (!infoRes.ok) {
        throw new Error(infoData.error_description || 'Token de acceso de Google inválido');
      }
      const tokenAudience = infoData.aud || infoData.azp;
      if (tokenAudience && tokenAudience !== configuredClientId) {
        throw new Error('El token de Google no pertenece a esta aplicación');
      }
    }
  }

  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = (await userRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    given_name?: string;
    family_name?: string;
    picture?: string;
    error?: string;
  };

  if (!userRes.ok || !data.email) {
    throw new Error('No se pudo obtener el perfil de usuario desde Google');
  }
  if (data.email_verified === false) {
    throw new Error('Tu cuenta de Google no tiene el correo verificado');
  }

  return {
    sub: data.sub || data.email,
    email: data.email.trim().toLowerCase(),
    emailVerified: true,
    name: data.name || data.given_name || data.email.split('@')[0],
    givenName: data.given_name,
    familyName: data.family_name,
    picture: data.picture,
  };
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleUserProfile> {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  const data = (await res.json()) as {
    sub?: string;
    aud?: string;
    email?: string;
    email_verified?: string | boolean;
    name?: string;
    given_name?: string;
    family_name?: string;
    picture?: string;
    error_description?: string;
  };

  if (!res.ok || !data.email) {
    throw new Error(data.error_description || 'Token de Google inválido');
  }

  const configuredClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (configuredClientId && data.aud && data.aud !== configuredClientId) {
    throw new Error('El token de Google no pertenece a esta aplicación');
  }

  const verified = data.email_verified === true || data.email_verified === 'true';
  if (!verified) {
    throw new Error('El correo de Google no está verificado');
  }

  return {
    sub: data.sub || data.email,
    email: data.email.trim().toLowerCase(),
    emailVerified: true,
    name: data.name || data.given_name || data.email.split('@')[0],
    givenName: data.given_name,
    familyName: data.family_name,
    picture: data.picture,
  };
}
