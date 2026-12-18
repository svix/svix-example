const PLAY_URL = "https://play.svix.com";
const PLAY_URL_IN = `${PLAY_URL}/in/`;

function generateToken(length: number): string {
  const base62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const array = new Uint8Array(length);
  window.crypto.getRandomValues(array);
  let token = "";
  for (let i = 0; i < array.length; i++) {
    token += base62[array[i] % base62.length];
  }
  return token;
}

export function generateSvixPlayRequestUrl(): string {
  return `${PLAY_URL_IN}${generateToken(27)}/`;
}

export function isSvixPlayUrl(url: string): boolean {
  return url.startsWith(PLAY_URL_IN);
}

export function getSvixPlayViewUrl(url: string): string | null {
  if (!url.startsWith(PLAY_URL_IN)) {
    return null;
  }
  const token = /^[a-zA-Z0-9_]+/.exec(url.slice(PLAY_URL_IN.length))?.[0];
  return token ? `${PLAY_URL}/view/${token}/` : null;
}
