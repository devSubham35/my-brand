export function withoutDrawerParams(href: string, ...keys: string[]) {
  const url = new URL(href);
  for (const key of keys) url.searchParams.delete(key);
  return url.href;
}
