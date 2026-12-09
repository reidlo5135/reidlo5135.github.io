// A line of the résumé with its stressed words (RESUME.emphasis) in bold.

/** A run of a line: plain, or one of the stressed words. */
export interface Piece {
    readonly text: string;
    readonly strong: boolean;
}

const escape = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The line cut into runs, the longest stressed words first (so "ROS 2 Humble" wins over "ROS 2"). */
export function marked(text: string, words: readonly string[]): Piece[] {
    if (words.length === 0) return [{ text, strong: false }];
    const longest: string[] = [...words].sort((a: string, b: string): number => b.length - a.length);
    const stress: RegExp = new RegExp(`(${longest.map(escape).join("|")})`, "g");
    return text
        .split(stress)
        .filter((part: string): boolean => part !== "")
        .map((part: string): Piece => ({ text: part, strong: words.includes(part) }));
}
