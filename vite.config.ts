import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {CONTACT_ENDPOINT} from './src/data/contact';

// ── 보안 정책(CSP, Content-Security-Policy) ─────────────────────────────────────
// "이 사이트가 어떤 출처의 스크립트·폰트·이미지·통신만 쓸 수 있는지" 브라우저에 알려주는 허용 목록.
// 목록 밖 출처에서 코드가 끼어들어도(XSS 등) 브라우저가 실행·전송을 막는다.
// GitHub Pages는 서버 응답 헤더를 바꿀 수 없어서 index.html의 <meta>로 건다.
//
// - 개발 서버(npm run dev): index.html에 적힌 느슨한 정책을 그대로 쓴다(HMR 웹소켓·React 새로고침 스크립트 때문).
// - 배포 빌드(npm run build): 아래 PROD_CSP로 교체된다.
//
// 새 외부 서비스(폰트, 이미지 CDN, 임베드 등)를 추가했는데 배포 사이트에서만 안 보이면
// 브라우저 콘솔의 "Content Security Policy" 오류에 나온 주소를 아래 해당 줄에 추가한다.
const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://api.fontshare.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net https://cdn.fontshare.com",
  "img-src 'self' data: blob: https://assets.unicorn.studio https://storage.googleapis.com https://framerusercontent.com",
  "media-src 'self' data: blob:",
  `connect-src 'self' https://storage.googleapis.com https://assets.unicorn.studio https://cdn.jsdelivr.net ${CONTACT_ENDPOINT}`.trim(),
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function productionCspPlugin(): Plugin {
  return {
    name: 'production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const re = /(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")/;
      if (!re.test(html)) throw new Error('[production-csp] index.html에서 CSP <meta>를 찾지 못했습니다.');
      return html.replace(re, `$1${PROD_CSP}$2`);
    },
  };
}

export default defineConfig({
  base: '/Design-Portfolio/',
  plugins: [react(), tailwindcss(), productionCspPlugin()],
  // 보안: 예전 템플릿(AI Studio)에 있던 `define: { 'process.env.GEMINI_API_KEY': ... }`는 제거했다.
  // 그 설정은 .env의 비밀키를 공개 JS 파일에 그대로 박아 넣는다 — 브라우저 코드에 비밀키를 넣지 말 것.
  build: {
    sourcemap: false, // 원본 소스코드(.map)를 배포 사이트에 올리지 않는다.
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify — file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
    port: process.env.PORT ? Number(process.env.PORT) : undefined,
  },
});
