import { expect, it, vi } from "vite-plus/test";
import { watchInterruptSignals } from "./signals.ts";

it.each([
  ["SIGINT", "SIGTERM"],
  ["SIGTERM", "SIGINT"],
] as const)("records %s and exits on a second signal", (first, second) => {
  const firstBefore = process.listeners(first);
  const secondBefore = process.listeners(second);
  const onFirst = vi.fn();
  const exited = new Error("process.exit");
  const exit = vi.spyOn(process, "exit").mockImplementation(() => {
    throw exited;
  });
  const watch = watchInterruptSignals(onFirst);

  try {
    const addedFirst = process.listeners(first).find((listener) => !firstBefore.includes(listener));
    const addedSecond = process
      .listeners(second)
      .find((listener) => !secondBefore.includes(listener));

    expect(watch.signal()).toBeNull();
    addedFirst?.(first);
    expect(watch.signal()).toBe(first);
    expect(onFirst).toHaveBeenCalledExactlyOnceWith(first);
    expect(exit).not.toHaveBeenCalled();

    expect(() => addedSecond?.(second)).toThrow(exited);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
    expect(onFirst).toHaveBeenCalledExactlyOnceWith(first);
    expect(watch.signal()).toBe(first);
  } finally {
    watch.stop();
    exit.mockRestore();
  }
  expect(process.listeners(first)).toEqual(firstBefore);
  expect(process.listeners(second)).toEqual(secondBefore);
});
