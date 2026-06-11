export function getGoogleClientId(): string | undefined {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId || clientId === "YOUR_GOOGLE_CLIENT_ID") {
    return undefined;
  }
  return clientId;
}

export function isGoogleAuthEnabled(): boolean {
  return Boolean(getGoogleClientId());
}
