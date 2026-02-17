import type p5 from 'p5';
import { guidesVisible, setGuidesVisible } from '../store/artwork';

const DEFAULT_PREVIEW_SIZE = 1024;

/**
 * Export high-res preview image for NFT metadata.
 * Renders at target size (square), hides guides, resets zoom/pan, returns base64.
 */
export function exportHighResPreview(
  p: p5,
  size: number = DEFAULT_PREVIEW_SIZE,
  format: 'png' | 'jpeg' = 'png',
  quality: number = 0.95
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const canvas = p.canvas as HTMLCanvasElement;
      if (!canvas) {
        reject(new Error('No canvas found'));
        return;
      }

      const origWidth = p.width;
      const origHeight = p.height;
      const origGuides = guidesVisible();
      const origZoom = (window as any).zoomLevel ?? 1.0;
      const origPanX = (window as any).panX ?? 0;
      const origPanY = (window as any).panY ?? 0;

      setGuidesVisible(false);
      (window as any).zoomLevel = 1.0;
      (window as any).panX = 0;
      (window as any).panY = 0;

      p.resizeCanvas(size, size);
      p.redraw();

      const capture = () => {
        try {
          const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
          const dataUrl = canvas.toDataURL(mimeType, format === 'jpeg' ? quality : undefined);
          p.resizeCanvas(origWidth, origHeight);
          setGuidesVisible(origGuides);
          (window as any).zoomLevel = origZoom;
          (window as any).panX = origPanX;
          (window as any).panY = origPanY;
          p.redraw();
          resolve(dataUrl);
        } catch (err) {
          p.resizeCanvas(origWidth, origHeight);
          setGuidesVisible(origGuides);
          (window as any).zoomLevel = origZoom;
          (window as any).panX = origPanX;
          (window as any).panY = origPanY;
          p.redraw();
          reject(err);
        }
      };

      requestAnimationFrame(() => {
        requestAnimationFrame(capture);
      });
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Get base64 data without the data URL prefix (for API upload)
 */
export function getPreviewBase64Data(dataUrl: string): string {
  const commaIndex = dataUrl.indexOf(',');
  return commaIndex >= 0 ? dataUrl.substring(commaIndex + 1) : dataUrl;
}
