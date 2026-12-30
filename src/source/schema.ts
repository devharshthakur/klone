import {
  anyOf,
  charIn,
  createRegExp,
  exactly,
  maybe,
  not,
  oneOrMore,
  whitespace,
  wordChar,
} from "magic-regexp";
import { z } from "zod";
import { hasControlCharacter } from "./util.ts";

export const INVALID_SOURCE_MESSAGE =
  "Source must be an https:// or ssh:// URL, SSH shorthand ([user@]host:path), or OWNER/REPO repository that ends in a safe folder name.";

const HTTPS_URL_ERROR = "Source must be an https:// URL.";
const SSH_URL_ERROR = "Source must be an SSH URL.";
const GH_REPOSITORY_ERROR = "Source must be an OWNER/REPO repository.";

const HAS_WHITESPACE = createRegExp(whitespace);
const HTTPS_PROTOCOL = createRegExp(exactly("https"));

export const HttpsUrlSchema = z
  .url({ protocol: HTTPS_PROTOCOL })
  .refine((value) => !HAS_WHITESPACE.test(value), { error: HTTPS_URL_ERROR })
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.username === "" && url.password === "";
      } catch {
        return false;
      }
    },
    { error: HTTPS_URL_ERROR },
  );

const SSH_PROTOCOL = createRegExp(exactly("ssh"));

const SshUrlSchema = z
  .url({ protocol: SSH_PROTOCOL })
  .refine((value) => !HAS_WHITESPACE.test(value), { error: SSH_URL_ERROR })
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.hostname !== "" && url.password === "";
      } catch {
        return false;
      }
    },
    { error: SSH_URL_ERROR },
  );

const SCP_LIKE_SOURCE = exactly(
  maybe(oneOrMore(anyOf(wordChar, charIn(".-"))).and(exactly("@"))),
  oneOrMore(anyOf(wordChar, charIn(".-"))),
  exactly(":"),
  oneOrMore(not.whitespace),
)
  .at.lineStart()
  .at.lineEnd();

const SCP_LIKE = createRegExp(SCP_LIKE_SOURCE);

const ScpLikeSchema = z.string().refine((value) => SCP_LIKE.test(value) && !value.includes("://"), {
  error: SSH_URL_ERROR,
});

export const SshSourceSchema = z.union([SshUrlSchema, ScpLikeSchema]);

const REPO_SEGMENT = oneOrMore(anyOf(wordChar, charIn("._-")));

const GH_REPOSITORY = createRegExp(
  REPO_SEGMENT.and(exactly("/")).and(REPO_SEGMENT).at.lineStart().at.lineEnd(),
);

export const GhRepositorySchema = z
  .string()
  .refine(
    (value) =>
      GH_REPOSITORY.test(value) &&
      !value.startsWith("-") &&
      value.split("/").every((segment) => segment !== "." && segment !== ".."),
    { error: GH_REPOSITORY_ERROR },
  );

export const RepoNameSchema = z
  .string()
  .refine(
    (name) =>
      name !== "" &&
      name !== "." &&
      name !== ".." &&
      !name.includes("/") &&
      !name.includes("\\") &&
      !hasControlCharacter(name) &&
      Buffer.byteLength(name, "utf8") <= 255,
    { error: INVALID_SOURCE_MESSAGE },
  );

export type Source =
  | { kind: "https"; url: string; name: string }
  | { kind: "ssh"; url: string; name: string }
  | { kind: "gh"; repository: string; name: string };
