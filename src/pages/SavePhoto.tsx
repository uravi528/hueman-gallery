import { useEffect, useRef, useState } from "react";

export function SavePhoto({
  url,
  name,
  close,
}: {
  url: string;
  name: string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, set] = useState<File>();
  const [status, say] = useState("Preparing your full-resolution photo…");
  const [busy, wait] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const controller = new AbortController();
    async function prepare() {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw Error();
        const blob = await res.blob();
        if (
          !blob.size ||
          (!blob.type.startsWith("image/") &&
            blob.type !== "application/octet-stream")
        )
          throw Error();
        if (controller.signal.aborted) return;
        set(new File([blob], name, { type: blob.type }));
        say(
          "Original ready. Download to Files or choose Save Image if your phone offers it.",
        );
      } catch {
        if (!controller.signal.aborted)
          say(
            "Couldn’t load the original. Refresh your gallery and try again.",
          );
      }
    }
    void prepare();
    return () => {
      controller.abort();
      el.close();
    };
  }, [url, name]);
  return (
    <dialog ref={dialog} className="save-print" onCancel={close}>
      <h2 className="serif">{name}</h2>
      <p role="status">{status}</p>
      {file && (
        <>
          {navigator.canShare?.({ files: [file] }) && (
            <button
              className="btn solid"
              disabled={busy}
              onClick={async () => {
                wait(true);
                try {
                  await navigator.share({ files: [file] });
                  say(
                    "Sent to your phone’s share menu. Check your chosen destination.",
                  );
                } catch (e) {
                  say(
                    e instanceof Error && e.name === "AbortError"
                      ? "Sharing cancelled."
                      : "Sharing unavailable. Try Download instead.",
                  );
                } finally {
                  wait(false);
                }
              }}
            >
              Save or share
            </button>
          )}
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(file);
              a.download = name;
              document.body.append(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(a.href), 60000);
              say(
                "Download requested. Check Downloads in your browser or Files app.",
              );
            }}
          >
            Download original
          </button>
        </>
      )}
      <button className="btn" onClick={close}>
        Done
      </button>
    </dialog>
  );
}
