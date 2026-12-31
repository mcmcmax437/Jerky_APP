import { packCutout } from "@/features/catalog/packshots";

/** Pack picture. The built-in renders stand free on the lit wall; photos uploaded in the admin fill the same box. */
export function PackPhoto({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  const cutout = packCutout(src);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cutout ?? src} alt={alt} width={810} height={1170} className={`${cutout ? "pack-shadow object-contain" : "rounded-xs object-cover"} ${className}`} />
  );
}
