// lib/nameAliases.ts
//
// Names a listing used to go by, or a short form of its current name.
//
// WHY THIS EXISTS (2026-12-22). The automatic linker matches a listing's exact
// display name. When Cursor became "Grok Build (formerly Cursor)", the plain
// word "Cursor" stopped linking on 67 listing pages the same minute. Vendors
// go on writing the old name in their own docs for months, so our text does
// too, and it should still reach the right page.
//
// An alias adds a LINK only. It never changes the words on the page.
//
// RULES
//   - Case-sensitive and whole-word, like every other name the linker matches.
//   - Add a line here in the same change as any listing rename.
//   - Never add a word that is ordinary English when capitalised at the start
//     of a sentence ("Motion", "Make"): it would link in the wrong places.
const NAME_ALIASES: Record<string, string> = {
  'Cursor': 'cursor',
  'Grok Build': 'cursor',
  'Cursor Cloud Agent': 'cursor-background-agent',
  'Cursor Cloud Agents': 'cursor-background-agent',
  'Grok Build Cloud Agents': 'cursor-background-agent',
  'Windsurf': 'windsurf',
  'Coda': 'coda-ai',
  'Superhuman Docs': 'coda-ai',
  'OpenJobs AI': 'openjobs-ai',
  'Metix AI': 'openjobs-ai',
  'JetBrains AI Assistant': 'jetbrains-air',
}

/**
 * Adds the aliases to a name -> slug map, in place, and returns it.
 *
 * Only for a slug the map already holds. That keeps every rule the caller
 * applied when building it: an inactive listing, or the page's own listing,
 * is not in the map, so its old name does not link either.
 */
export function addNameAliases(agentNameMap: Record<string, string>): Record<string, string> {
  const present = new Set<string>(Object.values(agentNameMap))
  for (const [alias, slug] of Object.entries(NAME_ALIASES)) {
    if (present.has(slug) && !(alias in agentNameMap)) agentNameMap[alias] = slug
  }
  return agentNameMap
}
