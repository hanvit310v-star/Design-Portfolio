import React, { useEffect, useState, useRef } from 'react';

declare global {
  interface Window {
    UnicornStudio: any;
  }
}

// unicorn.studio 워터마크 강제 제거 유틸.
// canvas(또는 canvas를 품은 요소)는 절대 건드리지 않고, 임베드 컨테이너 안의 '비-canvas' 요소와
// 문서 전역의 unicorn 워터마크 흔적(링크/이미지)만 제거한다.
// 흰색 배지/어두운 알약 등 배지 형태가 환경마다 달라도 모두 대응한다.
const removeBadge = (el: Element | null) => {
  if (!el || el.tagName === 'CANVAS') return;
  if (el.querySelector && el.querySelector('canvas')) return; // canvas를 품은 요소는 보호
  el.remove();
};

const killUnicornWatermark = () => {
  // 1) 임베드 컨테이너 안에서 canvas가 아닌(=canvas를 품지 않은) 모든 요소 = 워터마크 → 제거
  document.querySelectorAll('[data-us-project]').forEach((c) => {
    Array.from(c.children).forEach((ch) => removeBadge(ch));
  });
  // 2) 문서 어디든 남아있는 unicorn 워터마크 흔적 제거 (링크/이미지 변형 대비)
  document
    .querySelectorAll('a[href*="unicorn.studio" i], img[src*="made_in_us" i], img[alt*="unicorn" i]')
    .forEach((el) => removeBadge((el.closest('a') as Element) || el));
  // 3) 텍스트 기반(어두운 알약 배지가 div/span+텍스트로 붙는 변형 대비). 짧은 텍스트만 매칭해 본문 오인 제거 방지.
  document.querySelectorAll('a, div, span, p, button').forEach((el) => {
    if (el.children.length > 1) return; // 배지는 단순 요소 — 자식 많은 컨테이너는 제외
    const t = (el.textContent || '').trim().toLowerCase();
    if (t.length < 40 && (t.includes('made with unicorn') || t === 'unicorn.studio')) {
      removeBadge((el.closest('a') as Element) || el);
    }
  });
};

interface UnicornBackgroundProps {
  projectId?: string;
  width?: string | number;
  height?: string | number;
  className?: string;
  hideOnMobile?: boolean;
  delayInit?: number;
}

export default React.memo(function UnicornBackground({ 
  projectId = "b6GFRsHM7mhh80x4vsB2",
  width = "100%",
  height = "100%",
  className = "fixed inset-0 z-0 pointer-events-none overflow-hidden",
  hideOnMobile = true,
  delayInit = 600 // Default 600ms delay to allow page transition animations to finish smoothly
}: UnicornBackgroundProps) {
  const [isDesktop, setIsDesktop] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hideOnMobile) return;
    const checkIsDesktop = () => setIsDesktop(window.innerWidth > 768);
    checkIsDesktop();
    window.addEventListener('resize', checkIsDesktop);
    return () => window.removeEventListener('resize', checkIsDesktop);
  }, [hideOnMobile]);

  useEffect(() => {
    if (hideOnMobile && !isDesktop) return;

    setIsLoaded(false);
    let timeoutId: NodeJS.Timeout;

    const initUnicorn = () => {
      if (window.UnicornStudio && containerRef.current) {
        // Only init if it hasn't been initialized yet (no canvas child)
        if (!containerRef.current.querySelector('canvas')) {
          window.UnicornStudio.init();
        }
        killUnicornWatermark();
        // Fade in slightly after init to prevent sudden pop-in
        setTimeout(() => setIsLoaded(true), 100);
      }
    };

    // 워터마크 강제 제거: init 직후 반복 스윕 + 동적 주입 감시(MutationObserver).
    // 배지는 init 직후 '한 번' 주입되므로, 감시는 임베드 컨테이너로만 좁히고(=상시 전역 스캔 방지)
    // 10초 뒤 옵저버를 끊어 메모리/CPU 상시 점유를 없앤다. canvas는 보호하므로 애니메이션엔 영향 없음.
    killUnicornWatermark();
    const sweeps = [150, 400, 800, 1500, 3000, 5000].map((t) => setTimeout(killUnicornWatermark, t));
    let rafScheduled = false;
    const watermarkObserver = new MutationObserver(() => {
      if (rafScheduled) return;
      rafScheduled = true;
      requestAnimationFrame(() => { rafScheduled = false; killUnicornWatermark(); });
    });
    if (containerRef.current) {
      watermarkObserver.observe(containerRef.current, { childList: true });
    }
    const stopWatermarkObserver = setTimeout(() => watermarkObserver.disconnect(), 10000);

    const scriptId = 'unicorn-studio-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    if (!script) {
      // 같은 파일을 받을 수 있는 주소 목록. 첫 번째가 실패하면(예: 일부 네트워크/DNS에서 cdn.jsdelivr.net이
      // 차단된 경우) 다음 주소(jsDelivr 공식 예비 도메인)로 자동 재시도한다. index.html의 CSP script-src에도
      // 같은 도메인이 허용돼 있어야 한다.
      const SCRIPT_URLS = [
        "https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.1.5/dist/unicornStudio.umd.js",
        "https://gcore.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.1.5/dist/unicornStudio.umd.js",
      ];
      const loadScript = (urlIndex: number) => {
        const s = document.createElement('script');
        s.id = scriptId;
        s.src = SCRIPT_URLS[urlIndex];
        // 보안(SRI): CDN 파일이 중간에 바뀌거나 변조되면 브라우저가 실행을 거부한다.
        // 버전(v2.1.5)을 올리면 이 해시도 새로 계산해야 한다 — index.html의 preload 해시와 같은 값이어야 함.
        s.integrity = 'sha384-ch7NtxfEm/bCwDAU+IxOlKl8VjcPLnweEOCf1l9HfGVCoek8GceIC5NEgADd8/5p';
        s.crossOrigin = 'anonymous';
        s.async = true;
        s.onload = () => {
          timeoutId = setTimeout(initUnicorn, delayInit);
        };
        s.onerror = () => {
          s.remove();
          if (urlIndex + 1 < SCRIPT_URLS.length) loadScript(urlIndex + 1);
        };
        document.body.appendChild(s);
      };
      loadScript(0);
    } else {
      // If script is already loaded, init after the delay
      if (window.UnicornStudio) {
        timeoutId = setTimeout(initUnicorn, delayInit);
      } else {
        script.addEventListener('load', () => {
          timeoutId = setTimeout(initUnicorn, delayInit);
        }, { once: true });
      }
    }

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(stopWatermarkObserver);
      sweeps.forEach(clearTimeout);
      watermarkObserver.disconnect();
      if (window.UnicornStudio && typeof window.UnicornStudio.destroy === 'function') {
        try {
          window.UnicornStudio.destroy();
        } catch (e) {
          console.error("Error destroying UnicornStudio:", e);
        }
      }
      // Manually clean up the container to ensure WebGL contexts/canvases are removed
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [projectId, isDesktop, hideOnMobile, delayInit]);

  if (hideOnMobile && !isDesktop) {
    return <div className={`${className} bg-[#050505]`} />;
  }

  return (
    <div className={className}>
      <div className={`w-full h-full transition-opacity duration-1000 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}>
        {/* 성능 최적화: 렌더 해상도 dpi 1.0(기본 1.5 대비 픽셀 ~55%↓, 화질 체감 차이 없음).
            fps는 30으로 낮췄을 때 움직임이 매끄럽지 않아 60으로 유지. */}
        <div ref={containerRef} style={{ width, height }} data-us-project={projectId} data-us-dpi="1"></div>
      </div>
    </div>
  );
});
