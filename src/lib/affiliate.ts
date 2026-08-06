/**
 * Universal Multi-Platform Affiliate Engine
 *
 * Handles platform detection, URL cleaning, tracking ID injection,
 * and custom template support for any affiliate network.
 */

// ─── Platform Definitions ───────────────────────────────────────────────

export type PlatformId = 'aliexpress' | 'temu' | 'ebay' | 'custom';

export interface PlatformDef {
  id: PlatformId;
  name: string;
  /** Hostname patterns to match against incoming URLs */
  hostPatterns: string[];
  /** Default tracking param keys for this platform */
  trackingParams: { key: string; label: string }[];
  /** Params to strip during cleaning (known clutter) */
  clutterParams: string[];
  /** Whether this platform extracts a product ID from the URL path */
  productIdPattern?: RegExp;
  /** Icon emoji for UI display */
  emoji: string;
  /** Brand name to assign when detected */
  brand: string;
}

export const PLATFORMS: PlatformDef[] = [
  {
    id: 'aliexpress',
    name: 'AliExpress',
    hostPatterns: ['aliexpress.com', 'aliexpress.', 's.click.aliexpress'],
    trackingParams: [
      { key: 'aff_fcid', label: 'Tracking ID (aff_fcid)' },
      { key: 'aff_fsk', label: 'Portal ID (aff_fsk)' },
    ],
    clutterParams: [
      'spm', 'scm', 'pdp_ext_f', 'pdp_npi', 'gatewayAdapt',
      'aff_platform', 'aff_trace_key', 'terminal_id', 'utm_source',
      'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
      'algo_pvid', 'algo_exp_id', 'msessionId', 'scm', 'bftRcb',
      'bftCwd', 'scene',
    ],
    productIdPattern: /\/item\/(\d+)/,
    emoji: '🛒',
    brand: 'AliExpress',
  },
  {
    id: 'temu',
    name: 'Temu',
    hostPatterns: ['temu.com', 'temu.'],
    trackingParams: [
      { key: 'pid', label: 'Affiliate ID (pid)' },
      { key: 'aff_sub', label: 'Sub ID (aff_sub)' },
    ],
    clutterParams: [
      'ref', 'ref_url', 'ad_tag', 'utm_source', 'utm_medium',
      'utm_campaign', 'utm_content', 'utm_term', 'search_key',
      'source', 'refer_page_name', 'page_refer',
    ],
    productIdPattern: /\/goods\/([a-z0-9-]+\.html)?/i,
    emoji: '🛍️',
    brand: 'Temu',
  },
  {
    id: 'ebay',
    name: 'eBay Partner Network',
    hostPatterns: ['ebay.com', 'ebay.', 'rover.ebay'],
    trackingParams: [
      { key: 'campid', label: 'EPN Campaign ID (campid)' },
      { key: 'toolid', label: 'Tool ID (toolid)' },
      { key: 'customid', label: 'Custom ID (customid)' },
    ],
    clutterParams: [
      'mkcid', 'mkrid', 'mkevt', 'mkpr', 'mknw', 'itemitm',
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_content',
      'utm_term', 'epid', 'hash', 'var',
    ],
    productIdPattern: /\/itm\/(\d+)/,
    emoji: '📦',
    brand: 'eBay',
  },
  {
    id: 'custom',
    name: 'Custom / Generic',
    hostPatterns: [],
    trackingParams: [
      { key: 'ref', label: 'Referral param (ref)' },
    ],
    clutterParams: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'],
    emoji: '🔗',
    brand: 'Online Retailer',
  },
];

// ─── Affiliate Config (persisted) ─────────────────────────────────────────

export interface AffiliateConfig {
  aliexpress: { aff_fcid: string; aff_fsk: string };
  temu: { pid: string; aff_sub: string };
  ebay: { campid: string; toolid: string; customid: string };
  custom: { ref: string; template: string };
}

const CONFIG_KEY = 'petboutique-affiliate-config';

export const DEFAULT_CONFIG: AffiliateConfig = {
  aliexpress: { aff_fcid: 'shmulik', aff_fsk: 'shmulik' },
  temu: { pid: 'shmulik', aff_sub: '' },
  ebay: { campid: '', toolid: '', customid: '' },
  custom: { ref: 'shmulik', template: '{url}?ref={tracking_id}' },
};

export function loadAffiliateConfig(): AffiliateConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const stored = localStorage.getItem(CONFIG_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Merge with defaults to ensure all fields exist
      return {
        aliexpress: { ...DEFAULT_CONFIG.aliexpress, ...parsed.aliexpress },
        temu: { ...DEFAULT_CONFIG.temu, ...parsed.temu },
        ebay: { ...DEFAULT_CONFIG.ebay, ...parsed.ebay },
        custom: { ...DEFAULT_CONFIG.custom, ...parsed.custom },
      };
    }
  } catch {}
  return DEFAULT_CONFIG;
}

export function saveAffiliateConfig(config: AffiliateConfig): void {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

// ─── Platform Detection ─────────────────────────────────────────────────

export type DetectionResult =
  | { platform: PlatformDef; matched: true }
  | { platform: PlatformDef | null; matched: false };

export function detectPlatform(url: string): DetectionResult {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    for (const platform of PLATFORMS) {
      if (platform.id === 'custom') continue;
      for (const pattern of platform.hostPatterns) {
        if (hostname.includes(pattern)) {
          return { platform, matched: true };
        }
      }
    }
    return { platform: null, matched: false };
  } catch {
    return { platform: null, matched: false };
  }
}

// ─── URL Cleaning ────────────────────────────────────────────────────────

/**
 * Strip known tracking clutter params from a URL while preserving
 * the core product path and essential query params.
 */
export function cleanUrl(url: string, platform: PlatformDef): string {
  try {
    const parsed = new URL(url);

    // Remove clutter params
    for (const param of platform.clutterParams) {
      parsed.searchParams.delete(param);
    }

    // Also remove tracking params from other platforms (cross-contamination)
    for (const p of PLATFORMS) {
      if (p.id === platform.id) continue;
      for (const tp of p.trackingParams) {
        parsed.searchParams.delete(tp.key);
      }
    }

    // Remove any remaining known affiliate params not belonging to this platform
    const allTrackingKeys = PLATFORMS.flatMap(p => p.trackingParams.map(tp => tp.key));
    for (const key of allTrackingKeys) {
      if (!platform.trackingParams.some(tp => tp.key === key)) {
        parsed.searchParams.delete(key);
      }
    }

    return parsed.toString();
  } catch {
    return url;
  }
}

// ─── Product ID Extraction ───────────────────────────────────────────────

export function extractProductId(url: string, platform: PlatformDef): string | null {
  if (!platform.productIdPattern) return null;
  const match = url.match(platform.productIdPattern);
  return match ? match[1] : null;
}

// ─── Universal Link Transformer ──────────────────────────────────────────

export interface TransformResult {
  /** The fully monetized, cleaned, tracking-wrapped URL */
  monetizedUrl: string;
  /** The platform that was detected */
  platform: PlatformDef;
  /** Whether the platform was recognized */
  matched: boolean;
  /** Product ID extracted from the URL, if any */
  productId: string | null;
  /** The cleaned URL before tracking was applied */
  cleanedUrl: string;
  /** Which tracking params were actually applied */
  appliedParams: string[];
  /** Whether tracking IDs were configured for this platform */
  hasTrackingConfig: boolean;
  /** Warning message if no tracking ID is set */
  warning: string | null;
}

/**
 * The universal link transformation middleware.
 * Detects platform, cleans clutter, extracts product ID,
 * and wraps with the correct tracking ID from saved config.
 */
export function transformUniversalLink(
  rawUrl: string,
  config: AffiliateConfig
): TransformResult {
  const url = rawUrl.trim();
  const detection = detectPlatform(url);

  if (!detection.matched || !detection.platform) {
    // Unsupported domain — use custom template
    const customConfig = config.custom;
    const trackingId = customConfig.ref || 'petboutique';
    const template = customConfig.template || '{url}?ref={tracking_id}';

    try {
      const parsed = new URL(url);
      // Strip basic UTM clutter
      for (const p of PLATFORMS) {
        for (const cp of p.clutterParams) {
          parsed.searchParams.delete(cp);
        }
      }
      const cleanedUrl = parsed.toString();
      const monetizedUrl = template
        .replace('{url}', cleanedUrl)
        .replace('{tracking_id}', trackingId);

      return {
        monetizedUrl,
        platform: PLATFORMS.find(p => p.id === 'custom')!,
        matched: false,
        productId: null,
        cleanedUrl,
        appliedParams: ['ref'],
        hasTrackingConfig: !!trackingId,
        warning: null,
      };
    } catch {
      return {
        monetizedUrl: url,
        platform: PLATFORMS.find(p => p.id === 'custom')!,
        matched: false,
        productId: null,
        cleanedUrl: url,
        appliedParams: [],
        hasTrackingConfig: false,
        warning: 'Invalid URL',
      };
    }
  }

  const platform = detection.platform;
  const cleanedUrl = cleanUrl(url, platform);
  const productId = extractProductId(url, platform);

  // Get tracking values from config for this platform
  const platformConfig = config[platform.id] as Record<string, string>;
  const appliedParams: string[] = [];
  let hasTrackingConfig = false;
  let warning: string | null = null;

  try {
    const parsed = new URL(cleanedUrl);

    for (const { key } of platform.trackingParams) {
      const value = platformConfig[key];
      if (value && value.trim()) {
        parsed.searchParams.set(key, value.trim());
        appliedParams.push(key);
        hasTrackingConfig = true;
      }
    }

    if (!hasTrackingConfig) {
      warning = `No tracking ID configured for ${platform.name}`;
    }

    return {
      monetizedUrl: parsed.toString(),
      platform,
      matched: true,
      productId,
      cleanedUrl,
      appliedParams,
      hasTrackingConfig,
      warning,
    };
  } catch {
    return {
      monetizedUrl: cleanedUrl,
      platform,
      matched: true,
      productId,
      cleanedUrl,
      appliedParams: [],
      hasTrackingConfig: false,
      warning: 'URL parse error',
    };
  }
}

/**
 * Quick helper: given a raw URL and config, return just the monetized URL.
 * Used by CSV import and AI parser to ensure all affiliate links are wrapped.
 */
export function monetizeUrl(rawUrl: string, config: AffiliateConfig): string {
  if (!rawUrl || !rawUrl.trim()) return rawUrl;
  try {
    const result = transformUniversalLink(rawUrl, config);
    return result.monetizedUrl;
  } catch {
    return rawUrl;
  }
}

/**
 * Check if a URL belongs to any supported platform.
 */
export function isSupportedPlatform(url: string): boolean {
  return detectPlatform(url).matched;
}

/**
 * Get platform display info for a given URL (for UI badges).
 */
export function getPlatformInfo(url: string): { name: string; emoji: string; matched: boolean } | null {
  const detection = detectPlatform(url);
  if (detection.matched && detection.platform) {
    return { name: detection.platform.name, emoji: detection.platform.emoji, matched: true };
  }
  return { name: 'Custom', emoji: '🔗', matched: false };
}
