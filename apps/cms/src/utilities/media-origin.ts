// In a standalone container the request origin can be the bind address
// (0.0.0.0:3000), which browsers and the Web image optimizer cannot use.
export const getMediaOrigin = (requestOrigin: string): string => {
  const configured = process.env.MEDIA_ORIGIN?.trim()
  if (configured) return new URL(configured).origin

  const domain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim()
  return domain ? `https://${domain}` : requestOrigin
}
