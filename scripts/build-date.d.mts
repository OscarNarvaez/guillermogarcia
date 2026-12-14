export declare const ISO_DATE: RegExp
export declare const BUILD_DATE_FILE: URL
export declare function lastCommitDate(cwd?: string): string | null
export interface BuildDateOptions {
  readonly env?: Record<string, string | undefined>
  readonly commitDate?: () => string | null
  readonly now?: () => Date
}
export declare function buildDate(options?: BuildDateOptions): string
export declare function saveBuildDate(date: string, file?: URL | string): Promise<void>
export declare function loadBuildDate(file?: URL | string): Promise<string>
