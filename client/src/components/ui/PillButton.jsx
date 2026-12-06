export default function PillButton({
  active = false,
  children,
  onClick,
  type = 'button',
  variant = 'default', // 'default' | 'solid' | 'ghost'
  className = '',
  disabled = false,
  title,
}) {
  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-all duration-150 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed';

  let style = '';
  if (active || variant === 'solid') {
    style =
      'bg-[#18181B] text-white shadow-sm dark:bg-[#F5F2EB] dark:text-[#18181B]';
  } else if (variant === 'ghost') {
    style =
      'text-[#71717A] hover:text-[#18181B] hover:bg-[#EDE9E0] dark:text-[#A1A1AA] dark:hover:text-[#F5F2EB] dark:hover:bg-[#2A2A2A]';
  } else {
    style =
      'border border-[#E8E4DC] bg-white text-[#18181B] hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB] dark:hover:bg-[#2A2A2A]';
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${base} ${style} ${className}`}
    >
      {children}
    </button>
  );
}
