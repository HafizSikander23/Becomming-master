export function getStorefrontRootDomain() {
  return (
    (import.meta.env.VITE_STOREFRONT_ROOT_DOMAIN as string | undefined)?.replace(/^\.+/, '') ||
    'becoming.health'
  );
}

export function getStorefrontBaseUrl() {
  return (
    (import.meta.env.VITE_STOREFRONT_URL as string | undefined)?.replace(/\/$/, '') ||
    'http://localhost:3001'
  );
}

export function isStorefrontDemoMode() {
  const base = getStorefrontBaseUrl();
  return import.meta.env.DEV || /localhost|127\.0\.0\.1/i.test(base);
}

export function normalizeStorefrontHost(value?: string | null) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');
}

export function getStorefrontProductionHost(
  subdomain?: string | null,
  customDomain?: string | null
) {
  const custom = normalizeStorefrontHost(customDomain);
  if (custom) return custom;
  const sub = String(subdomain || '')
    .trim()
    .toLowerCase();
  return sub ? `${sub}.${getStorefrontRootDomain()}` : '';
}

export function getStorefrontDemoUrl(subdomain?: string | null, preview = false) {
  const store = (subdomain || 'demoaff').trim().toLowerCase();
  const qs = new URLSearchParams({ store });
  if (preview) qs.set('preview', '1');
  return `${getStorefrontBaseUrl()}/?${qs.toString()}`;
}

/** Preview always loads the separate storefront app. */
export function getStorefrontPreviewUrl(subdomain?: string | null, preview = false) {
  return getStorefrontDemoUrl(subdomain, preview);
}

/**
 * Patient-facing shop URL.
 * Demo/local: separate storefront app with ?store=
 * Production: the domain the affiliate set, or their default subdomain host.
 */
export function getPatientStorefrontUrl(
  subdomain?: string | null,
  customDomain?: string | null,
  preview = false
) {
  if (isStorefrontDemoMode()) {
    return getStorefrontDemoUrl(subdomain, preview);
  }
  const host = getStorefrontProductionHost(subdomain, customDomain);
  if (!host) return getStorefrontDemoUrl(subdomain, preview);
  const url = new URL(`https://${host}/`);
  if (preview) url.searchParams.set('preview', '1');
  return url.toString();
}

export function resolveBrandAssetUrl(url?: string | null) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  const api = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';
  if (url.startsWith('/assets/')) return `${api}${url}`;
  return url;
}
