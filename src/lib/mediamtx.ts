const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

export const mediaBaseUrl =
  trimTrailingSlash(import.meta.env.VITE_MEDIAMTX_BASE_URL ?? 'http://localhost:8889');

export const buildEmbedUrl = (path: string, options?: { muted?: boolean }) => {
  const params = new URLSearchParams({
    controls: 'false',
    autoplay: 'true',
    playsInline: 'true',
    muted: String(options?.muted ?? true),
  });

  return `${mediaBaseUrl}/${path}?${params.toString()}`;
};
