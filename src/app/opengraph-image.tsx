import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Casa de Sucos Mix — Grandes momentos merecem grandes sabores.';
const logo = await readFile(join(process.cwd(), 'public/assets/brand/logo-mix.png'), 'base64');
export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#ad2535',
        color: '#ffffff',
        padding: 70,
        width: '100%',
        height: '100%',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <div style={{ display: 'flex', background: '#ffffff', borderRadius: 12, padding: 10 }}>
          <img
            src={`data:image/png;base64,${logo}`}
            alt="Casa de Sucos Mix"
            width={150}
            height={130}
          />
        </div>
        <div style={{ fontSize: 28, color: '#ffe69a' }}>DEZEMBRO MIX · 2026</div>
      </div>
      <div style={{ fontSize: 82, fontFamily: 'serif', maxWidth: 1000 }}>
        Grandes momentos merecem grandes sabores.
      </div>
      <div style={{ fontSize: 28 }}>Você cuida da celebração. A Mix cuida dos sabores.</div>
    </div>,
    size,
  );
}
