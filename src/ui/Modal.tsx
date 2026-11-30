import { useEffect, useRef, type ReactNode } from 'react';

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
  useEffect(() => {
    const el = ref.current;
    const prev = document.activeElement as HTMLElement | null;
    const first = el?.querySelector<HTMLElement>('[data-autofocus], button:not([disabled]), textarea, input');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) onClose();
      if (e.key === 'Tab' && el) {
        const items = Array.from(
          el.querySelectorAll<HTMLElement>('button:not([disabled]), textarea, input, select, [tabindex="0"]'),
        );
        if (items.length === 0) return;
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          items[items.length - 1].focus();
        } else if (!e.shiftKey && i === items.length - 1) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="modal-backdrop">
      <div ref={ref} className={`modal modal-${size} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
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
