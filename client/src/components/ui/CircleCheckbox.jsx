import { Check } from 'lucide-react';

export default function CircleCheckbox({ checked, onChange, size = 'md', label }) {
  const dims = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const iconSize = size === 'sm' ? 10 : 12;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`${dims} shrink-0 inline-flex items-center justify-center rounded-full border transition-all duration-150 ${
        checked
          ? 'border-[#18181B] bg-[#18181B] text-white dark:border-[#F5F2EB] dark:bg-[#F5F2EB] dark:text-[#18181B]'
          : 'border-[#D4CFC5] bg-transparent text-transparent hover:border-[#71717A] dark:border-[#444444] dark:hover:border-[#A1A1AA]'
      }`}
    >
      <Check size={iconSize} strokeWidth={2.75} />
    </button>
  );
}
