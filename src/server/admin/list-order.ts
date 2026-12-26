// Only fixed SQL expressions can enter ORDER BY. User values select a key and direction.
export function sortPrefix(columns: Record<string, string>, sort: unknown) {
  if (typeof sort !== "string") return "";
  const key = sort.replace(/^-/, "");
  if (!Object.hasOwn(columns, key)) return "";
  return columns[key] + (sort.startsWith("-") ? " DESC, " : " ASC, ");
}
