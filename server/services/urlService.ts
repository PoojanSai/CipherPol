import dns from 'node:dns/promises';
import net from 'node:net';
import type { UrlAnalysisFindings } from '../../src/types/verification.ts';

const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 8500;
const MAX_HTML_BYTES = 1_500_000;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

export function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function isPrivateIpAddress(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  const family = net.isIP(ip);
  if (family === 4) {
    return isPrivateIpv4(ip);
  }
  if (family === 6) {
    if (ip === '::1' || ip === '::' || ip === '0:0:0:0:0:0:0:1' || ip === '0:0:0:0:0:0:0:0') {
      return true;
    }
    // IPv4-mapped IPv6 address (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (ip.startsWith('::ffff:')) {
      const mapped = ip.slice('::ffff:'.length);
      if (net.isIP(mapped) === 4) {
        return isPrivateIpv4(mapped);
      }
      return true;
    }
    // Unique local addresses fc00::/7 (fc.. / fd..)
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
    // Link-local fe80::/10 (fe8.. / fe9.. / fea.. / feb..)
    if (/^fe[89ab]/i.test(ip)) return true;
    // Multicast ff00::/8
    if (ip.startsWith('ff')) return true;
    return false;
  }
  return true;
}

export function validateExternalUrlSyntax(rawUrl: string): {
  ok: boolean;
  url?: URL;
  reason?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, reason: 'URL is empty or exceeds maximum length (2048 characters).' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Invalid URL format. Use a full http:// or https:// web address.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only public http:// and https:// URLs are permitted.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'URLs containing embedded credentials are not permitted.' };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { ok: false, reason: 'Non-standard network ports are blocked for security.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname || BLOCKED_HOSTNAMES.has(hostname)) {
    return { ok: false, reason: 'Local or internal hostnames are blocked for security.' };
  }

  if (
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.arpa')
  ) {
    return { ok: false, reason: 'Private network domains are blocked for security.' };
  }

  // Block raw IP literals directly (prevents direct internal IP probing)
  const strippedHost = hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(strippedHost) !== 0) {
    return { ok: false, reason: 'Direct IP address URLs are blocked; submit a public domain name.' };
  }

  if (!hostname.includes('.')) {
    return { ok: false, reason: 'Submit a fully qualified public domain name.' };
  }

  return { ok: true, url: parsed };
}

export async function assertSafePublicHost(url: URL): Promise<void> {
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  const records = await dns.lookup(hostname, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error('Could not resolve domain name for the submitted URL.');
  }
  for (const record of records) {
    if (isPrivateIpAddress(record.address)) {
      throw new Error('Blocked URL: resolved to a private, loopback, or restricted network address.');
    }
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, attrName: string, attrValues: string[]): string | undefined {
  for (const val of attrValues) {
    const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern1 = new RegExp(
      `<meta[^>]+${attrName}=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      'i'
    );
    const pattern2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${escaped}["'][^>]*>`,
      'i'
    );
    const m = html.match(pattern1) || html.match(pattern2);
    if (m?.[1]) {
      const cleaned = decodeHtmlEntities(m[1]);
      if (cleaned) return cleaned;
    }
  }
  return undefined;
}

export function extractWebpageSummary(html: string, finalUrl: string): {
  title: string;
  publisher: string;
  publishedDate?: string;
  ogImageUrl?: string;
  extractedText: string;
} {
  const parsedUrl = new URL(finalUrl);
  const defaultPublisher = parsedUrl.hostname.replace(/^www\./i, '');

  const ogTitle = extractMetaContent(html, 'property', ['og:title']) || extractMetaContent(html, 'name', ['twitter:title']);
  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = ogTitle || (titleTagMatch?.[1] ? decodeHtmlEntities(titleTagMatch[1]) : defaultPublisher);

  const publisher =
    extractMetaContent(html, 'property', ['og:site_name']) ||
    extractMetaContent(html, 'name', ['publisher', 'application-name', 'author']) ||
    defaultPublisher;

  const publishedDate =
    extractMetaContent(html, 'property', ['article:published_time', 'og:updated_time']) ||
    extractMetaContent(html, 'name', ['pubdate', 'publishdate', 'date', 'DC.date.issued', 'parsely-pub-date']);

  const rawOgImage =
    extractMetaContent(html, 'property', ['og:image', 'og:image:secure_url']) ||
    extractMetaContent(html, 'name', ['twitter:image']);

  let ogImageUrl: string | undefined;
  if (rawOgImage) {
    try {
      const resolvedImg = new URL(rawOgImage, finalUrl);
      if (resolvedImg.protocol === 'https:' || resolvedImg.protocol === 'http:') {
        ogImageUrl = resolvedImg.toString();
      }
    } catch {
      ogImageUrl = undefined;
    }
  }

  const description =
    extractMetaContent(html, 'name', ['description']) ||
    extractMetaContent(html, 'property', ['og:description']) ||
    '';

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  const visibleText = decodeHtmlEntities(stripped);
  const combined = description && !visibleText.startsWith(description)
    ? `${description}\n\n${visibleText}`
    : visibleText;

  return {
    title: title.slice(0, 220),
    publisher: publisher.slice(0, 120),
    publishedDate: publishedDate?.slice(0, 64),
    ogImageUrl,
    extractedText: combined.slice(0, 6000),
  };
}

export interface FetchedWebpageResult {
  findings: UrlAnalysisFindings;
  extractedText: string;
}

export async function investigateExternalUrl(rawUrl: string): Promise<FetchedWebpageResult> {
  const syntaxCheck = validateExternalUrlSyntax(rawUrl);
  if (!syntaxCheck.ok || !syntaxCheck.url) {
    return {
      extractedText: '',
      findings: {
        skipped: false,
        accessible: false,
        accessError: syntaxCheck.reason || 'Invalid or unsafe URL.',
        finalUrl: rawUrl.trim(),
      },
    };
  }

  let currentUrl = syntaxCheck.url;

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertSafePublicHost(currentUrl);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

      let response: Response;
      try {
        response = await fetch(currentUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': 'VeriRadar-FactCheckBot/1.0 (+https://veriradar.org/methodology)',
            Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });
      } finally {
        clearTimeout(timer);
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error(`Webpage returned redirect (${response.status}) without a target URL.`);
        }
        const nextUrl = new URL(location, currentUrl);
        const nextCheck = validateExternalUrlSyntax(nextUrl.toString());
        if (!nextCheck.ok || !nextCheck.url) {
          throw new Error(nextCheck.reason || 'Redirect target was blocked for security.');
        }
        currentUrl = nextCheck.url;
        if (hop === MAX_REDIRECTS) {
          throw new Error('Too many redirects while retrieving webpage.');
        }
        continue;
      }

      if (!response.ok) {
        return {
          extractedText: '',
          findings: {
            skipped: false,
            accessible: false,
            finalUrl: currentUrl.toString(),
            publisher: currentUrl.hostname.replace(/^www\./i, ''),
            accessError: `Webpage returned HTTP ${response.status} (${response.statusText || 'Unavailable'}). The site may block automated access or require sign-in.`,
          },
        };
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (
        contentType &&
        !contentType.includes('text/html') &&
        !contentType.includes('application/xhtml+xml') &&
        !contentType.includes('text/plain')
      ) {
        return {
          extractedText: '',
          findings: {
            skipped: false,
            accessible: false,
            finalUrl: currentUrl.toString(),
            publisher: currentUrl.hostname.replace(/^www\./i, ''),
            accessError: `Unsupported content type (${contentType.split(';')[0]}). Submit a public webpage URL or upload media directly.`,
          },
        };
      }

      // Stream response up to MAX_HTML_BYTES cap
      const reader = response.body?.getReader();
      let received = 0;
      const chunks: Uint8Array[] = [];
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            received += value.byteLength;
            chunks.push(value);
            if (received >= MAX_HTML_BYTES) {
              await reader.cancel();
              break;
            }
          }
        }
      }

      const html = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
      const extracted = extractWebpageSummary(html, currentUrl.toString());

      return {
        extractedText: extracted.extractedText,
        findings: {
          skipped: false,
          accessible: true,
          finalUrl: currentUrl.toString(),
          title: extracted.title,
          publisher: extracted.publisher,
          publishedDate: extracted.publishedDate,
          extractedExcerpt: extracted.extractedText.slice(0, 420),
          ogImageUrl: extracted.ogImageUrl,
        },
      };
    }

    throw new Error('Unable to resolve webpage after redirects.');
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Request timed out while contacting the webpage.'
          : err.message
        : 'Could not retrieve webpage content.';

    return {
      extractedText: '',
      findings: {
        skipped: false,
        accessible: false,
        finalUrl: currentUrl.toString(),
        publisher: currentUrl.hostname.replace(/^www\./i, ''),
        accessError: message,
      },
    };
  }
}
