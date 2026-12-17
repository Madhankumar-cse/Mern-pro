import { useState } from 'react';
import { FiImage } from 'react-icons/fi';

export function SafeImage({ src, alt = 'Campus facility photo', className = '', fallbackLabel }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-indigo-500/10 via-violet-500/10 to-slate-100 dark:from-indigo-500/20 dark:via-violet-500/15 dark:to-slate-900 text-slate-500 dark:text-slate-400 p-4 ${className}`}
      >
        <FiImage className="w-6 h-6 mb-1.5 text-indigo-500/70" />
        <span className="text-xs font-medium text-center truncate max-w-full">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
