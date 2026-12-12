type HeaderSource = { get(name: string): string | null };

function clean(value: string | null | undefined) {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length > 80 || /\s/.test(trimmed)) return null;
  return trimmed;
}

/**
 * The client address as nginx saw it.
 *
 * nginx sets `X-Real-IP` to `$remote_addr`, replacing anything the client sent.
 * `X-Forwarded-For` is only a fallback, and only its last entry counts: nginx
 * appends the real address at the end, while every earlier entry comes from the
 * client and can be forged.
 */
export function clientIpFrom(headers: HeaderSource): string | null {
  const real = clean(headers.get("x-real-ip"));
  if (real) return real;
  const forwarded = headers.get("x-forwarded-for")?.split(",");
  return clean(forwarded?.[forwarded.length - 1]);
}
