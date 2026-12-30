import { KlnError } from "#error/index.ts";
import {
  GhRepositorySchema,
  INVALID_SOURCE_MESSAGE,
  HttpsUrlSchema,
  RepoNameSchema,
  SshSourceSchema,
  type Source,
} from "./schema.ts";
import { lastSegment } from "./util.ts";

export type { Source } from "./schema.ts";

/** Extracts and validates the repo folder name (decoding URI and stripping `.git` when needed). */
function repoName(rawSegment: string, decode: boolean): string | null {
  let segment = rawSegment;
  if (decode) {
    try {
      segment = decodeURIComponent(segment);
    } catch {
      return null;
    }
  }

  const name = segment.endsWith(".git") ? segment.slice(0, -4) : segment;
  const parsed = RepoNameSchema.safeParse(name);
  return parsed.success ? parsed.data : null;
}

/** Validates an `https://` or `ssh://` URL and builds a `Source` from its last path segment. */
function urlSource(source: string, kind: "https" | "ssh"): Source | null {
  const valid =
    kind === "https"
      ? HttpsUrlSchema.safeParse(source).success
      : SshSourceSchema.safeParse(source).success;
  if (!valid) {
    return null;
  }

  const name = repoName(lastSegment(new URL(source).pathname), true);
  return name === null ? null : { kind, url: source, name };
}

function parseSource(source: string): Source | null {
  const lowerSource = source.toLowerCase();
  if (lowerSource.startsWith("https://")) {
    return urlSource(source, "https");
  }
  if (lowerSource.startsWith("ssh://")) {
    return urlSource(source, "ssh");
  }
  if (source.includes("://")) {
    return null;
  }

  const colonIndex = source.indexOf(":");
  const slashIndex = source.indexOf("/");
  if (colonIndex !== -1 && (slashIndex === -1 || colonIndex < slashIndex)) {
    if (!SshSourceSchema.safeParse(source).success) {
      return null;
    }
    const path = source.slice(colonIndex + 1);
    const name = repoName(lastSegment(path), false);
    return name === null ? null : { kind: "ssh", url: source, name };
  }

  if (!GhRepositorySchema.safeParse(source).success) {
    return null;
  }
  const name = repoName(lastSegment(source), false);
  return name === null ? null : { kind: "gh", repository: source, name };
}

export function classifySource(source: string): Source {
  const parsed = parseSource(source);
  if (parsed === null) {
    throw new KlnError("INVALID_SOURCE", INVALID_SOURCE_MESSAGE);
  }
  return parsed;
}
