import { useState } from "react";
import { request } from "../lib/api";
import type { Gallery } from "../lib/types";

export function draft(g: Gallery) {
  return (
    g.thank_you ??
    "Thank you for letting us be there, cameras in hand. We hope you find something here you didn’t notice in the moment. Keep these close, and come back to them often."
  );
}
function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Letter({ gallery: g }: { gallery: Gallery }) {
  const text = draft(g);
  const greeting = g.client_name
    ? "Dear " + g.client_name + ","
    : "A little note for you,";
  const signature = "Hetu & Uravi";
  const [error, show] = useState("");
  async function download() {
    try {
      await document.fonts.load("48px Georgia");
      const canvas = document.createElement("canvas");
      canvas.width = 1440;
      const ctx = canvas.getContext("2d")!;
      const font = "48px Georgia, serif";
      ctx.font = font;
      const lines: string[] = [];
      for (const para of [greeting, "", ...text.split("\n"), "", signature]) {
        let line = "";
        for (const word of para.split(/(\s+)/)) {
          if (ctx.measureText(line + word).width > 1160) {
            lines.push(line);
            line = "";
          }
          for (const ch of word) {
            if (ctx.measureText(line + ch).width > 1160) {
              lines.push(line);
              line = "";
            }
            line += ch;
          }
        }
        lines.push(line);
      }
      canvas.height = Math.max(1500, 530 + lines.length * 72);
      ctx.fillStyle = "#F5F1E8";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#30241E";
      ctx.font = "900 58px DM Sans";
      ctx.fillText("hu", 130, 145);
      const x = 130 + ctx.measureText("hu").width;
      ctx.fillStyle = "#758b46";
      ctx.fillText("e", x, 145);
      ctx.fillStyle = "#30241E";
      ctx.fillText("man.", x + ctx.measureText("e").width, 145);

      ctx.font = font;
      lines.forEach((line, i) => {
        ctx.fillStyle = i === lines.length - 1 ? "#752D29" : "#30241E";
        ctx.fillText(line, 130, 300 + i * 72);
      });
      ctx.font = "30px Georgia";
      ctx.fillText(
        [g.title, g.shoot_date].filter(Boolean).join("   /   "),
        130,
        canvas.height - 110,
        1160,
      );
      canvas.toBlob((blob) => {
        if (blob) save(blob, "hueman-letter.png");
        else show("Could not save the letter. Please try printing it instead.");
      });
    } catch {
      show("Could not save this letter. Please try again.");
    }
  }
  if (!text.trim()) return null;
  return (
    <details name="album" className="letter">
      <summary>A letter from {signature}</summary>
      <div>
        <p>{greeting}</p>
        <p>{text}</p>
        <p>{signature}</p>
      </div>
      <button className="btn" onClick={download}>
        Download letter
      </button>
      <span role="status">{error}</span>
    </details>
  );
}

export function Feedback({ slug, code }: { slug: string; code: string }) {
  const [status, show] = useState("");
  const [busy, wait] = useState(false);
  return (
    <details name="album" className="reply">
      <summary>Leave us a note</summary>
      <form
        className="paper"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const testimonial = String(data.get("testimonial")).trim();
          const feedback = String(data.get("feedback")).trim();
          if (!feedback && !testimonial)
            return show("Write a note or a testimonial first.");
          if (testimonial && !data.has("consent"))
            return show(
              "Give permission for the quote or move it to your private note.",
            );
          wait(true);
          try {
            const response = await request("feedback", {
              slug,
              code,
              feedback,
              testimonial,
              consent: !!testimonial && data.has("consent"),
            });
            if (!response.ok)
              throw Error(
                "Please reopen your gallery and enter the current code.",
              );
            form.reset();
            show("Thank you. Your note reached us.");
          } catch (err) {
            show(String(err));
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Private feedback
          <textarea
            name="feedback"
            placeholder="What would you like us to know?"
            maxLength={3000}
          />
        </label>
        <label>
          Optional public testimonial
          <textarea name="testimonial" maxLength={800} />
        </label>
        <label>
          <input type="checkbox" name="consent" /> Hueman may publish my
          testimonial anonymously. My private feedback stays private.
        </label>
        <button className="btn solid" disabled={busy}>
          Send note
        </button>
        <p role="status">{status}</p>
      </form>
    </details>
  );
}
