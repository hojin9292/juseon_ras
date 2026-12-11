/** 크로스 브라우저 한국어 음성 읽기(Web Speech API) 래퍼 */

export const canSpeak =
  typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

type Listener = (text: string | null) => void;
const listeners = new Set<Listener>();
let activeText: string | null = null;
let cachedVoice: SpeechSynthesisVoice | null = null;

function notify() {
  for (const listener of listeners) listener(activeText);
}

function pickKoreanVoice(): SpeechSynthesisVoice | null {
  if (!canSpeak) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedVoice;
  const exact = voices.find((v) => v.lang.toLowerCase() === 'ko-kr' && v.localService)
    ?? voices.find((v) => v.lang.toLowerCase() === 'ko-kr')
    ?? voices.find((v) => v.lang.toLowerCase().startsWith('ko'));
  if (exact) cachedVoice = exact;
  return cachedVoice;
}

if (canSpeak) {
  pickKoreanVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    pickKoreanVoice();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeText !== null) stopSpeaking();
  });
}

export function subscribeSpeech(listener: Listener): () => void {
  listeners.add(listener);
  listener(activeText);
  return () => listeners.delete(listener);
}

export function stopSpeaking(): void {
  if (canSpeak) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* 일부 WebView에서 cancel 예외 무시 */
    }
  }
  if (activeText !== null) {
    activeText = null;
    notify();
  }
}

export function speakText(text: string): void {
  if (!canSpeak || !text.trim()) return;
  if (activeText === text) {
    stopSpeaking();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.95;
    const voice = pickKoreanVoice();
    if (voice) utterance.voice = voice;
    activeText = text;
    notify();
    const clear = () => {
      if (activeText === text) {
        activeText = null;
        notify();
      }
    };
    utterance.onend = clear;
    utterance.onerror = clear;
    window.speechSynthesis.speak(utterance);
  } catch {
    activeText = null;
    notify();
  }
}
