const PLAY_URL = "https://play.svix.com";
const PLAY_URL_IN = `${PLAY_URL}/in/`;

function generateToken(length: number): string {
  const base62 =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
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
  const match = url.match(new RegExp(`${PLAY_URL_IN}([a-zA-Z0-9_]+)`));
  return match ? `${PLAY_URL}/view/${match[1]}/` : null;
}
