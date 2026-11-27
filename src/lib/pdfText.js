export function extractText(items) {
  let out = "",
    prev;
  for (const item of items) {
    if (typeof item.str !== "string") continue;
    if (prev?.hasEOL)
      out +=
        Math.abs(item.transform[5] - prev.transform[5]) >
        Math.max(prev.height, 1) * 1.75
          ? "\n\n"
          : "\n";
    else if (
      prev &&
      !/\s$/u.test(out) &&
      !/^\s/u.test(item.str) &&
      item.transform[4] > prev.transform[4] + prev.width + 0.8
    )
      out += " ";
    out += item.str;
    prev = item;
  }
  return out.trim();
}
