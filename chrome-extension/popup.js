/* VeriRadar Chrome Extension Popup Controller
 * Connects directly to VeriRadar backend (/api/analyses/start + SSE stream).
 * Never uses innerHTML with untrusted data.
 */

const DEFAULT_BACKEND = 'http://localhost:3000';

const els = {
  settingsPanel: document.getElementById('settings-panel'),
  btnToggleSettings: document.getElementById('btn-toggle-settings'),
  backendUrlInput: document.getElementById('backend-url'),
  btnSaveBackend: document.getElementById('btn-save-backend'),

  btnExtractPage: document.getElementById('btn-extract-page'),
  btnPickImage: document.getElementById('btn-pick-image'),
  captureStatus: document.getElementById('capture-status'),

  verifyForm: document.getElementById('verify-form'),
  imagePreviewWrap: document.getElementById('image-preview-wrap'),
  imagePreview: document.getElementById('image-preview'),
  btnClearImage: document.getElementById('btn-clear-image'),
  inputImageUrl: document.getElementById('input-image-url'),
  inputCaption: document.getElementById('input-caption'),
  inputPageUrl: document.getElementById('input-page-url'),
  formError: document.getElementById('form-error'),
  btnStartVerify: document.getElementById('btn-start-verify'),
  btnOpenWorkspace: document.getElementById('btn-open-workspace'),

  progressPanel: document.getElementById('progress-panel'),
  progressCounter: document.getElementById('progress-counter'),
  progressActivity: document.getElementById('progress-activity'),
  stageList: document.getElementById('stage-list'),

  resultPanel: document.getElementById('result-panel'),
  resultVerdict: document.getElementById('result-verdict'),
  resultScore: document.getElementById('result-score'),
  resultHeadline: document.getElementById('result-headline'),
  resultSummary: document.getElementById('result-summary'),
  resultFindings: document.getElementById('result-findings'),
  resultSources: document.getElementById('result-sources'),
  btnViewFullReport: document.getElementById('btn-view-full-report'),
  btnNewCheck: document.getElementById('btn-new-check'),
};

let backendOrigin = DEFAULT_BACKEND;
let activeEventSource = null;
let lastReportId = null;

function normalizeOrigin(raw) {
  try {
    const u = new URL((raw || '').trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return DEFAULT_BACKEND;
    return u.origin;
  } catch {
    return DEFAULT_BACKEND;
  }
}

function showError(msg) {
  if (!msg) {
    els.formError.classList.add('hidden');
    els.formError.textContent = '';
    return;
  }
  els.formError.textContent = msg;
  els.formError.classList.remove('hidden');
}

function updateImagePreview(url) {
  const clean = (url || '').trim();
  if (clean && /^https?:\/\//i.test(clean)) {
    els.imagePreview.src = clean;
    els.imagePreviewWrap.classList.remove('hidden');
  } else {
    els.imagePreview.removeAttribute('src');
    els.imagePreviewWrap.classList.add('hidden');
  }
}

async function clearActiveTabBadge() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && typeof tab.id === 'number') {
      await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
    }
  } catch {
    // Ignore badge cleanup errors
  }
}

async function initPopup() {
  const stored = await chrome.storage.local.get(['backendOrigin', 'pendingVerification']);
  backendOrigin = normalizeOrigin(stored.backendOrigin || DEFAULT_BACKEND);
  els.backendUrlInput.value = backendOrigin;

  await clearActiveTabBadge();

  if (stored.pendingVerification) {
    const p = stored.pendingVerification;
    if (p.imageUrl) {
      els.inputImageUrl.value = p.imageUrl;
      updateImagePreview(p.imageUrl);
    }
    if (p.caption) {
      els.inputCaption.value = p.caption;
    }
    if (p.pageUrl && /^https?:\/\//i.test(p.pageUrl)) {
      els.inputPageUrl.value = p.pageUrl;
    }
    els.captureStatus.textContent =
      p.source === 'context_image'
        ? 'Loaded right-clicked image. Edit caption or URL if needed, then click Verify Content.'
        : p.source === 'page_picker'
          ? 'Loaded selected image from page. Ready to verify.'
          : 'Loaded selected claim text. Ready to verify.';

    await chrome.storage.local.remove('pendingVerification');
  }
}

els.btnToggleSettings.addEventListener('click', () => {
  els.settingsPanel.classList.toggle('hidden');
});

els.btnSaveBackend.addEventListener('click', async () => {
  backendOrigin = normalizeOrigin(els.backendUrlInput.value);
  els.backendUrlInput.value = backendOrigin;
  await chrome.storage.local.set({ backendOrigin });
  els.captureStatus.textContent = `Backend server set to ${backendOrigin}`;
  els.settingsPanel.classList.add('hidden');
});

els.inputImageUrl.addEventListener('input', () => {
  updateImagePreview(els.inputImageUrl.value);
});

els.btnClearImage.addEventListener('click', () => {
  els.inputImageUrl.value = '';
  updateImagePreview('');
});

els.btnExtractPage.addEventListener('click', async () => {
  showError('');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || typeof tab.id !== 'number' || !/^https?:\/\//i.test(tab.url || '')) {
      showError('Cannot extract from browser system pages. Paste a caption or public URL manually.');
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    });

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => (typeof window.__veriradarExtractPost === 'function' ? window.__veriradarExtractPost() : null),
    });

    const extracted = results && results[0] && results[0].result;
    if (!extracted) {
      els.captureStatus.textContent = 'Automatic extraction was limited on this page. Enter details manually below.';
      return;
    }

    if (extracted.imageUrl) {
      els.inputImageUrl.value = extracted.imageUrl;
      updateImagePreview(extracted.imageUrl);
    }
    if (extracted.caption) {
      els.inputCaption.value = extracted.caption;
    }
    if (extracted.pageUrl) {
      els.inputPageUrl.value = extracted.pageUrl;
    }
    els.captureStatus.textContent = `Extracted from ${extracted.platform}. Review or edit before verifying.`;
  } catch {
    els.captureStatus.textContent =
      'Site restricted automatic extraction. You can paste the caption, image URL, or webpage URL manually.';
  }
});

els.btnPickImage.addEventListener('click', async () => {
  showError('');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || typeof tab.id !== 'number' || !/^https?:\/\//i.test(tab.url || '')) {
      showError('Open a standard http/https webpage to pick an image.');
      return;
    }
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (typeof window.__veriradarStartPicker === 'function') {
          window.__veriradarStartPicker();
        }
      },
    });
    window.close();
  } catch {
    showError('Could not activate image picker on this page. Try right-clicking the image instead.');
  }
});

els.btnOpenWorkspace.addEventListener('click', () => {
  const params = new URLSearchParams();
  if (els.inputCaption.value.trim()) params.set('caption', els.inputCaption.value.trim());
  if (els.inputPageUrl.value.trim()) params.set('url', els.inputPageUrl.value.trim());
  if (els.inputImageUrl.value.trim()) params.set('imageUrl', els.inputImageUrl.value.trim());
  const qs = params.toString();
  chrome.tabs.create({ url: `${backendOrigin}/analyze${qs ? `?${qs}` : ''}` });
});

function renderProgressSnapshot(job) {
  els.progressPanel.classList.remove('hidden');
  const agents = Array.isArray(job.agents) ? job.agents : [];
  const doneCount = agents.filter((a) => a.status !== 'pending' && a.status !== 'processing').length;
  els.progressCounter.textContent = `${doneCount}/${agents.length || 10} agents`;
  els.progressActivity.textContent = job.currentActivity || 'Running verification pipeline...';

  els.stageList.textContent = '';
  const stages = Array.isArray(job.stages) ? job.stages : [];
  for (const st of stages) {
    const row = document.createElement('div');
    row.className = 'stage-row';

    const titleSpan = document.createElement('span');
    titleSpan.textContent = `Stage ${st.stageNumber}: ${st.title}`;

    const statusSpan = document.createElement('span');
    statusSpan.className = `status-${st.status}`;
    statusSpan.textContent = st.status.toUpperCase();

    row.appendChild(titleSpan);
    row.appendChild(statusSpan);
    els.stageList.appendChild(row);
  }
}

function renderReport(report) {
  lastReportId = report.id;
  els.progressPanel.classList.add('hidden');
  els.resultPanel.classList.remove('hidden');

  els.resultVerdict.textContent = report.verdict || 'INSUFFICIENT EVIDENCE';
  els.resultVerdict.className = `verdict-pill verdict-${report.verdict || 'INSUFFICIENT'}`;
  els.resultScore.textContent = `Evidence Support: ${report.evidenceSupportScore ?? 0}/100`;
  els.resultHeadline.textContent = report.verdictHeadline || 'Verification Complete';
  els.resultSummary.textContent = report.summary || '';

  els.resultFindings.textContent = '';
  const findings = (report.keySignals || []).slice(0, 3);
  for (const sig of findings) {
    const item = document.createElement('div');
    item.className = 'finding-item';
    item.textContent = sig;
    els.resultFindings.appendChild(item);
  }

  els.resultSources.textContent = '';
  const sources = (report.groundedSources || []).slice(0, 3);
  for (const src of sources) {
    if (!src.url || !/^https?:\/\//i.test(src.url)) continue;
    const link = document.createElement('a');
    link.className = 'source-link';
    link.href = src.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = `↗ ${src.title || src.domain || src.url}`;
    els.resultSources.appendChild(link);
  }
}

els.btnViewFullReport.addEventListener('click', () => {
  if (!lastReportId) return;
  chrome.tabs.create({ url: `${backendOrigin}/result/${encodeURIComponent(lastReportId)}` });
});

els.btnNewCheck.addEventListener('click', () => {
  els.resultPanel.classList.add('hidden');
  els.verifyForm.classList.remove('hidden');
});

async function tryFetchImageFile(imageUrl) {
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/') || blob.size > 15 * 1024 * 1024) return null;
    const ext = blob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    return new File([blob], `extension-capture.${ext}`, { type: blob.type });
  } catch {
    return null;
  }
}

els.verifyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');

  const imageUrl = els.inputImageUrl.value.trim();
  const caption = els.inputCaption.value.trim();
  const pageUrl = els.inputPageUrl.value.trim();

  if (!imageUrl && !caption && !pageUrl) {
    showError('Provide at least an image URL, caption/claim text, or webpage URL.');
    return;
  }

  if (activeEventSource) {
    activeEventSource.close();
    activeEventSource = null;
  }

  els.btnStartVerify.disabled = true;
  els.btnStartVerify.textContent = 'Starting...';
  els.resultPanel.classList.add('hidden');

  try {
    let response;
    let attachedImage = null;

    if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
      attachedImage = await tryFetchImageFile(imageUrl);
    }

    if (attachedImage) {
      const fd = new FormData();
      fd.append('image', attachedImage);
      if (caption) fd.append('caption', caption);
      if (pageUrl) fd.append('url', pageUrl);
      response = await fetch(`${backendOrigin}/api/analyses/start`, {
        method: 'POST',
        body: fd,
      });
    } else {
      const body = {};
      if (caption) body.caption = caption;
      if (pageUrl) body.url = pageUrl;
      else if (imageUrl) body.url = imageUrl;

      response = await fetch(`${backendOrigin}/api/analyses/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    }

    const startData = await response.json();
    if (!response.ok || !startData.jobId) {
      throw new Error(startData.error || `Server error (HTTP ${response.status})`);
    }

    if (startData.job) {
      renderProgressSnapshot(startData.job);
    }

    const es = new EventSource(`${backendOrigin}/api/analyses/${encodeURIComponent(startData.jobId)}/stream`);
    activeEventSource = es;

    es.addEventListener('progress', (evt) => {
      try {
        const snapshot = JSON.parse(evt.data);
        renderProgressSnapshot(snapshot);
      } catch {
        // Ignore malformed SSE frame
      }
    });

    es.addEventListener('completed', (evt) => {
      es.close();
      activeEventSource = null;
      els.btnStartVerify.disabled = false;
      els.btnStartVerify.textContent = 'Verify Content';
      try {
        const payload = JSON.parse(evt.data);
        if (payload.report) {
          renderReport(payload.report);
        }
      } catch {
        showError('Verification completed, but the report payload could not be parsed.');
      }
    });

    es.addEventListener('failed', (evt) => {
      es.close();
      activeEventSource = null;
      els.btnStartVerify.disabled = false;
      els.btnStartVerify.textContent = 'Verify Content';
      els.progressPanel.classList.add('hidden');
      try {
        const payload = JSON.parse(evt.data);
        showError(payload.error || 'Verification failed.');
      } catch {
        showError('Verification failed on the server.');
      }
    });

    es.onerror = () => {
      es.close();
      activeEventSource = null;
      els.btnStartVerify.disabled = false;
      els.btnStartVerify.textContent = 'Verify Content';
      showError(`Lost connection to ${backendOrigin}. Check that the VeriRadar backend is running.`);
    };
  } catch (err) {
    els.btnStartVerify.disabled = false;
    els.btnStartVerify.textContent = 'Verify Content';
    showError(err instanceof Error ? err.message : 'Unable to contact VeriRadar backend.');
  }
});

initPopup();
