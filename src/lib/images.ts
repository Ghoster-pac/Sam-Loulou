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

/** Image de secours quand un produit n'a pas encore de visuel. */
export const FALLBACK_IMAGE = "/icons/icon-512.png";

export function productImage(src: string | null | undefined): string {
  return imageSrc(src) || FALLBACK_IMAGE;
}
