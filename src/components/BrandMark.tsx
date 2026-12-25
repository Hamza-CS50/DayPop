export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#2243E8" stroke="#151828" strokeWidth="2" />
      <rect x="7" y="13" width="9" height="11" rx="2" fill="#FFFFFF" />
      <circle cx="20.5" cy="11.5" r="5" fill="#FFBE0B" stroke="#151828" strokeWidth="1.5" />
      <rect x="18.5" y="18.5" width="6" height="5.5" rx="1.5" fill="#E63963" />
    </svg>
  );
}
