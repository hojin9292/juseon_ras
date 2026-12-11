import { describe, expect, it } from 'vitest';
import { canvasToCompactDataUrl, dataUrlToBlob } from '../exportFile';

describe('exportFile cross-browser helpers', () => {
  it('converts a valid base64 data URL into a typed Blob', async () => {
    const sample = 'data:image/png;base64,iVBORw0KGgo=';
    const blob = dataUrlToBlob(sample);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe('image/png');
    expect(blob?.size).toBe(8);
  });

  it('returns null for malformed data URLs', () => {
    expect(dataUrlToBlob('not-a-data-url')).toBeNull();
    expect(dataUrlToBlob('data:text/plain,hello')).toBeNull();
  });

  it('prefers WebP when supported and falls back to JPEG when WebP returns PNG', () => {
    const webpCanvas = {
      toDataURL: (type?: string) => (type === 'image/webp' ? 'data:image/webp;base64,AAAA' : 'data:image/png;base64,BBBB'),
    } as unknown as HTMLCanvasElement;
    expect(canvasToCompactDataUrl(webpCanvas)).toBe('data:image/webp;base64,AAAA');

    const safariCanvas = {
      toDataURL: (type?: string) => (type === 'image/jpeg' ? 'data:image/jpeg;base64,CCCC' : 'data:image/png;base64,DDDD'),
    } as unknown as HTMLCanvasElement;
    expect(canvasToCompactDataUrl(safariCanvas)).toBe('data:image/jpeg;base64,CCCC');
  });
});
