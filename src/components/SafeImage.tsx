import { useState } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  width: number;
  height: number;
  className?: string;
  fallbackLabel?: string;
  accentColour?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  width,
  height,
  className = '',
  fallbackLabel,
  accentColour = '#2438d6',
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const isSmall = width <= 240;
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-graph-light text-[#10143a] text-center select-none overflow-hidden ${
          isSmall ? 'p-1.5' : 'p-5'
        } ${className}`}
        style={{
          aspectRatio: `${width} / ${height}`,
          backgroundColor: '#f6f7ff',
          borderColor: accentColour,
        }}
      >
        <div className="space-y-1.5 min-w-0">
          <div
            className={`${
              isSmall ? 'w-7 h-7 text-xs' : 'w-10 h-10 text-sm'
            } mx-auto border-2 border-[#10143a] flex items-center justify-center font-mono font-medium`}
            style={{ backgroundColor: accentColour, color: '#ffffff' }}
          >
            f(x)
          </div>
          {!isSmall && (
            <p className="font-mono text-xs text-[#10143a]/75 max-w-[22ch] mx-auto line-clamp-2">
              {fallbackLabel || alt}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
