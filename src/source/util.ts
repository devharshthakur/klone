import { charIn, createRegExp, oneOrMore } from "magic-regexp";

const TRAILING_SLASHES = createRegExp(oneOrMore(charIn("/")).at.lineEnd());

/** Returns true if the string contains an ASCII control character (0–31 or 127). */
export function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 32 || code === 127) {
      return true;
    }
  }
  return false;
}

/** Returns the final path segment after stripping trailing slashes. */
export function lastSegment(pathPart: string): string {
  const trimmed = pathPart.replace(TRAILING_SLASHES, "");
  return trimmed.slice(trimmed.lastIndexOf("/") + 1);
}
