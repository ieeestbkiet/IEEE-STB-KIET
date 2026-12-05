'use client';

import React, { useEffect, useState } from 'react';

interface FallbackImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
  fallback?: React.ReactNode;
}

/**
 * Renders an `<img>` that resets failure state when `src` changes and cleanly
 * falls back either to `fallbackSrc` or custom React `fallback` UI on error.
 */
export const FallbackImage: React.FC<FallbackImageProps> = ({
  src,
  alt = '',
  fallbackSrc,
  fallback = null,
  onError,
  ...imgProps
}) => {
  const normalizedSrc = String(src || '').trim();
  const [stage, setStage] = useState<'primary' | 'secondary' | 'failed'>(
    normalizedSrc ? 'primary' : fallbackSrc ? 'secondary' : 'failed'
  );

  useEffect(() => {
    setStage(normalizedSrc ? 'primary' : fallbackSrc ? 'secondary' : 'failed');
  }, [normalizedSrc, fallbackSrc]);

  if (stage === 'failed') {
    return <>{fallback}</>;
  }

  const activeSrc = stage === 'primary' ? normalizedSrc : fallbackSrc || '';
  if (!activeSrc) {
    return <>{fallback}</>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...imgProps}
      src={activeSrc}
      alt={alt}
      onError={(e) => {
        if (stage === 'primary' && fallbackSrc && normalizedSrc !== fallbackSrc) {
          setStage('secondary');
        } else {
          setStage('failed');
        }
        onError?.(e);
      }}
    />
  );
};
