import type { BandwidthByCategory, BandwidthDay } from './api';

export type BandwidthDirection = 'out' | 'in';

/** Categories in display order. The position also fixes each one's chart color. */
export const BANDWIDTH_CATEGORIES = ['imap', 'smtp', 'federation', 'web'] as const;

const DAY_MS = 86_400_000;

/** Known categories first, then any that a newer server adds. */
export function bandwidthCategories(byCategory: BandwidthByCategory): string[] {
    const known: readonly string[] = BANDWIDTH_CATEGORIES;
    return [...known, ...Object.keys(byCategory).filter((name) => !known.includes(name))];
}

export function categoryBytes(
    byCategory: BandwidthByCategory,
    name: string,
    direction: BandwidthDirection,
): number {
    const bytes = byCategory[name];
    return (direction === 'out' ? bytes?.bytes_out : bytes?.bytes_in) ?? 0;
}

/** Every UTC day from `since`, with zeros for the days the server leaves out. */
export function fillBandwidthDays(
    days: BandwidthDay[],
    since: string,
    count: number,
): BandwidthDay[] {
    const start = Date.parse(`${since}T00:00:00Z`);
    if (Number.isNaN(start)) return days;
    const byDay = new Map(days.map((entry) => [entry.day, entry]));
    return Array.from({ length: count }, (_, i) => {
        const day = new Date(start + i * DAY_MS).toISOString().slice(0, 10);
        return byDay.get(day) ?? { day, bytes_in: 0, bytes_out: 0, by_category: {} };
    });
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];

/** Round axis values from 0 to at least `max`, in one binary unit. */
export function byteTicks(max: number): { value: number; label: string }[] {
    let unit = 0;
    let scaled = Math.max(max, 1);
    while (scaled >= 1024 && unit < UNITS.length - 1) {
        scaled /= 1024;
        unit += 1;
    }
    const steps = unit === 0 ? STEPS.filter((step) => step >= 1) : STEPS;
    const step = steps.find((s) => scaled / s <= 4) ?? steps[steps.length - 1];
    const count = Math.ceil(scaled / step);
    return Array.from({ length: count + 1 }, (_, i) => ({
        value: i * step * 1024 ** unit,
        label: i === 0 ? '0' : `${i * step} ${UNITS[unit]}`,
    }));
}

/** A server date (`YYYY-MM-DD` or `YYYY-MM`) in the UI language. Server periods are UTC. */
export function formatBandwidthDate(
    date: string,
    locale: string,
    options: Intl.DateTimeFormatOptions,
): string {
    const time = Date.parse(date.length === 7 ? `${date}-01T00:00:00Z` : `${date}T00:00:00Z`);
    if (Number.isNaN(time)) return date;
    // Keep Gregorian dates in every language: the totals cover Gregorian months.
    return new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, {
        ...options,
        timeZone: 'UTC',
    }).format(time);
}

/** Keeps the order of text such as "1.5 GB" inside right-to-left text. */
export function isolateLtr(text: string): string {
    return `\u2066${text}\u2069`;
}
