import Image from 'next/image';
import { campaignImages } from '@/lib/media-assets';
export function Brand({ logo }: { logo?: string | null }) {
  const src = logo || campaignImages.logo;
  return (
    <a className="brand" href="/" aria-label="Casa de Sucos Mix, início">
      <Image
        src={src}
        alt="Casa de Sucos Mix"
        width={112}
        height={97}
        loading="eager"
        sizes="(max-width: 650px) 90px, 140px"
        unoptimized={src.endsWith('.svg')}
      />
    </a>
  );
}
