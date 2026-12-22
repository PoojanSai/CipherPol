import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { UserAccount, VerificationReport } from '../types/verification';

function toIsoString(val: unknown, fallback: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim()) {
    return val;
  }
  return fallback;
}

export async function ensureUserProfile(account: UserAccount): Promise<'free' | 'pro'> {
  if (!account.emailVerified) {
    return account.plan;
  }
  const profilePath = `users/${account.id}`;
  const ref = doc(db, 'users', account.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const existingPlan = data.plan === 'pro' ? 'pro' : 'free';
      return existingPlan;
    }

    await setDoc(ref, {
      uid: account.id,
      displayName: account.name.slice(0, 120) || 'Researcher',
      email: account.email.slice(0, 254),
      plan: account.plan,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return account.plan;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateUserPlanInFirestore(
  account: UserAccount,
  plan: 'free' | 'pro'
): Promise<void> {
  if (!account.emailVerified) return;
  const profilePath = `users/${account.id}`;
  const ref = doc(db, 'users', account.id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await ensureUserProfile({ ...account, plan });
      return;
    }
    const existing = snap.data();
    await setDoc(ref, {
      uid: account.id,
      displayName: String(existing.displayName || account.name).slice(0, 120),
      email: String(existing.email || account.email).slice(0, 254),
      plan,
      createdAt: existing.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

function buildSafeThumbnail(mediaUrl?: string): string | undefined {
  if (!mediaUrl) return undefined;
  if (mediaUrl.length <= 60000) return mediaUrl;
  return undefined;
}

export async function saveAnalysisReport(
  account: UserAccount,
  report: VerificationReport
): Promise<void> {
  if (!account.emailVerified) return;

  // Parent user profile must exist before child analysis write (enforced by firestore.rules)
  await ensureUserProfile(account);

  const docPath = `users/${account.id}/analyses/${report.id}`;
  const ref = doc(db, 'users', account.id, 'analyses', report.id);

  // Exclude oversized raw base64 mediaUrl from nested reportData to stay well under Firestore 1 MiB limit
  const { mediaUrl, ...reportWithoutMedia } = report;
  const safeThumbnail = buildSafeThumbnail(mediaUrl);

  const payload: Record<string, unknown> = {
    id: report.id.slice(0, 128),
    ownerId: account.id,
    status: 'completed',
    inputCombination: report.inputCombination.slice(0, 64),
    modality: report.modality,
    contentLabel: report.contentLabel.slice(0, 200),
    verdict: report.verdict,
    verdictHeadline: report.verdictHeadline.slice(0, 220),
    evidenceSupportScore: Math.max(0, Math.min(100, Math.round(report.evidenceSupportScore))),
    confidenceLevel: report.confidenceLevel,
    summary: report.summary.slice(0, 3000),
    reportData: JSON.parse(JSON.stringify(reportWithoutMedia)),
    createdAt: serverTimestamp(),
  };

  if (report.submittedText) {
    payload.submittedText = report.submittedText.slice(0, 4000);
  }
  if (report.submittedUrl) {
    payload.submittedUrl = report.submittedUrl.slice(0, 2048);
  }
  if (safeThumbnail) {
    payload.thumbnailUrl = safeThumbnail;
  }

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function listUserAnalyses(userId: string): Promise<VerificationReport[]> {
  const collectionPath = `users/${userId}/analyses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'analyses'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const nested = (data.reportData || {}) as Partial<VerificationReport>;
      const createdAtIso = toIsoString(data.createdAt, nested.createdAt || new Date().toISOString());
      return {
        ...nested,
        id: String(data.id || d.id),
        ownerId: String(data.ownerId || userId),
        createdAt: createdAtIso,
        status: 'completed',
        inputCombination: nested.inputCombination || data.inputCombination || 'caption_only',
        modality: nested.modality || data.modality || 'text',
        contentLabel: String(data.contentLabel || nested.contentLabel || 'Saved Analysis'),
        verdict: data.verdict || nested.verdict || 'INSUFFICIENT EVIDENCE',
        verdictHeadline: String(data.verdictHeadline || nested.verdictHeadline || 'Verification Report'),
        verdictSeverity: nested.verdictSeverity || 'caution',
        evidenceSupportScore:
          typeof data.evidenceSupportScore === 'number'
            ? data.evidenceSupportScore
            : nested.evidenceSupportScore ?? 50,
        aiScore: nested.aiScore ?? 0,
        misinformationScore: nested.misinformationScore ?? 50,
        confidenceLevel: data.confidenceLevel || nested.confidenceLevel || 'Medium',
        confidenceNote: nested.confidenceNote || 'Saved verification analysis',
        summary: String(data.summary || nested.summary || ''),
        keySignals: nested.keySignals || [],
        imageAnalysis: nested.imageAnalysis || {
          skipped: true,
          skipReason: 'No image data saved.',
          objectsAndScenes: [],
          contextSummary: '',
          extractedOcrText: [],
          landmarksAndGeoClues: [],
          visualInconsistencies: [],
          syntheticIndicators: [],
          note: '',
        },
        captionAnalysis: nested.captionAnalysis || {
          skipped: true,
          skipReason: 'No caption text saved.',
          statementSummary: '',
          extractedClaims: [],
          entities: { names: [], dates: [], locations: [], organizations: [], numbers: [] },
          misleadingLanguage: [],
          factualStatements: [],
          opinionStatements: [],
        },
        crossVerification: nested.crossVerification || {
          skipped: true,
          skipReason: 'Not applicable.',
          imageMatchesCaption: 'Not Applicable',
          eventConsistency: '',
          locationTimelineConsistency: '',
          unsupportedCaptionClaims: [],
          incorrectContextRisk: '',
        },
        urlAnalysis: nested.urlAnalysis || { skipped: true, accessible: false },
        claims: nested.claims || [],
        supportingEvidence: nested.supportingEvidence || [],
        contradictingEvidence: nested.contradictingEvidence || [],
        regions: nested.regions || [],
        likelyOrigin: nested.likelyOrigin || { title: 'Saved Record', detail: '' },
        metadataFindings: nested.metadataFindings || { title: 'Metadata', detail: '' },
        artifactNotes: nested.artifactNotes || { title: 'Notes', detail: '' },
        signalMatrix: nested.signalMatrix || [],
        modelCandidates: nested.modelCandidates || [],
        stats: nested.stats || {
          signalsEvaluated: 0,
          sourcesCrossChecked: 0,
          processingMs: 0,
          pipelineMode: 'Saved Analysis',
        },
        multiSourceVerification: nested.multiSourceVerification || [],
        groundedSources: nested.groundedSources || [],
        limitations: nested.limitations || [],
        externalSearchAvailable: nested.externalSearchAvailable ?? false,
        mediaUrl: typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl : undefined,
        submittedText: typeof data.submittedText === 'string' ? data.submittedText : nested.submittedText,
        submittedUrl: typeof data.submittedUrl === 'string' ? data.submittedUrl : nested.submittedUrl,
      } as VerificationReport;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}

export async function deleteUserAnalysis(userId: string, reportId: string): Promise<void> {
  const docPath = `users/${userId}/analyses/${reportId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'analyses', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function updateUserDisplayNameInFirestore(
  account: UserAccount,
  displayName: string
): Promise<void> {
  if (!account.emailVerified) return;
  const profilePath = `users/${account.id}`;
  const ref = doc(db, 'users', account.id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await ensureUserProfile({ ...account, name: displayName });
      return;
    }
    await updateDoc(ref, {
      displayName: displayName.trim().slice(0, 120) || 'Researcher',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export async function deleteAllUserAnalyses(userId: string): Promise<void> {
  const collectionPath = `users/${userId}/analyses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'analyses'),
      where('ownerId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    await Promise.all(
      snap.docs.map((docSnap) => deleteDoc(doc(db, 'users', userId, 'analyses', docSnap.id)))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, collectionPath);
  }
}

export async function deleteUserAccountData(userId: string): Promise<void> {
  await deleteAllUserAnalyses(userId);
  const profilePath = `users/${userId}`;
  try {
    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, profilePath);
  }
}
