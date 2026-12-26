import type { Photo } from "./types";

export function filename(p: Photo, i: number) {
  const ext = p.storage_path.split(".").pop() || "";
  return (
    "hueman-" +
    String(i + 1).padStart(3, "0") +
    "." +
    (/^[a-z0-9]{1,8}$/i.test(ext) ? ext : "jpg")
  );
}
// Store the original bytes unchanged. Stream to disk on browsers that support it.
export async function archive(
  list: Photo[],
  urls: Record<string, string>,
  progress: (n: number) => void,
) {
  const picker = (
    window as Window & {
      showSaveFilePicker?: (options: {
        suggestedName: string;
      }) => Promise<FileSystemFileHandle>;
    }
  ).showSaveFilePicker;
  const stream = picker
    ? await (
        await picker.call(window, { suggestedName: "hueman-originals.zip" })
      ).createWritable()
    : null;
  const chunks: ArrayBuffer[] = [];
  let total = 0;
  try {
    const { Zip, ZipPassThrough } = await import("fflate");
    const zip = new Zip((error, data) => {
      if (error) throw error;
      chunks.push(data.slice().buffer as ArrayBuffer);
      total += data.length;
    });
    async function flush() {
      if (total >= 0xffffffff)
        throw Error("Select a smaller batch under 4 GiB.");
      if (stream)
        for (const chunk of chunks.splice(0)) await stream.write(chunk);
      else if (total > 420 * 1024 * 1024)
        throw Error("Select fewer photos at a time on this browser.");
    }
    for (const [i, p] of list.entries()) {
      const url = urls[p.storage_path];
      if (!url) throw Error("Missing original. Reopen the gallery.");
      const res = await fetch(url);
      if (!res.ok || !res.body)
        throw Error("Original unavailable. Refresh your gallery and retry.");
      const file = new ZipPassThrough(filename(p, i));
      zip.add(file);
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        file.push(value);
        await flush();
      }
      file.push(new Uint8Array(), true);
      await flush();
      progress(i + 1);
    }
    zip.end();
    await flush();
    if (stream) await stream.close();
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(chunks, { type: "application/zip" }),
      );
      a.download = "hueman-originals.zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }
  } catch (err) {
    await stream?.abort();
    throw err;
  }
}
