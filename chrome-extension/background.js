/* VeriRadar Manifest V3 Service Worker
 * Handles user-initiated context menu triggers and temporary storage of user-selected content.
 * Does NOT monitor or store general browsing history.
 */

const MENU_VERIFY_IMAGE = 'veriradar-verify-image';
const MENU_VERIFY_SELECTION = 'veriradar-verify-selection';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_VERIFY_IMAGE,
      title: 'Verify Image with VeriRadar',
      contexts: ['image'],
    });
    chrome.contextMenus.create({
      id: MENU_VERIFY_SELECTION,
      title: 'Verify Selected Claim with VeriRadar',
      contexts: ['selection'],
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_VERIFY_IMAGE && info.menuItemId !== MENU_VERIFY_SELECTION) {
    return;
  }

  const pending = {
    capturedAt: Date.now(),
    source: info.menuItemId === MENU_VERIFY_IMAGE ? 'context_image' : 'context_selection',
    imageUrl: info.menuItemId === MENU_VERIFY_IMAGE ? info.srcUrl || '' : '',
    caption: info.selectionText ? info.selectionText.trim() : '',
    pageUrl: info.pageUrl || (tab && tab.url) || '',
    pageTitle: (tab && tab.title) || '',
  };

  await chrome.storage.local.set({ pendingVerification: pending });

  // Attempt to open popup directly (Chrome 127+ supports openPopup on user gesture);
  // fallback to toolbar badge cue if browser blocks programmatic popup opening.
  if (chrome.action && typeof chrome.action.openPopup === 'function') {
    try {
      await chrome.action.openPopup();
      return;
    } catch {
      // Fallback to badge prompt below
    }
  }

  if (tab && typeof tab.id === 'number') {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '1' });
    await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#4F46E5' });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'VERIRADAR_IMAGE_PICKED') {
    const payload = {
      capturedAt: Date.now(),
      source: 'page_picker',
      imageUrl: typeof message.imageUrl === 'string' ? message.imageUrl : '',
      caption: typeof message.caption === 'string' ? message.caption : '',
      pageUrl: typeof message.pageUrl === 'string' ? message.pageUrl : '',
      pageTitle: typeof message.pageTitle === 'string' ? message.pageTitle : '',
    };
    chrome.storage.local.set({ pendingVerification: payload }).then(() => {
      if (sender.tab && typeof sender.tab.id === 'number') {
        chrome.action.setBadgeText({ tabId: sender.tab.id, text: '1' });
        chrome.action.setBadgeBackgroundColor({ tabId: sender.tab.id, color: '#4F46E5' });
      }
      sendResponse({ ok: true });
    });
    return true;
  }
  return false;
});
