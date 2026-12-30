export interface SignalWatch {
  signal: () => NodeJS.Signals | null;
  stop: () => void;
}

/** Listens for SIGINT/SIGTERM to run `onFirstSignal` once and exits immediately on a second signal. */
export function watchInterruptSignals(
  onFirstSignal: (signal: NodeJS.Signals) => void,
): SignalWatch {
  let received: NodeJS.Signals | null = null;

  const handle = (signal: NodeJS.Signals): void => {
    if (received !== null) {
      process.exit(1);
    }
    received = signal;
    onFirstSignal(signal);
  };
  const onSigint = (): void => handle("SIGINT");
  const onSigterm = (): void => handle("SIGTERM");

  process.on("SIGINT", onSigint);
  process.on("SIGTERM", onSigterm);

  return {
    signal: () => received,
    stop: () => {
      process.off("SIGINT", onSigint);
      process.off("SIGTERM", onSigterm);
    },
  };
}
