import { useState } from "react";

export function SecretField({
  label,
  value,
  change,
  minimum = 1,
  auto = "current-password",
  required = true,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  minimum?: number;
  auto?: string;
  required?: boolean;
}) {
  const [visible, toggle] = useState(false);
  return (
    <div className="secret-field">
      <label>
        {label}
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => change(e.target.value)}
          autoComplete={auto}
          minLength={minimum}
          required={required}
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      <button
        type="button"
        aria-label={(visible ? "Hide " : "Show ") + label}
        onClick={() => toggle(!visible)}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
export function codeError(value: string) {
  return (
    value.trim().length < 8 ||
    new TextEncoder().encode(value.trim().toLowerCase()).length > 72
  );
}
export function CodeControl({
  locked,
  save,
}: {
  locked: boolean;
  save: (code: string) => Promise<boolean>;
}) {
  const [value, set] = useState("");
  const [busy, wait] = useState(false);
  const [message, show] = useState("");
  async function submit(code: string) {
    wait(true);
    const ok = await save(code);
    wait(false);
    if (ok) {
      set("");
      show(
        code
          ? "Code saved. Send it separately from the link."
          : "Code removed. Anyone with the private link can enter.",
      );
    } else show("Could not change access. Try again.");
  }
  return (
    <form
      className="code-control"
      onSubmit={(e) => {
        e.preventDefault();
        if (codeError(value))
          return show("Use at least 8 characters and at most 72 bytes.");
        void submit(value.trim());
      }}
    >
      <strong>
        {locked
          ? "Protected by a code"
          : "Anyone with the private link can enter"}
      </strong>
      <p>
        Clients open their private link first. Save the code somewhere safe. You
        can replace it later, but you can’t view it again.
      </p>
      <SecretField
        label={locked ? "New access code" : "Access code"}
        value={value}
        change={(v) => {
          set(v);
          show("");
        }}
        minimum={8}
        auto="new-password"
      />
      <button
        type="button"
        disabled={busy}
        className="btn"
        onClick={() => {
          set(crypto.randomUUID().replace(/-/g, "").slice(0, 16));
          show("Copy this new code before saving.");
        }}
      >
        Generate code
      </button>
      {value && (
        <button
          type="button"
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value.trim());
              show("Code copied. Save to activate it.");
            } catch {
              show("Use Show and copy the code manually.");
            }
          }}
        >
          Copy code
        </button>
      )}
      <button disabled={busy} className="btn solid">
        {locked ? "Replace code" : "Set code"}
      </button>
      {locked && (
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Allow anyone with the private link to enter without a code?",
              )
            )
              void submit("");
          }}
        >
          Remove code
        </button>
      )}
      <p role="status">{message}</p>
    </form>
  );
}
