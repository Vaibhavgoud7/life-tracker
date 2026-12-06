export default function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <section
      className={`rounded-2xl border border-[#E8E4DC] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.03)] transition-colors dark:border-[#2E2E2E] dark:bg-[#1E1E1E] ${padding} ${className}`}
    >
      {children}
    </section>
  );
}
