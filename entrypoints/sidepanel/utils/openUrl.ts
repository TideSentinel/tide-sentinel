export function openSafeUrl(url: string | undefined): void {
  if (!url) return;
  try {
    const { protocol } = new URL(url);
    if (protocol === 'http:' || protocol === 'https:') {
      window.open(url, '_blank');
    }
  } catch {
    // malformed URL — ignore silently
  }
}
