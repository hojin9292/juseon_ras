/** 모든 브라우저(iOS Safari, Android Chrome, 데스크톱)에서 안전하게 파일·이미지를 저장하는 유틸리티 */

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Safari/모바일 브라우저는 다운로드 스트림이 열리기까지 여유 시간이 필요하다.
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return null;
  const header = dataUrl.slice(0, comma);
  const match = /^data:([^;]+);base64$/i.exec(header);
  if (!match) return null;
  try {
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: match[1] });
  } catch {
    return null;
  }
}

/**
 * 캔버스를 PNG로 저장한다.
 * `syncCapture`가 true이면 WebGL 백버퍼가 비워지기 전(Safari 등)에 동기적으로 프레임을 캡처한다.
 */
export function exportCanvasPng(
  canvas: HTMLCanvasElement,
  filename: string,
  options: { syncCapture?: boolean; onError?: () => void } = {},
): void {
  if (options.syncCapture) {
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const blob = dataUrlToBlob(dataUrl);
      if (blob) {
        downloadBlob(blob, filename);
        return;
      }
    } catch {
      /* 아래 toBlob 경로로 폴백 */
    }
  }
  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, filename);
        return;
      }
      options.onError?.();
    }, 'image/png');
    return;
  }
  try {
    const blob = dataUrlToBlob(canvas.toDataURL('image/png'));
    if (blob) {
      downloadBlob(blob, filename);
      return;
    }
  } catch {
    /* 무시 */
  }
  options.onError?.();
}

/**
 * 불투명 스튜디오 캔버스를 기기 저장 용량에 친화적인 형식으로 인코딩한다.
 * WebP 인코딩을 지원하지 않는 브라우저(구형 Safari/WebView)는 무거운 PNG 대신 JPEG로 폴백한다.
 */
export function canvasToCompactDataUrl(canvas: HTMLCanvasElement, quality = 0.78): string {
  try {
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {
    /* 폴백 */
  }
  try {
    return canvas.toDataURL('image/jpeg', Math.min(0.86, quality + 0.04));
  } catch {
    return canvas.toDataURL('image/png');
  }
}
