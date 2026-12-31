/** Pack picture. The built-in renders melt into the dark page; photos uploaded in the admin keep their edges. */
export function PackPhoto({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  const render = src.startsWith("/catalog/") && !src.startsWith("/catalog/uploads/");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={1024} height={1024} className={`object-cover ${render ? "pack-fade" : "rounded-lg"} ${className}`} />
  );
}
