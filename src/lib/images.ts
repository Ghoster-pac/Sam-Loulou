/**
 * Les images du catalogue local contiennent des espaces et doivent être
 * encodées. Les images issues de Medusa sont déjà des URLs absolues encodées :
 * il ne faut surtout pas les ré-encoder (sinon `%20` devient `%2520`).
 */
export function imageSrc(src: string | null | undefined): string {
  const value = src || "";
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return encodeURI(value);
}
