'use client';

import { useState } from 'react';

/**
 * Round avatar that shows the uploaded photo when available, then the chosen
 * emoji, then the user's initial. Broken/expired photo URLs fall back cleanly.
 */
export default function ProfileAvatar({
  name,
  url,
  emoji = null,
  className = 'h-11 w-11 text-sm',
}) {
  const [failedUrl, setFailedUrl] = useState(null);
  const showPhoto = Boolean(url) && failedUrl !== url;
  const fallback = emoji || (name || 'B').charAt(0).toUpperCase();

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-emerald-500 to-green-600 font-black text-white shadow-sm ring-2 ring-white dark:ring-slate-800 ${className}`}
    >
      {showPhoto ? (
        <img
          src={url}
          alt={`${name || 'User'} profile`}
          className="h-full w-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <span className="leading-none">{fallback}</span>
      )}
    </div>
  );
}
