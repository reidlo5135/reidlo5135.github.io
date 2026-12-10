/** Shared date policy: elapsed calendar days, end date excluded; no inclusive month counting.
 * Display months use the mean Gregorian month (365.2425 / 12 days), rounded down.
 * Sum days before converting the total; rounding each employer first loses partial months.
 */
export const CAREER_DATES = {
    mxon: { start: "2026-02-23", end: undefined },
    mn: { start: "2025-07-14", end: "2026-01-31" },
    wavem: { start: "2023-02-16", end: "2025-07-01" },
} as const;
export function dateInSeoul(date: Date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
export function validDay(day: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) throw new Error(`Invalid snapshot date: ${day} (YYYY-MM-DD)`);
    return day;
}
export function elapsedDays(start: string, end: string): number {
    return Math.max(0, (Date.parse(validDay(end)) - Date.parse(validDay(start))) / 86400000);
}
export const monthsFromDays = (days: number): number => Math.floor(days * 12 / 365.2425);
export function totalCareerDays(asOf: string): number {
    validDay(asOf);
    return Object.values(CAREER_DATES).reduce((total, job) => total + elapsedDays(job.start, job.end === undefined || job.end > asOf ? asOf : job.end), 0);
}
/** Fixed for each PDF build. Web callers use dateInSeoul() and refresh in the browser. */
export function snapshotDay(): string {
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
    return validDay(env.PORTFOLIO_AS_OF || env.RESUME_AS_OF || dateInSeoul());
}
