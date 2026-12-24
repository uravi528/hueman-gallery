export const originalOrigin = "https://hueman-gallery.vercel.app";
export const graduation = "himanee-graduation-nntigj";
export const originalShowcase = originalOrigin + "/p/" + graduation;

// Never forward a private link or access code to an arbitrary host.
export function clientDestination(input: string) {
  const value = input.trim();
  const path = /^[a-zA-Z0-9_-]+$/.test(value) ? "/g/" + value : value;
  try {
    const url = new URL(path, window.location.origin);
    if (
      ![originalOrigin, window.location.origin].includes(url.origin) ||
      url.username ||
      url.password ||
      !/^\/g\/[a-zA-Z0-9_-]{1,300}\/?$/.test(url.pathname)
    )
      return null;
    return url.origin + url.pathname.replace(/\/$/, "");
  } catch {
    return null;
  }
}
