export async function request(action: string, params: object = {}) {
  const response = await fetch("/api/hueman", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("Hueman API unavailable");
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
