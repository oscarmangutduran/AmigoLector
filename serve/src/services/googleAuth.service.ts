export interface GoogleUserProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  givenName?: string;
  familyName?: string;
  picture?: string;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function getGoogleRedirectUri(): string {
  return (
    process.env.GOOGLE_REDIRECT_URI?.trim() || 'http://localhost:4000/api/auth/google/callback'
  );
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
  accessToken: string
): Promise<GoogleUserProfile> {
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
