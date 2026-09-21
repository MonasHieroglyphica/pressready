import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function IconButton({ label, children, onClick, disabled = false, active = false }: { label: string; children: ReactNode; onClick?: () => void; disabled?: boolean; active?: boolean }) {
  return <button type="button" className={`icon-button ${active ? 'active' : ''}`} title={label} aria-label={label} onClick={onClick} disabled={disabled}>{children}</button>;
}

export function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className={`modal ${wide ? 'wide' : ''}`} onCancel={onClose} onClick={event => { if (event.target === ref.current) onClose(); }}>
    <header><h2>{title}</h2><IconButton label="Close" onClick={onClose}><X size={20}/></IconButton></header>
    {children}
  </dialog>;
}
