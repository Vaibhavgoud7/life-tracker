import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[calc(100vh-2rem)] w-full overflow-y-auto ${maxWidth} rounded-2xl border border-[#E8E4DC] bg-white p-6 shadow-xl dark:border-[#2E2E2E] dark:bg-[#1E1E1E]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-[#18181B] dark:text-[#F5F2EB]">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#71717A] dark:text-[#A1A1AA]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#71717A] transition hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A] dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
