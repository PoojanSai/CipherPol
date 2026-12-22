import { jsPDF } from 'jspdf';
import type { VerificationReport } from '../types/verification';
import { formatReportDate } from './verification';

async function loadImageAsJpegDataUrl(
  src?: string
): Promise<{ dataUrl: string; aspectRatio: number } | null> {
  if (!src) return null;
  try {
    return await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const maxW = 720;
          const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve({
            dataUrl: canvas.toDataURL('image/jpeg', 0.82),
            aspectRatio: w / h,
          });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  } catch {
    return null;
  }
}

export async function downloadVerificationPdf(report: VerificationReport): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed = 48) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 50;
    }
  };

  const addSectionHeading = (letter: string, title: string) => {
    ensureSpace(46);
    y += 8;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.8);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(79, 70, 229);
    doc.text(`${letter}.`, margin, y);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 18, y);
    y += 15;
  };

  const addBody = (
    text: string,
    indent = 0,
    fontSize = 9.2,
    color: [number, number, number] = [51, 65, 85]
  ) => {
    if (!text || !text.trim()) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(15);
      doc.text(line, margin + indent, y);
      y += 12.5;
    }
  };

  const addBullet = (label: string, value: string) => {
    if (!value || !value.trim()) return;
    addBody(`• ${label}: ${value}`, 8, 9.2);
  };

  const { date, time } = formatReportDate(report.createdAt);

  // Header Branding Banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y - 14, maxWidth, 78, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(79, 70, 229);
  doc.text('VeriRadar — Verification & Forensic Report', margin + 14, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'AI-Powered Multimodal Misinformation Detection and Fact Verification System',
    margin + 14,
    y + 21
  );
  doc.text(
    `Verification ID: ${report.id}   |   Date: ${date} at ${time}   |   Pipeline: ${report.stats.pipelineMode}`,
    margin + 14,
    y + 37
  );
  doc.text(`Subject: ${report.contentLabel.slice(0, 90)}`, margin + 14, y + 51);
  y += 78;

  // B. Overall Result Highlight Box
  const verdictColor: [number, number, number] =
    report.verdict === 'TRUE'
      ? [5, 150, 105]
      : report.verdict === 'FALSE'
        ? [220, 38, 38]
        : [217, 119, 6];

  doc.setDrawColor(verdictColor[0], verdictColor[1], verdictColor[2]);
  doc.setLineWidth(1.3);
  doc.roundedRect(margin, y, maxWidth, 68, 6, 6, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(verdictColor[0], verdictColor[1], verdictColor[2]);
  doc.text(`OVERALL VERDICT: ${report.verdict}`, margin + 14, y + 20);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(report.verdictHeadline.slice(0, 86), margin + 14, y + 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Evidence-Support Score: ${report.evidenceSupportScore}/100   |   Confidence: ${report.confidenceLevel}   |   Grounded Sources: ${report.groundedSources.length}`,
    margin + 14,
    y + 54
  );
  y += 80;

  addBody(
    'Calibration Note: The Evidence-Support Score reflects the quality, relevance, and consistency of available evidence — not a calibrated probability of truth or legal proof.',
    0,
    8.2,
    [100, 116, 139]
  );

  // A. Submitted Content (+ Embedded Submitted Image if available)
  addSectionHeading('A', 'Submitted Content');
  addBullet('Verification ID', report.id);
  addBullet('Submission Date', `${date} at ${time}`);
  addBullet('Input Combination', report.stats.pipelineMode);
  if (report.submittedText) addBullet('Caption / Claim', report.submittedText);
  if (report.submittedUrl) addBullet('Submitted URL', report.submittedUrl);

  const embedded = await loadImageAsJpegDataUrl(report.mediaUrl);
  if (embedded) {
    const imgW = 190;
    const imgH = Math.min(140, Math.round(imgW / Math.max(0.5, embedded.aspectRatio)));
    ensureSpace(imgH + 18);
    try {
      doc.addImage(embedded.dataUrl, 'JPEG', margin + 8, y + 2, imgW, imgH);
      y += imgH + 14;
    } catch {
      // Continue cleanly if browser canvas cannot embed cross-origin image
    }
  }

  // B. Overall Result Explanation
  addSectionHeading('B', 'Overall Result');
  addBullet('Final Verdict', report.verdict);
  addBullet('Evidence-Support Score', `${report.evidenceSupportScore}/100`);
  addBullet('Confidence Level', `${report.confidenceLevel} — ${report.confidenceNote}`);
  addBody(report.summary);

  // C. Image Analysis
  addSectionHeading('C', 'Image & Metadata Forensics');
  if (report.imageAnalysis.skipped) {
    addBody(report.imageAnalysis.skipReason || 'No image was provided in this submission.');
  } else {
    if (report.fileMeta?.detectedFormat || report.fileMeta?.dimensions) {
      addBullet(
        'Format & Dimensions',
        `${report.fileMeta.detectedFormat || 'Image'}${report.fileMeta.dimensions ? ` · ${report.fileMeta.dimensions}` : ''}${report.fileMeta.fileSize ? ` · ${report.fileMeta.fileSize}` : ''}`
      );
    }
    if (report.fileMeta?.sha256) {
      addBullet('SHA-256 Digest', report.fileMeta.sha256);
    }
    addBullet('Metadata Findings', `${report.metadataFindings.title} — ${report.metadataFindings.detail}`);
    if (report.fileMeta?.exifDetails?.cameraModel || report.fileMeta?.exifDetails?.dateTimeOriginal) {
      addBullet(
        'EXIF Details',
        [
          report.fileMeta.exifDetails.cameraMake,
          report.fileMeta.exifDetails.cameraModel,
          report.fileMeta.exifDetails.dateTimeOriginal,
        ]
          .filter(Boolean)
          .join(' · ')
      );
    }
    if (report.imageAnalysis.visualInconsistencies.length > 0) {
      addBullet('Manipulation / Visual Inconsistencies', report.imageAnalysis.visualInconsistencies.join('; '));
    }
    if (report.imageAnalysis.syntheticIndicators.length > 0) {
      addBullet('Possible Synthetic Indicators', report.imageAnalysis.syntheticIndicators.join('; '));
    }
  }

  // D. Visual Intelligence
  addSectionHeading('D', 'Visual Intelligence');
  if (report.imageAnalysis.skipped) {
    addBody('Skipped because no image was included.');
  } else {
    addBody(report.imageAnalysis.contextSummary);
    if (report.imageAnalysis.objectsAndScenes.length > 0) {
      addBullet('Detected Objects & Scenes', report.imageAnalysis.objectsAndScenes.join(', '));
    }
    if (report.imageAnalysis.extractedOcrText.length > 0) {
      addBullet('Extracted OCR Text', report.imageAnalysis.extractedOcrText.join(' | '));
    }
    if (report.imageAnalysis.landmarksAndGeoClues.length > 0) {
      addBullet('Landmarks, Signboards & Geo Clues', report.imageAnalysis.landmarksAndGeoClues.join(', '));
    }
  }

  // E. Caption and Claim Analysis
  addSectionHeading('E', 'Caption and Claim Analysis');
  if (report.captionAnalysis.skipped && report.claims.length === 0) {
    addBody(report.captionAnalysis.skipReason || 'No caption or textual claim was submitted.');
  } else {
    if (report.captionAnalysis.statementSummary) addBody(report.captionAnalysis.statementSummary);
    const ents = report.captionAnalysis.entities;
    if (ents.dates.length > 0) addBullet('Dates', ents.dates.join(', '));
    if (ents.locations.length > 0) addBullet('Locations', ents.locations.join(', '));
    if (ents.names.length > 0 || ents.organizations.length > 0) {
      addBullet('People & Organizations', [...ents.names, ...ents.organizations].join(', '));
    }
    if (ents.numbers.length > 0) addBullet('Numerical Claims', ents.numbers.join(', '));
    if (report.captionAnalysis.misleadingLanguage.length > 0) {
      addBullet('Misleading / Framing Language', report.captionAnalysis.misleadingLanguage.join('; '));
    }
    for (const c of report.claims) {
      addBody(`[${c.verdict} · ${c.confidence}%] "${c.claim}"`, 6, 9.2, [15, 23, 42]);
      addBody(c.explanation, 14, 8.8);
    }
  }

  // F. External Evidence
  addSectionHeading('F', 'External Evidence & Source References');
  if (
    report.supportingEvidence.length === 0 &&
    report.contradictingEvidence.length === 0 &&
    report.groundedSources.length === 0
  ) {
    addBody('Live web search returned no directly cited external pages for this query.');
  } else {
    for (const ev of report.supportingEvidence) {
      addBody(
        `[SUPPORTS${ev.reliability ? ` · ${ev.reliability} Reliability` : ''}] ${ev.title} — ${ev.publisher}${ev.publishedDate ? ` (${ev.publishedDate})` : ''}`,
        4,
        9.2,
        [5, 150, 105]
      );
      addBody(`${ev.relevantInfo}`, 14, 8.8);
      addBody(`URL: ${ev.url}`, 14, 8.2, [37, 99, 235]);
    }
    for (const ev of report.contradictingEvidence) {
      addBody(
        `[CONTRADICTS${ev.reliability ? ` · ${ev.reliability} Reliability` : ''}] ${ev.title} — ${ev.publisher}${ev.publishedDate ? ` (${ev.publishedDate})` : ''}`,
        4,
        9.2,
        [220, 38, 38]
      );
      addBody(`${ev.relevantInfo}`, 14, 8.8);
      addBody(`URL: ${ev.url}`, 14, 8.2, [37, 99, 235]);
    }
    if (report.groundedSources.length > 0) {
      y += 4;
      addBody('All Original Grounded URLs:', 4, 9, [15, 23, 42]);
      for (const src of report.groundedSources) {
        addBody(
          `• ${src.title} (${src.publisher || src.domain}${src.publishedDate ? ` · ${src.publishedDate}` : ''}) — ${src.url}`,
          8,
          8.3
        );
      }
    }
  }

  // G. Historical Image Investigation
  addSectionHeading('G', 'Historical Image Investigation');
  const hist = report.historicalImageAnalysis;
  if (!hist || hist.skipped) {
    addBody(hist?.skipReason || 'Historical image investigation was skipped or unavailable.');
  } else {
    addBullet('Earlier Appearances Found', hist.earlierAppearancesFound ? 'Yes — potential historical context found' : 'No exact prior upload matched');
    addBullet('Image Reuse Assessment', hist.reuseAssessment);
    addBullet('Similarity & Archive Notes', hist.similarityInfo);
    if (hist.historicalDates.length > 0) {
      addBullet('Historical Dates Identified', hist.historicalDates.join(', '));
    }
    for (const ref of hist.references) {
      addBody(`• ${ref.title} (${ref.publisher}${ref.date ? `, ${ref.date}` : ''}) — ${ref.url}`, 8, 8.5);
    }
  }

  // H. Geolocation Investigation
  addSectionHeading('H', 'Geolocation Investigation');
  const geo = report.geolocationAnalysis;
  if (!geo || geo.skipped) {
    addBody(geo?.skipReason || 'Geolocation investigation was skipped.');
  } else {
    addBullet('GPS Findings', geo.gpsSummary);
    addBullet('Claimed Location', geo.claimedLocation);
    if (geo.identifiedClues.length > 0) {
      addBullet('Identified Geographical Clues', geo.identifiedClues.join('; '));
    }
    addBullet('Location Comparison', geo.locationComparison);
    if (geo.inconsistencies.length > 0) {
      addBullet('Identified Inconsistencies', geo.inconsistencies.join('; '));
    }
  }

  // I. Cross-Verification
  addSectionHeading('I', 'Cross-Verification');
  if (report.crossVerification.skipped) {
    addBody(report.crossVerification.skipReason || 'Cross-verification skipped for single-modality input.');
  } else {
    addBullet('Image–Caption Alignment', report.crossVerification.imageMatchesCaption);
    addBullet('Event Consistency', report.crossVerification.eventConsistency);
    addBullet('Location & Timeline Consistency', report.crossVerification.locationTimelineConsistency);
    if (report.crossVerification.agreements && report.crossVerification.agreements.length > 0) {
      addBullet('Agreements Between Agents', report.crossVerification.agreements.join('; '));
    }
    if (report.crossVerification.contradictions && report.crossVerification.contradictions.length > 0) {
      addBullet('Contradictions Between Findings', report.crossVerification.contradictions.join('; '));
    }
    if (report.crossVerification.missingInformation && report.crossVerification.missingInformation.length > 0) {
      addBullet('Missing Information', report.crossVerification.missingInformation.join('; '));
    }
    if (report.crossVerification.unresolvedClaims && report.crossVerification.unresolvedClaims.length > 0) {
      addBullet('Unresolved Claims', report.crossVerification.unresolvedClaims.join('; '));
    }
  }

  // J. Final Explanation & Limitations
  addSectionHeading('J', 'Final Explanation & Limitations');
  addBody(report.summary);
  if (report.keySignals.length > 0) {
    for (const sig of report.keySignals) {
      addBody(`• ${sig}`, 8, 9);
    }
  }
  if (report.limitations.length > 0) {
    y += 4;
    addBody('Limitations & Uncertainty:', 0, 9.2, [15, 23, 42]);
    for (const lim of report.limitations) {
      addBody(`• ${lim}`, 8, 8.8, [100, 116, 139]);
    }
  }

  // Page Footer Numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `VeriRadar · AI-Powered Multimodal Misinformation Detection and Fact Verification System · ID: ${report.id}`,
      margin,
      pageHeight - 22
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin - 48, pageHeight - 22);
  }

  doc.save(`veriradar-report-${report.id}.pdf`);
}
