export function load(key, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(`tandem:v1:${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(`tandem:v1:${key}`, JSON.stringify(value));
  } catch {
    /* The current session remains usable when storage is disabled. */
  }
}
export function downloadJson(filename, value) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function copyText(text) {
  await navigator.clipboard.writeText(text);
}
