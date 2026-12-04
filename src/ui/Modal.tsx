import { useEffect, useRef, type ReactNode } from 'react';

const focusables = 'button, input:not([type="hidden"]), textarea, select, a[href], [tabindex]';

function tabStops(el: HTMLElement) {
  return [...el.querySelectorAll<HTMLElement>(focusables)].filter((item) =>
    item.tabIndex >= 0 && !item.matches(':disabled') && item.getClientRects().length > 0);
}

interface Props {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** 헤더 오른쪽 추가 요소 */
  extra?: ReactNode;
  className?: string;
  hideTitle?: boolean;
}

/** 공통 모달 (Esc 닫기, 첫 요소 포커스, Tab 순환) */
export function Modal({ title, onClose, children, size = 'md', extra, className = '', hideTitle }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prev = document.activeElement as HTMLElement | null;
    const bounds = el.getBoundingClientRect();
    const items = tabStops(el).filter((item) => {
      const { top, bottom } = item.getBoundingClientRect();
      return top >= bounds.top && bottom <= bounds.bottom;
    });
    const first = items.find((item) => item.hasAttribute('data-autofocus')) ?? items[0] ?? el;
    first.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Escape' && closeRef.current) {
        e.preventDefault();
        closeRef.current();
      }
      if (e.key !== 'Tab') return;
      const targets = tabStops(el);
      const index = targets.findIndex((item) => item === document.activeElement);
      if (index === -1 || (e.shiftKey ? index === 0 : index === targets.length - 1)) {
        e.preventDefault();
        const next = e.shiftKey ? targets[targets.length - 1] : targets[0];
        (next ?? el).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className="modal-backdrop">
      <div ref={ref} className={`modal modal-${size} ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className={`modal-head ${hideTitle ? 'sr-only' : ''}`}>
          <h2>{title}</h2>
          <div className="modal-head-extra">
            {extra}
            {onClose && (
              <button className="btn btn-ghost icon-btn" onClick={onClose} aria-label="닫기">
                ✕
              </button>
            )}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
