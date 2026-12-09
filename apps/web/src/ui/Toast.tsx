import { useEffect } from "react";

interface Props {
  message: string;
  onDone(): void;
  /** A button next to the message, e.g. "Undo". */
  action?: { label: string; run(): void } | undefined;
}

export function Toast({ message, onDone, action }: Props) {
  useEffect(() => {
    const t = setTimeout(onDone, 4000);
    return () => clearTimeout(t);
  }, [message, onDone]);
  return (
    <div className="toast" role="status">
      {message}
      {action && (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            action.run();
            onDone();
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
