/* VeriRadar On-Demand Page Content Extractor & Interactive Image Picker
 * Injected strictly when the user clicks Extract or Pick Image inside the extension popup.
 * Supports Instagram, Facebook, LinkedIn, X/Twitter, and ordinary web pages with clean fallbacks.
 */

(() => {
  function cleanText(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, 1200);
  }

  function pickLargestImage(root) {
    const imgs = Array.from((root || document).querySelectorAll('img'));
    let best = null;
    let bestArea = 0;

    for (const img of imgs) {
      const src = img.currentSrc || img.src || '';
      if (!src || src.startsWith('data:image/svg') || src.includes('emoji')) continue;
      const rect = img.getBoundingClientRect();
      const w = Math.max(img.naturalWidth || 0, rect.width || 0);
      const h = Math.max(img.naturalHeight || 0, rect.height || 0);
      if (w < 120 || h < 120) continue;
      const area = w * h;
      if (area > bestArea) {
        bestArea = area;
        best = src;
      }
    }
    return best || '';
  }

  function getMetaContent(selector) {
    const el = document.querySelector(selector);
    return el ? cleanText(el.getAttribute('content') || '') : '';
  }

  function extractPlatformContent() {
    const host = window.location.hostname.toLowerCase();
    const pageUrl = window.location.href;
    const pageTitle = cleanText(document.title);
    const selection = cleanText(window.getSelection ? String(window.getSelection()) : '');

    let platform = 'Webpage';
    let caption = selection;
    let imageUrl = '';

    if (host.includes('instagram.com')) {
      platform = 'Instagram';
      const article = document.querySelector('article') || document;
      if (!caption) {
        const capEl =
          article.querySelector('h1') ||
          article.querySelector('span[dir="auto"]') ||
          document.querySelector('meta[property="og:description"]');
        caption = capEl
          ? cleanText(capEl.textContent || capEl.getAttribute?.('content') || '')
          : '';
      }
      imageUrl = pickLargestImage(article) || getMetaContent('meta[property="og:image"]');
    } else if (host.includes('facebook.com')) {
      platform = 'Facebook';
      const article = document.querySelector('[role="article"]') || document;
      if (!caption) {
        const msgEl =
          article.querySelector('[data-ad-preview="message"]') ||
          article.querySelector('div[dir="auto"]');
        caption = msgEl ? cleanText(msgEl.textContent) : getMetaContent('meta[property="og:description"]');
      }
      imageUrl = pickLargestImage(article) || getMetaContent('meta[property="og:image"]');
    } else if (host.includes('linkedin.com')) {
      platform = 'LinkedIn';
      const post =
        document.querySelector('.feed-shared-update-v2') ||
        document.querySelector('article') ||
        document;
      if (!caption) {
        const textEl =
          post.querySelector('.update-components-text') ||
          post.querySelector('.feed-shared-inline-show-more-text');
        caption = textEl ? cleanText(textEl.textContent) : getMetaContent('meta[property="og:description"]');
      }
      imageUrl = pickLargestImage(post) || getMetaContent('meta[property="og:image"]');
    } else if (host.includes('x.com') || host.includes('twitter.com')) {
      platform = 'X / Twitter';
      const tweet = document.querySelector('article[data-testid="tweet"]') || document;
      if (!caption) {
        const textEl = tweet.querySelector('[data-testid="tweetText"]');
        caption = textEl ? cleanText(textEl.textContent) : getMetaContent('meta[property="og:description"]');
      }
      const tweetImg = tweet.querySelector('img[src*="pbs.twimg.com/media"]');
      imageUrl =
        (tweetImg && (tweetImg.currentSrc || tweetImg.src)) ||
        pickLargestImage(tweet) ||
        getMetaContent('meta[property="og:image"]');
    } else {
      platform = 'Website';
      if (!caption) {
        const ogTitle = getMetaContent('meta[property="og:title"]');
        const ogDesc = getMetaContent('meta[property="og:description"]') || getMetaContent('meta[name="description"]');
        const h1 = document.querySelector('h1');
        caption = cleanText([ogTitle || (h1 ? h1.textContent : ''), ogDesc].filter(Boolean).join(' — '));
      }
      imageUrl = getMetaContent('meta[property="og:image"]') || pickLargestImage(document.querySelector('article') || document);
    }

    return {
      platform,
      pageUrl,
      pageTitle,
      caption,
      imageUrl,
      extractedAutomatically: Boolean(caption || imageUrl),
    };
  }

  function startInteractiveImagePicker() {
    if (window.__veriradarPickerActive) return;
    window.__veriradarPickerActive = true;

    const banner = document.createElement('div');
    banner.textContent = 'VeriRadar: Click any image on this page to verify it (press Esc to cancel)';
    Object.assign(banner.style, {
      position: 'fixed',
      top: '16px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '2147483647',
      background: '#0F172A',
      color: '#FFFFFF',
      padding: '10px 16px',
      borderRadius: '10px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px',
      fontWeight: '600',
      boxShadow: '0 10px 30px rgba(15, 23, 42, 0.35)',
      pointerEvents: 'none',
    });
    document.body.appendChild(banner);

    let hoveredImg = null;
    let prevOutline = '';

    function cleanup() {
      window.__veriradarPickerActive = false;
      if (hoveredImg) {
        hoveredImg.style.outline = prevOutline;
      }
      banner.remove();
      document.removeEventListener('mouseover', onOver, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
    }

    function onOver(e) {
      const target = e.target;
      if (target && target.tagName === 'IMG') {
        if (hoveredImg && hoveredImg !== target) {
          hoveredImg.style.outline = prevOutline;
        }
        hoveredImg = target;
        prevOutline = target.style.outline;
        target.style.outline = '3px solid #4F46E5';
      }
    }

    function onClick(e) {
      const target = e.target;
      if (target && target.tagName === 'IMG') {
        e.preventDefault();
        e.stopPropagation();
        const src = target.currentSrc || target.src || '';
        const nearbyText = cleanText(target.alt || document.title);
        cleanup();
        chrome.runtime.sendMessage({
          type: 'VERIRADAR_IMAGE_PICKED',
          imageUrl: src,
          caption: nearbyText,
          pageUrl: window.location.href,
          pageTitle: document.title,
        });
      }
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        cleanup();
      }
    }

    document.addEventListener('mouseover', onOver, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
  }

  window.__veriradarExtractPost = extractPlatformContent;
  window.__veriradarStartPicker = startInteractiveImagePicker;
})();
