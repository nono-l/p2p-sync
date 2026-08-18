export function defaultIceServers(): RTCIceServer[] {
  let urls: string[] | undefined;
  try {
    const raw = (
      import.meta as { env?: { VITE_STUN_URLS?: string } }
    ).env?.VITE_STUN_URLS;
    urls = raw
      ?.split(",")
      .map((u) => u.trim())
      .filter(Boolean);
  } catch {
    /* non-Vite host */
  }
  return [
    {
      urls: urls?.length
        ? urls
        : ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"],
    },
  ];
}
