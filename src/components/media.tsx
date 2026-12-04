import Image from 'next/image';
import { Camera } from 'lucide-react';
export function Media({
  src,
  alt,
  className = '',
  priority = false,
  sizes = '(max-width: 700px) 90vw, 50vw',
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <div className={`media ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          unoptimized={src.endsWith('.svg')}
        />
      ) : (
        <div className="photo-placeholder">
          <Camera size={28} strokeWidth={1.3} />
          <span>Fotografia real em breve</span>
          <small>{alt}</small>
        </div>
      )}
    </div>
  );
}
