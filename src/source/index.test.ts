import { expect, it } from "vite-plus/test";
import { classifySource } from "./index.ts";

it.each([
  ["https://example.test/team/demo.git///?ref=main#tip", "https", "demo"],
  ["HTTPS://example.test/demo", "https", "demo"],
  ["https://example.test/hello%20world%2Egit", "https", "hello world"],
  [`https://example.test/${"a".repeat(255)}`, "https", "a".repeat(255)],
  ["ssh://git@example.test:2222/team/d%C3%A9mo.git", "ssh", "démo"],
  ["ssh://example.test/demo.git", "ssh", "demo"],
  ["git@example.test:team/demo.git", "ssh", "demo"],
  ["example.test:demo%20name.git///", "ssh", "demo%20name"],
] as const)("classifies %s as %s and derives %s", (url, kind, name) => {
  expect(classifySource(url)).toEqual({ kind, url, name });
});

it.each([
  ["Team/demo_repo", "demo_repo"],
  ["Team-1/demo.repo.git", "demo.repo"],
])("accepts the GitHub shorthand %s", (repository, name) => {
  expect(classifySource(repository)).toEqual({ kind: "gh", repository, name });
});

it.each([
  { reason: "unsupported protocol", source: "http://example.test/demo.git" },
  { reason: "local file URL", source: "file:///tmp/demo.git" },
  { reason: "malformed URL", source: "https://[invalid]/demo.git" },
  { reason: "HTTPS username", source: "https://user@example.test/demo.git" },
  { reason: "HTTPS password", source: "https://:secret@example.test/demo.git" },
  { reason: "SSH password", source: "ssh://user:secret@example.test/demo.git" },
  { reason: "SSH URL without a host", source: "ssh:///demo.git" },
  { reason: "SSH shorthand without a path", source: "example.test:" },
  { reason: "SSH shorthand with whitespace", source: "example.test:a b.git" },
  { reason: "raw URL whitespace", source: "https://example.test/a b.git" },
  { reason: "local path", source: "/tmp/demo.git" },
  { reason: "too many GitHub segments", source: "team/sub/demo" },
  { reason: "dash-prefixed owner", source: "-team/demo" },
  { reason: "dot owner segment", source: "../demo" },
  { reason: "dot repository segment", source: "team/." },
  { reason: "empty last segment", source: "https://example.test/" },
  { reason: "empty name after suffix removal", source: "team/.git" },
  { reason: "unsafe dot name after suffix removal", source: "team/..git" },
  { reason: "unsafe parent name after suffix removal", source: "example.test:...git" },
  { reason: "encoded slash", source: "https://example.test/a%2Fb.git" },
  { reason: "encoded backslash", source: "https://example.test/a%5Cb.git" },
  { reason: "encoded NUL", source: "https://example.test/a%00b.git" },
  { reason: "encoded DEL", source: "https://example.test/a%7Fb.git" },
  { reason: "malformed escape", source: "https://example.test/demo%ZZ.git" },
  { reason: "name exceeds 255 UTF-8 bytes", source: `https://example.test/${"é".repeat(128)}` },
])("rejects $reason without echoing the source", ({ source }) => {
  expect(() => classifySource(source)).toThrow(
    expect.objectContaining({
      code: "INVALID_SOURCE",
      message: expect.not.stringContaining(source),
    }),
  );
});
