import aliases from './aliases.json';

export function normalizeCompanyName(name: string): string {
  // Convert to lowercase and trim
  let clean = name.toLowerCase().trim();

  // Strip punctuation except spaces and hyphens
  clean = clean.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, " ");
  // Double spaces to single spaces
  clean = clean.replace(/\s+/g, " ").trim();

  // Suffixes to remove from the end of the name
  const suffixes = [
    "pvt ltd", "pvt", "ltd", "inc", "llc", "corp", "co", "corporation",
    "technologies", "technology", "internet", "web services", "bpo", 
    "limited", "services", "com"
  ];

  // We split the name into words and remove these suffix terms if they appear at the end
  const words = clean.split(" ");
  let changed = true;
  while (changed && words.length > 1) {
    const lastWord = words[words.length - 1];
    if (suffixes.includes(lastWord)) {
      words.pop();
    } else {
      changed = false;
    }
  }
  clean = words.join(" ").trim();

  // Check alias lookup
  if (aliases[clean as keyof typeof aliases]) {
    return aliases[clean as keyof typeof aliases];
  }

  return clean;
}

export function getSlug(normalizedName: string): string {
  return normalizedName.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}
