// Screen space keeps hit targets separate even when the time scale changes.
export function clusters(items: any[], at: (d: string) => number) {
  const groups: any[][] = [];
  for (const item of [...items].sort(
    (a, b) => at(a.date) - at(b.date) || a.type - b.type,
  )) {
    const last = groups.at(-1);
    if (last && at(item.date) - at(last.at(-1).date) < 42) last.push(item);
    else groups.push([item]);
  }
  return groups;
}
