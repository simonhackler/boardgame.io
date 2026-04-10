/*
 * Copyright 2018 The boardgame.io Authors.
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

export type CookieOptions = {
  path?: string;
};

function escapeName(name: string): string {
  return name.replaceAll(/([$()*+.?[\\\]^{|}])/g, '\\$1');
}

export function loadCookie<T>(name: string): T | undefined {
  if (typeof document === 'undefined') return undefined;

  const pattern = new RegExp(`(?:^|; )${escapeName(name)}=([^;]*)`);
  const match = document.cookie.match(pattern);
  if (!match) return undefined;

  try {
    return JSON.parse(decodeURIComponent(match[1])) as T;
  } catch {
    return undefined;
  }
}

export function saveCookie(
  name: string,
  value: unknown,
  options: CookieOptions = {}
): void {
  if (typeof document === 'undefined') return;

  const path = options.path || '/';
  document.cookie = `${name}=${encodeURIComponent(
    JSON.stringify(value)
  )}; path=${path}`;
}

export function removeCookie(name: string, options: CookieOptions = {}): void {
  if (typeof document === 'undefined') return;

  const path = options.path || '/';
  document.cookie = `${name}=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}
