import { FiShield } from 'react-icons/fi';

export function BrandLogo({ collapsed = false, size = 'md' }) {
  const boxClass =
    size === 'lg'
      ? 'w-10 h-10 rounded-xl text-lg'
      : 'w-8 h-8 rounded-lg text-sm';

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <div
        className={`${boxClass} bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/25 shrink-0`}
      >
        <FiShield className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
      </div>
      {!collapsed && (
        <span
          className={`font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap ${
            size === 'lg' ? 'text-xl' : 'text-base'
          }`}
        >
          CampusCare
        </span>
      )}
    </div>
  );
}
