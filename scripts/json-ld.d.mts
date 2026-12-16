export declare const REQUIRED_TYPES: readonly string[]
export declare const PAGE_TYPES: readonly string[]
export declare function jsonLdBlocks(html: string): string[]
export declare function jsonLdProblems(
  html: string,
  options?: { siteUrl?: string },
): {
  nodes: number
  types: string[]
  problems: string[]
}
export declare function jsonLdDateModified(html: string): string | null
