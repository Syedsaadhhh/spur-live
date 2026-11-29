import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, subtitle, children, footer }: { isOpen: boolean; onClose: () => void; title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (isOpen && element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, [isOpen]);
  if (!isOpen) return null;
  return <dialog ref={dialog} className="modal" aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose(); } }}><div className="modal-layout"><header className="modal-heading"><div><p className="eyebrow">SPUR · AFTER THE PITCH</p><h2 id="modal-title">{title}</h2><p className="text-secondary">{subtitle}</p></div><button className="button icon-button" autoFocus onClick={onClose} aria-label={`Close ${title}`}><X size={20} /></button></header><div className="modal-content">{children}</div>{footer && <footer className="modal-footer">{footer}</footer>}</div></dialog>;
}
