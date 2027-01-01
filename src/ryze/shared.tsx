// RYZE 챕터들이 공유하는 유틸/디자인 토큰/스케일 레이어.
// App.tsx(일반 챕터: Home/ProjectDetail 등)와 src/ryze/RyzeWorkChapterDetail.tsx(Planning
// 챕터) 양쪽에서 같이 쓰여서, 순환 참조(circular import)를 피하려고 별도 파일로 뽑았다.
import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';

export const hexToRgba = (hex: string, alpha: number) => {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// --- 이미지 경로 헬퍼 ---
export const getImageUrl = (path: string | undefined) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  return `${import.meta.env.BASE_URL}${path}`;
};

// --- RYZE 색상 토큰 (배경/잉크) ---
export const RYZE_BG = '#0A0A0A';
export const RYZE_INK = '#F9FAFB';
export const RYZE_INK_RGB: [number, number, number] = [245, 245, 240];

// --- RYZE 본문/UI 폰트 ---
export const RYZE_FONT = "'Satoshi', 'Inter', sans-serif";

// ─────────────────────────────────────────────────────────────────────────
// 해상도 독립 스케일링 — Planning 페이지의 모든 수치(920px, 420px, 각 차트 SVG 안의 폰트
// 크기, 여백 등)는 전부 이번 세션 내내 2560×1440 화면을 보면서 눈대중으로 맞춘 값이다.
// 그래서 더 작은 해상도(예: 1920×1080)에서 보면 글자만 콩알만해지고, 고정폭 박스(예: 여성
// 리더십과 성 고정관념 연구 동향 카드, 850px 고정)는 상대폭(%) 박스들과 다른 비율로 줄어들어
// 삐져나오거나 잘리는 문제가 생긴다.
//
// 해결책으로 "반응형(요소마다 vw/clamp로 재조정)" 대신 "고정 해상도 캔버스 + 균일 스케일"을
// 택했다 — 이유는, 이미 존재하는 수백 개의 절대 픽셀 값(개별 컴포넌트 곳곳, 특히 SVG 차트
// 내부는 JS 숫자라 CSS 단위 전환 자체가 불가능)을 하나하나 vw/rem으로 바꾸는 것은 값 하나만
// 놓쳐도 그 부분만 비율이 어긋나는 회귀가 생기기 쉬운 반면, 이미 2560×1440 기준으로 완성된
// 레이아웃 전체를 한 장의 "디자인 캔버스"로 보고 CSS transform: scale()로 통째로 줄이면
// 기존에 검증된 모든 값·정렬·타이포 비율이 완전히 그대로 보존된 채 크기만 바뀐다.
//
// 처음엔 "가로 비율(뷰포트폭/2560)만으로 스케일해도 16:9라 세로까지 맞아떨어진다"고 가정하고
// window.innerWidth만 기준으로 스케일했는데, 실제 크롬 브라우저로 확인해보니 틀렸다 —
// window.innerHeight는 화면 해상도(예: 2560×1440)가 아니라 "브라우저 콘텐츠 영역"이라
// 탭바·주소창·북마크바 높이(대략 100~150px)만큼 항상 화면 높이보다 작다. 그래서 실제로는
// 순수 16:9가 아니라 "가로는 꽉 차지만 세로는 그보다 살짝 부족한" 비율이 되고, 가로 기준으로만
// 스케일하면 디자인 캔버스가 실제 세로 여백보다 커져서 아래쪽(뒤로가기 버튼 등)이 화면 밖으로
// 잘려 나갔다.
//
// 그래서 처음엔 가로·세로 비율 중 더 작은 쪽에 맞춰 스케일해봤는데, 이번엔 반대 문제가
// 생겼다 — 세로가 기준이 되면서 가로가 화면을 다 못 채우고 좌우에 원치 않는 여백이 남았다.
// "어느 방향으로도 절대 잘리지 않으면서 동시에 화면을 항상 꽉 채운다"는 두 요구는 뷰포트
// 비율이 실제로 조금씩 다른 이상 동시에 만족할 수 없다 — 그래서 가로·세로를 서로 다른
// 기준으로 분리했다: 가로는 항상 뷰포트 폭에 꽉 맞춰 스케일(scale = 뷰포트폭/2560, 좌우
// 여백 없음)하고, 세로는 "디자인 캔버스가 몇 px이어야 하는가"를 고정값(1440)이 아니라
// "지금 실제 뷰포트 높이를 스케일로 나눈 값"으로 그때그때 역산한다 — 그러면 스케일을 다시
// 곱하는 순간 정확히 실제 뷰포트 높이로 되돌아오므로, top/bottom으로 붙인 요소들이 항상
// 화면의 진짜 위/아래 끝에 맞고(안 잘림), 가로는 항상 꽉 차서(여백 없음) 두 요구를 동시에
// 만족한다. 실제 브라우저 크롬 높이는 가로 폭과 무관하게 대체로 비슷한 절대 px라, 세 목표
// 해상도(1920×1080 / 2560×1440 / 3840×2160)에서 세로 비율은 거의 비슷하게 유지된다.
export const RYZE_DESIGN_W = 2560;
// 노트북 최소 기준 밑으로는 scale이 더 줄지 않게 하한선을 둔다 — 맥북 13인치(에어/프로)는
// 논리 해상도가 기본 1280px, "공간 늘리기" 설정에서도 1440px 정도라, 1440px을 기준으로 잡아야
// 13인치처럼 물리적으로 작은 화면에서도 글자가 충분히 커 보인다(1280 기준이었을 때 화면을
// 가득 채워도 작게 느껴진다는 피드백 반영). 이 프로젝트는 모바일을 지원하지 않으므로(1280px
// 미만은 대상 밖) 그 아래에서 글자가 계속 작아지며 가독성이 떨어지는 대신, 캔버스가 실제
// 뷰포트보다 살짝 넓어져 가로 스크롤이 생기는 쪽을 택한다 — 어차피 지원 범위 밖이라 트레이드
// 오프로 문제 되지 않는다.
export const RYZE_DESIGN_MIN_SCALE = 1440 / RYZE_DESIGN_W;
// 반대로 2560px보다 넓은 대형/울트라와이드 데스크톱 모니터에서는 디자인 원본 크기(scale 1.0 =
// 2560px 그대로) 이상으로는 더 커지지 않게 상한선을 둔다 — 그 이상 계속 키우면 큰 모니터일수록
// 글자가 과도하게 확대되어 오히려 어색해 보인다.
export const RYZE_DESIGN_MAX_SCALE = 1;

// ─── 반응형(태블릿·모바일) 분기 ─────────────────────────────────────────────────────
// RYZE는 PC(2560 캔버스 축소) 화면이 메인이다. 화면 폭이 이 값 이상이면 기존 PC 화면을 "그대로"
// 그리고, 그보다 좁을 때만 화면마다 따로 만든 세로 배치(…Compact 컴포넌트)를 그린다.
// 분기는 항상 "바깥 래퍼에서 PC 컴포넌트와 Compact 컴포넌트 중 하나를 고르는" 방식으로만 한다 —
// PC 컴포넌트 내부 코드에는 손대지 않아야 PC 화면이 깨질 위험이 없다.
export const RYZE_COMPACT_MAX_W = 1279; // 이 폭(px) 이하 = 태블릿·모바일
const RYZE_COMPACT_QUERY = `(max-width: ${RYZE_COMPACT_MAX_W}px)`;
export function useRyzeCompact(): boolean {
  const get = () => typeof window !== 'undefined' && window.matchMedia(RYZE_COMPACT_QUERY).matches;
  const [compact, setCompact] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(RYZE_COMPACT_QUERY);
    const onChange = () => setCompact(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return compact;
}

export function useRyzeDesignMetrics(enabled: boolean): { scale: number; canvasH: number } {
  const compute = () => {
    if (typeof window === 'undefined') return { scale: 1, canvasH: 1440 };
    // window.innerWidth에는 세로 스크롤바가 차지하는 트랙 폭이 포함되어 있어서(스크롤바가
    // 뜬 상태라면) 그 값을 그대로 디자인 폭 기준으로 쓰면 실제 보이는 영역(스크롤바 제외)보다
    // 콘텐츠가 그만큼(보통 15~17px) 더 넓게 그려져 가로 스크롤이 생긴다. document.documentElement
    // .clientWidth는 스크롤바를 제외한 실제 가시 영역 폭이라 이걸 기준으로 삼아야 좌우 여백
    // 없이 꽉 차면서도 가로 스크롤이 생기지 않는다.
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const scale = Math.min(RYZE_DESIGN_MAX_SCALE, Math.max(RYZE_DESIGN_MIN_SCALE, vw / RYZE_DESIGN_W));
    return { scale, canvasH: window.innerHeight / scale };
  };
  const [metrics, setMetrics] = useState(compute);
  useEffect(() => {
    if (!enabled) return;
    const update = () => setMetrics(compute());
    update();
    // 마운트 직후 한 번 더(다음 프레임에) 재측정한다 — 스크롤바를 CSS로 숨긴 뒤로, 첫 렌더
    // 시점(브라우저가 아직 이 페이지의 실제 콘텐츠 높이에 맞춰 레이아웃을 끝내기 전)에 측정한
    // clientWidth가 스크롤바가 "있었을 때" 폭(약 15px 더 좁게)으로 한 번 굳어버린 뒤, 이후엔
    // resize 이벤트가 안 일어나(스크롤바 유무 변화 자체는 resize를 발생시키지 않는다) 영영
    // 갱신되지 않아 캔버스 전체가 그만큼 좁게 그려지며 화면 좌우에 흰 여백이 고정적으로
    // 남는 버그가 있었다. requestAnimationFrame으로 레이아웃이 안정된 다음 프레임에 다시 한
    // 번 측정해 이 틀어짐을 스스로 바로잡는다.
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);
  return enabled ? metrics : { scale: 1, canvasH: typeof window !== 'undefined' ? window.innerHeight : 1440 };
}

// 위 useRyzeDesignMetrics와 짝을 이루는 래퍼 — enabled가 false면 아무 것도 감싸지 않고 children을
// 그대로 통과시켜(Planning이 아닌 챕터는 지금 코드와 100% 동일하게 렌더링), enabled가 true일
// 때만 2560×canvasH 캔버스 박스로 감싸 scale만큼 축소/확대한다. canvasH는 고정값이 아니라
// "지금 실제 뷰포트 높이를 스케일로 나눈 값"이라(위 useRyzeDesignMetrics 주석 참고), 이 박스를
// scale배 하면 가로·세로 모두 항상 실제 뷰포트 크기와 정확히 같아진다 — 그래서 아래 두
// 분기 모두 좌우 여백 계산이 필요 없다(가로가 항상 정확히 꽉 차므로).
//
// fixed=true(고정 UI: 라벨·뒤로가기·TOC·진행률 트랙)는 애초에 문서 스크롤(scrollHeight)에
// 관여하지 않는 position:fixed라 이 문제가 없다 — 캔버스 박스를 그대로 scale해서 fixed로
// 붙이기만 하면 된다(클릭 판정은 브라우저가 실제 렌더링된(=scale 적용된) 위치 기준으로 하므로
// 정확히 맞는다).
//
// fixed=false(문서 스크롤을 타는 본문 섹션들)는 다르다 — CSS transform은 "그려지는 모양"만
// 바꿀 뿐 레이아웃 크기(=부모의 scrollHeight 계산에 쓰이는 값)는 절대 줄이지 않는다는 사실을
// 처음에 놓쳐서, 실제 스크롤 가능 범위가 축소되지 않은 원본 2560-캔버스 높이 그대로 남아
// 섹션 경계가 실제 뷰포트 한 칸과 어긋나는(섹션끼리 겹쳐 보이거나 스크롤 스냅이 밀리는)
// 문제가 있었다. 그래서 바깥 박스(문서 흐름에 실제로 잡히는 크기)는 명시적으로 "측정한 원본
// 높이 × scale"(=축소된 실제 크기)로 고정해 문서에 정확히 그만큼만 반영되게 하고, 안쪽
// 박스만 원본(2560) 크기로 그린 뒤 transform으로 시각적으로 줄여서 바깥 박스 안에 정확히
// 맞춘다.
export const RyzeDesignScaleLayer: React.FC<{
  enabled: boolean;
  scale: number;
  // fixed=true일 때만 실제로 쓰인다(고정 UI 박스 자체의 높이). fixed=false(스크롤 콘텐츠)는
  // 내부 콘텐츠 높이를 스스로 측정하므로 필요 없다 — 그런 곳에서는 그냥 생략하면 된다.
  canvasH?: number;
  fixed?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ enabled, scale, canvasH = 0, fixed = false, className = '', children }) => {
  const innerRef = useRef<HTMLDivElement>(null);
  const [contentH, setContentH] = useState(0);

  React.useLayoutEffect(() => {
    if (!enabled || fixed) return;
    const measure = () => {
      if (innerRef.current) setContentH(innerRef.current.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (innerRef.current) ro.observe(innerRef.current);
    return () => ro.disconnect();
  }, [enabled, fixed]);

  if (!enabled) return <>{children}</>;

  if (fixed) {
    // pointer-events-none가 핵심이다 — 이 오버레이는 항상 뷰포트 전체를 덮고 있어서, 이게
    // 없으면 라벨/버튼/TOC처럼 실제로 그려진 곳이 아닌 "빈 공간"까지도 이 오버레이가 클릭을
    // 그대로 먹어버려 그 아래(스크롤되는 사진·다음 이미지 버튼 등)로 클릭이 전달되지 않는다.
    // 실제 눌러야 하는 자식들(라벨/뒤로가기/TOC)에는 원래 코드에 그대로 있던
    // pointer-events-auto가 각자 붙어 있어 정상적으로 클릭된다.
    return (
      <div
        className={`fixed top-0 left-0 z-20 pointer-events-none ${className}`}
        style={{
          width: RYZE_DESIGN_W,
          height: canvasH,
          transformOrigin: 'top left',
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    );
  }

  // scale이 MIN/MAX 경계에 걸리면(뷰포트가 1440px보다 좁거나 2560px보다 넓으면) 이 박스의
  // 너비(RYZE_DESIGN_W * scale)가 실제 뷰포트 폭과 정확히 같지 않다. 이 div는 부모의
  // flex-col(align-items 기본값 stretch)에서 명시적 width가 있으면 그대로 그 너비만큼만
  // 차지하고 cross-axis 시작(왼쪽)에 붙는다 — 그래서 좁은/넓은 화면에서는 캔버스 전체(=이
  // 안의 모든 콘텐츠)가 왼쪽으로 쏠려 보였다. margin: 0 auto로 중앙 정렬을 시도했었는데,
  // MIN_SCALE 경계(뷰포트 < 1440px)에서는 박스 너비(1440px 고정)가 오히려 뷰포트보다 넓어져
  // "남는 공간"이 음수가 되고, 이때 브라우저는 auto 마진을 0으로 취급해버려(CSS 스펙상 음수
  // auto margin은 적용되지 않음) 다시 왼쪽에 붙고 오른쪽으로만 넘치는 문제가 있었다(1366/1440
  // 같은 흔한 노트북 해상도에서 실제로 발생). left:50% + translateX(-50%)는 박스가 부모보다
  // 넓든 좁든 항상 자기 너비의 절반만큼 당겨 중앙에 맞추므로 두 경우 모두 안전하다.
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        left: '50%',
        transform: 'translateX(-50%)',
        width: RYZE_DESIGN_W * scale,
        height: contentH ? contentH * scale : undefined,
        overflow: 'hidden',
      }}
    >
      <div ref={innerRef} style={{ width: RYZE_DESIGN_W, transformOrigin: 'top left', transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
};
// ─────────────────────────────────────────────────────────────────────────

// RYZE 프로젝트 진입 인트로("LET'S SEE THE WORK")를 재생시키는 함수를 하위 트리에 공유하는
// 컨텍스트 — RyzeProjectsSection(카드 클릭 시 재생 트리거)과 AppRoutes(Provider) 양쪽에서
// 쓰여서 여기 둔다.
export const RyzeWorkIntroContext = React.createContext<(go: () => void) => void>(() => {});

// ── RYZE BGM 멀티트랙 플레이어 ────────────────────────────────────────────
// AppRoutes(useRyzeBgm), RyzeMusicToggle(재생/정지·곡 선택 UI), NewProjectPlaceholder(히어로
// 재생 완료 표시) 여러 곳에서 공유해야 해서 여기 둔다. 트랙은 각각 loop=true라, 사용자가 직접
// 다른 곡을 고르지 않는 한 지금 재생 중인 곡이 계속 반복된다.
// gain — 곡마다 원본 음원의 마스터링 음량이 크게 달라서(실측 RMS: SHOWROOM ≈ -42dB, 피크 -27dB /
// RUNWAY ≈ -7.7dB, 피크 0dB → 약 34dB 차이) 둘 다 audio.volume=1로 틀면 RUNWAY가 훨씬 크게
// 들린다. SHOWROOM을 기준(1)으로, RUNWAY는 그와 같은 체감 음량이 되도록 10^(-34.4/20)≈0.02배로
// 낮췄는데, 실제로 들어보니 조금 작게 들려 0.035배(≈ +5dB)로 올렸다. 모든 페이드인/아웃의
// "최대 음량"이 이 gain이다.
// boost — audio.volume은 1을 넘길 수 없어, 1보다 더 키우고 싶을 땐 Web Audio 증폭(GainNode)으로 곱한다.
// 파일을 다시 인코딩하지 않으므로 음질 손실이 없다. SHOWROOM은 피크가 -27dB라 1.26배(+2dB)로 키워도
// 소리가 깨지지(클리핑) 않는다.
// RUNWAY — iOS Safari는 audio.volume을 무시하고 항상 1로 틀어서, gain으로 낮추면 아이폰에서만 크게 들렸다.
// 그래서 파일 자체를 -30.5dB 낮춘 "RYZE Runway (matched).mp3"를 쓰고 gain은 1로 둔다. 체감 음량(LUFS)을
// 측정해 맞췄다: SHOWROOM -40.0 LUFS(boost 1.06 적용 후 약 -39.5) ≈ RUNWAY -38.0 LUFS(저음을 뺀
// 스피커 체감 음량이 다른 곡보다 작아 -31.5dB → -30.5dB로 1dB 올림).
// 음량을 더 조절하고 싶으면 원본 "RYZE Runway.mp3"(-7.5 LUFS)에서 ffmpeg -filter:a "volume=값dB"로 다시 만든다.
// FLAGSHIP STORE — RUNWAY와 같은 이유로 원본(-13.6 LUFS)을 파일 자체에서 -22.5dB 낮췄다. 저음 비중이 큰 곡이라 LUFS를
// 똑같이(-39) 맞추면 작게 들려서, 200Hz 이상 음역의 음량이 SHOWROOM과 같아지도록 3dB 높게(약 -36 LUFS) 잡았다.
// AFTERHOURS — 같은 기준으로 원본(-14.5 LUFS)을 파일 자체에서 -22.5dB 낮췄다(약 -37 LUFS).
// start — 곡을 처음부터 틀 때의 시작 지점(초). FLAGSHIP STORE는 앞 1.9초가 거의 안 들릴 만큼 작은 도입부라
// (실측 1.1초까지 약 -60dB, 본 연주 -38dB) 0초부터 틀면 RYZE에 들어와도 음악이 늦게 나오는 것처럼 들린다.
// 그래서 본 연주의 첫 박(1.9초) 바로 앞에서 시작한다. 곡이 끝나고 반복될 때는 0초부터 그대로 이어진다.
export const RYZE_BGM_TRACKS = [
  { label: '#1) RYZE SHOWROOM', src: 'RYZE/RYZE BGM.mp3', gain: 1, boost: 1.06, start: 0, resumable: true }, // 1.13 → 1.06(약 -0.5dB, 아주 살짝 낮춤)
  { label: '#2) RYZE RUNWAY', src: 'RYZE/RYZE Runway (matched).mp3', gain: 1, boost: 1, start: 0, resumable: false },
  { label: '#3) RYZE FLAGSHIP STORE', src: 'RYZE/RYZE Flagship Store (matched).mp3', gain: 1, boost: 1, start: 1.88, resumable: true },
  { label: '#4) RYZE AFTERHOURS', src: 'RYZE/RYZE Afterhours (matched).mp3', gain: 1, boost: 1, start: 0, resumable: false },
] as const;
// resumable — 챕터 화면에 따라 자동으로 곡이 바뀔 때(예: 메인 → Planning → 메인) 이 곡은 처음으로
// 되감지 않고 멈췄던 지점부터 이어서 재생한다. 사용자가 곡 목록에서 직접 고르는 경우엔 해당 없이 처음부터.
// 곡을 바꾸거나 재생/정지 토글할 때의 페이드 시간 — 뚝 끊기지 않고 음량이 부드럽게
// 빠지고(out) 들어오게(in) 한다. RYZE 영역을 완전히 벗어날 때는 기존대로 1초.
const RYZE_BGM_FADE_MS = 900;
const RYZE_BGM_LEAVE_FADE_MS = 1000;
// 곡을 바꿀 때 이전 곡이 완전히 사라진 뒤 새 곡이 들어오기 전까지의 짧은 무음 간격 —
// 크로스페이드로 바로 겹쳐 넣으면 곡이 "확" 바뀌는 느낌이라 살짝 숨을 쉬게 한다.
const RYZE_BGM_SWITCH_GAP_MS = 350;
let ryzeSwitchTimer: number | undefined;
const cancelRyzeSwitch = () => {
  if (ryzeSwitchTimer) { window.clearTimeout(ryzeSwitchTimer); ryzeSwitchTimer = undefined; }
};
// 소리 나는 영상(예: Content Design의 8-1)이 재생되는 동안 배경음악을 잠시 내려두었는지(ducked),
// 그리고 지금 RYZE 영역 안인지 — 영상이 화면을 벗어났을 때 "내가 내려둔 배경음악만" 되살리고,
// RYZE 영역을 이미 떠났다면 되살리지 않기 위한 플래그.
let ryzeDucked = false;
let ryzeInArea = false;

// 오디오뿐 아니라 소리 나는 영상(<video>)도 같은 페이드 함수를 쓰므로 HTMLMediaElement 기준.
export type RyzeAudio = HTMLMediaElement & { _fadeTimer?: number; _boosted?: boolean };
// 곡의 boost(>1)를 Web Audio 증폭으로 적용한다. 오디오를 Web Audio에 한 번 연결하면 소리가 그 경로로만
// 나가므로, AudioContext가 실제로 돌아가는(running) 상태일 때만 연결한다 — 멈춘(suspended) 상태에서
// 연결하면 무음이 된다. 재생이 성공한 뒤(=사용자 조작이 있었던 뒤)에 부르므로 보통 바로 연결되고,
// 그 전까지는 증폭 없이 원래 음량으로 재생된다.
let ryzeBoostCtx: AudioContext | null = null;
const applyRyzeBoost = (audio: RyzeAudio, boost: number) => {
  if (boost <= 1 || audio._boosted) return;
  try {
    if (!ryzeBoostCtx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return;
      ryzeBoostCtx = new Ctor();
    }
    const ctx = ryzeBoostCtx!;
    const attach = () => {
      if (audio._boosted || ctx.state !== 'running') return;
      const gain = ctx.createGain();
      gain.gain.value = boost;
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
      audio._boosted = true;
    };
    if (ctx.state === 'running') attach();
    else ctx.resume().then(attach).catch(() => {});
  } catch {
    // 증폭을 못 붙여도 원래 음량으로 재생은 계속된다.
  }
};
const ryzeAudios: (RyzeAudio | null)[] = RYZE_BGM_TRACKS.map(() => null);
const getRyzeAudio = (i: number): RyzeAudio => {
  let audio = ryzeAudios[i];
  if (!audio) {
    audio = new Audio(getImageUrl(RYZE_BGM_TRACKS[i].src)) as RyzeAudio;
    audio.loop = true;
    audio.preload = 'auto';
    ryzeAudios[i] = audio;
    rewindRyzeAudio(audio, i);
  }
  return audio;
};
// 곡을 시작 지점(start)으로 되감는다. 이미 그 자리면 건드리지 않는다 — 같은 위치라도 다시 대입하면
// 탐색(seek)이 일어나, 미리 받아 둔 곡의 재생이 그만큼 늦어진다.
const rewindRyzeAudio = (audio: RyzeAudio, i: number) => {
  const { start } = RYZE_BGM_TRACKS[i];
  if (Math.abs(audio.currentTime - start) > 0.01) audio.currentTime = start;
};

// 브라우저가 한가할 때(첫 화면 렌더링/모션에 방해되지 않을 때) 콜백을 실행한다 — 미리 받기 작업들이
// 지금 보고 있는 화면의 요청과 대역폭을 다투지 않게 하는 공용 도구. 페이지 로드가 끝나기 전이면
// load 이후로 미룬다.
export const runWhenRyzeIdle = (cb: () => void, timeout = 3000) => {
  if (typeof window === 'undefined') return;
  const w = window as Window & { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number };
  const kick = () => (w.requestIdleCallback ? w.requestIdleCallback(cb, { timeout }) : window.setTimeout(cb, 300));
  if (document.readyState === 'complete') kick();
  else window.addEventListener('load', kick, { once: true });
};

// AI Workflow Deep-dive(/projects/3) 이미지 — 위에서 아래 순서, public/ 기준 경로와 원본 픽셀 크기.
// 크기(w/h)는 <img width/height>로 넘겨 이미지가 받아지기 전에도 자리를 미리 잡게 한다(아래 이미지가
// 늦게 뜨며 화면이 밀리는 것 방지). 이미지를 바꾸면 크기도 함께 고친다(macOS: sips -g pixelWidth -g pixelHeight).
// 카드 그리드(RyzeProjectsSection)가 한가할 때 미리 받고, 페이지(RyzeOverview)가 그린다 — 두 파일이
// 함께 쓰므로 여기에 둔다.
export const RYZE_AI_WORKFLOW_IMAGES: { src: string; w: number; h: number }[] = [
  { src: 'RYZE/ai-workflow/0.webp', w: 3840, h: 2484 },
  { src: 'RYZE/ai-workflow/1.webp', w: 3840, h: 6690 },
  { src: 'RYZE/ai-workflow/2.webp', w: 3840, h: 5540 },
  { src: 'RYZE/ai-workflow/3.webp', w: 3840, h: 5794 },
  { src: 'RYZE/ai-workflow/4.webp', w: 3840, h: 5130 },
  { src: 'RYZE/ai-workflow/5.webp', w: 3840, h: 6950 },
];

// 이미지 미리 받기 공용 도구 — 받는 중인 이미지 객체를 붙잡아 두고(GC로 요청이 끊기는 걸 방지) 이미
// 요청한 주소는 다시 요청하지 않는다. decode=true면 디코딩까지 끝내 화면에 놓이는 순간 바로 그려진다.
const ryzePrefetchedImages = new Map<string, HTMLImageElement>();
export const isRyzeImagePrefetched = (src: string) => ryzePrefetchedImages.has(src);
export const prefetchRyzeImage = (src: string, decode: boolean): Promise<void> => {
  if (ryzePrefetchedImages.has(src)) return Promise.resolve();
  const img = new Image();
  img.decoding = 'async';
  ryzePrefetchedImages.set(src, img);
  img.src = src;
  return (decode && img.decode ? img.decode() : new Promise<void>((resolve) => { img.onload = () => resolve(); img.onerror = () => resolve(); })).catch(() => {});
};
// 앞쪽 decodeCount장은 디코딩까지 한꺼번에, 나머지는 한가할 때 한 장씩 차례로 받는다(동시에 여러 장을
// 받아 지금 보는 이미지와 대역폭을 다투지 않도록).
export const prefetchRyzeImages = (srcs: string[], decodeCount = 0) => {
  srcs.slice(0, decodeCount).forEach((src) => prefetchRyzeImage(src, true));
  const queue = srcs.slice(decodeCount);
  const next = () => {
    const src = queue.shift();
    if (src) prefetchRyzeImage(src, false).then(() => runWhenRyzeIdle(next, 2000));
  };
  runWhenRyzeIdle(next, 2000);
};

// BGM을 앱이 뜨자마자 미리 받아 두는 방식(Audio 객체를 먼저 만들어 load())은 쓰지 않는다 — Chrome에서
// 링크로 바로 진입했을 때 자동재생이 허용되던 것이 이 사전 로드 때문에 차단되는 것을 실측으로 확인했다
// (사전 로드를 빼면 사용자 조작 없이도 재생됨). RYZE에 들어서는 순간 음악이 들리는 것이 우선이므로,
// 곡은 getRyzeAudio가 처음 필요할 때 만든다.
// 예외는 아래 warmRyzeBgm뿐이다 — 홈의 RYZE 카드에 마우스를 올리거나 누르는 순간에만 메인 곡을 미리 받는다.
// 이 경로는 곧바로 카드 클릭(사용자 조작)이 이어져 자동재생이 막히지 않고, 링크 직접 진입에는 영향이 없다.
export const warmRyzeBgm = () => { getRyzeAudio(RYZE_MAIN_TRACK); };

// 현재 선택된 곡(track)과 "사용자 의도상 재생 중인지"(playing) — 곡 전환/정지에 페이드가
// 걸려 있어 audio.paused만으론 UI 상태를 정확히 못 정하므로, 이 값이 UI의 단일 출처다.
// useSyncExternalStore로 구독해 토글 UI(막대 애니메이션)와 곡 목록 하이라이트가 따라간다.
// playing — 사용자 의도상 재생 중인지(UI 토글의 단일 출처). waiting — 재생을 요청했지만 소리가 아직 실제로
// 나기 시작하지 않은 상태(파일을 받는 중 등). 막대 애니메이션은 playing && !waiting일 때만 움직여,
// 소리가 없는데 막대만 움직이는 어긋남을 막는다.
let ryzeBgmState: { track: number; playing: boolean; waiting: boolean } = { track: 0, playing: false, waiting: false };
const ryzeBgmListeners = new Set<() => void>();
const setRyzeBgmState = (next: Partial<typeof ryzeBgmState>) => {
  ryzeBgmState = { ...ryzeBgmState, ...next };
  ryzeBgmListeners.forEach((l) => l());
};
export function useRyzeBgmState() {
  return useSyncExternalStore(
    (listener) => {
      ryzeBgmListeners.add(listener);
      return () => ryzeBgmListeners.delete(listener);
    },
    () => ryzeBgmState,
  );
}

// 음량을 target까지 ms 동안 부드럽게(smoothstep) 옮긴다. 같은 audio에 새 페이드를 걸면 진행
// 중이던 페이드는 onDone 없이 취소된다 — 예: 정지 페이드아웃 도중 다시 재생하면 "pause()"가
// 실행되지 않는다.
export const fadeRyzeAudio = (audio: RyzeAudio, target: number, ms: number, onDone?: () => void) => {
  if (audio._fadeTimer) { window.clearInterval(audio._fadeTimer); audio._fadeTimer = undefined; }
  const start = audio.volume;
  if (ms <= 0 || start === target) { audio.volume = target; onDone?.(); return; }
  const t0 = performance.now();
  audio._fadeTimer = window.setInterval(() => {
    const k = Math.min((performance.now() - t0) / ms, 1);
    const eased = k * k * (3 - 2 * k);
    audio.volume = Math.min(1, Math.max(0, start + (target - start) * eased));
    if (k >= 1) {
      window.clearInterval(audio._fadeTimer);
      audio._fadeTimer = undefined;
      onDone?.();
    }
  }, 30);
};
const stopRyzeAudio = (audio: RyzeAudio, i: number) => {
  if (audio._fadeTimer) { window.clearInterval(audio._fadeTimer); audio._fadeTimer = undefined; }
  audio.pause();
  rewindRyzeAudio(audio, i);
};
// 브라우저의 자동재생 차단 대응 — 링크로 바로 들어오는 등 사용자 조작 없이 RYZE에 진입하면 play()가 거부된다.
// 그 경우 화면 어디든 처음 클릭/키 입력/터치하는 순간 음악을 시작한다(그 입력이 사용자 조작으로 인정돼
// 이제는 재생이 허용된다). 음악 토글 자체를 누른 입력은 토글이 직접 처리하므로 건너뛰고, 사용자가 토글/곡
// 선택으로 직접 켜고 끈 뒤에는 그 의도를 존중해 더 이상 건드리지 않는다.
let ryzeUnlockCleanup: (() => void) | undefined;
const disarmRyzeAutoplayUnlock = () => {
  ryzeUnlockCleanup?.();
  ryzeUnlockCleanup = undefined;
};
const armRyzeAutoplayUnlock = () => {
  if (ryzeUnlockCleanup || typeof window === 'undefined') return;
  const events = ['pointerdown', 'keydown', 'touchstart'] as const;
  const onGesture = (e: Event) => {
    if ((e.target as Element | null)?.closest?.('[aria-label$="music"]')) return;
    disarmRyzeAutoplayUnlock();
    if (!ryzeInArea || ryzeBgmState.playing || document.hidden) return;
    setRyzeBgmState({ playing: true });
    playRyzeTrackWithFade(ryzeBgmState.track, 0); // 진입 재생과 같으므로 페이드 없이 바로 들리게 한다
  };
  events.forEach((ev) => window.addEventListener(ev, onGesture, true));
  ryzeUnlockCleanup = () => events.forEach((ev) => window.removeEventListener(ev, onGesture, true));
};

// 곡 i를 (멈춰 있었다면 음량 0에서) 페이드인으로 재생한다. 페이드인은 play() 호출 시점이 아니라 소리가
// 실제로 시작된 시점부터 센다 — 파일이 늦게 오면 호출 직후 시작한 페이드가 소리가 나기도 전에 끝나, 소리가
// 갑자기 최대 음량으로 튀어나왔다. 브라우저가 자동재생을 막으면 play()가 거부되므로 그 경우엔 playing을
// 다시 false로 되돌려 UI가 거짓 재생 상태가 되지 않게 하고, 다음 사용자 입력에서 재시도하도록 건다.
let ryzePlayToken = 0;
const playRyzeTrackWithFade = (i: number, fadeMs = RYZE_BGM_FADE_MS) => {
  const audio = getRyzeAudio(i);
  const token = ++ryzePlayToken;
  if (audio.paused) audio.volume = 0;
  audio.muted = false;
  setRyzeBgmState({ waiting: true });
  audio.play().then(() => {
    applyRyzeBoost(audio, RYZE_BGM_TRACKS[i].boost);
    if (token !== ryzePlayToken) return;
    setRyzeBgmState({ waiting: false });
    // 대기 중에 사용자가 끄거나 곡을 바꿨다면 이 곡을 살리지 않는다.
    if (ryzeBgmState.playing && ryzeBgmState.track === i) fadeRyzeAudio(audio, RYZE_BGM_TRACKS[i].gain, fadeMs);
  }).catch((err: unknown) => {
    if (audio._fadeTimer) { window.clearInterval(audio._fadeTimer); audio._fadeTimer = undefined; }
    if (token !== ryzePlayToken) return;
    setRyzeBgmState({ waiting: false });
    // 대기 중에 pause()로 끊긴 경우(탭이 숨겨짐 등)는 차단이 아니다 — 사용자 의도(playing)는 그대로 둔다.
    if ((err as { name?: string } | null)?.name === 'AbortError') return;
    if (ryzeBgmState.track === i) setRyzeBgmState({ playing: false });
    if (ryzeInArea) armRyzeAutoplayUnlock();
  });
};

// 재생/정지 토글 — 둘 다 페이드로 처리해 뚝 끊기지 않게 한다.
export const toggleRyzeBgm = () => {
  disarmRyzeAutoplayUnlock(); // 사용자가 직접 켜고 끄면 그 의도가 우선
  cancelRyzeSwitch();
  ryzeDucked = false; // 사용자가 직접 켜고 끄면 그 의도가 우선 — 영상 종료 시 자동 재개하지 않는다.
  const { track, playing } = ryzeBgmState;
  if (playing) {
    ryzePlayToken++; // 아직 대기 중이던 재생 요청이 있어도 무효화한다
    setRyzeBgmState({ playing: false, waiting: false });
    const audio = ryzeAudios[track];
    if (audio) fadeRyzeAudio(audio, 0, RYZE_BGM_FADE_MS, () => audio.pause());
  } else {
    setRyzeBgmState({ playing: true });
    playRyzeTrackWithFade(track);
  }
};
// 곡 선택 — 재생 중이던 곡은 페이드아웃, 새 곡은 처음부터 페이드인(크로스페이드). 정지 상태에서
// 곡을 고르면 이전 곡 페이드 없이 새 곡만 페이드인으로 들어온다. 이미 선택된 곡이면 멈춰 있을
// 때만 다시 재생한다.
export const selectRyzeBgmTrack = (i: number, opts?: { resume?: boolean }) => {
  disarmRyzeAutoplayUnlock();
  if (i === ryzeBgmState.track) {
    if (!ryzeBgmState.playing) toggleRyzeBgm();
    return;
  }
  cancelRyzeSwitch();
  ryzeDucked = false;
  // resume(챕터 화면 전환에 따른 자동 곡 교체)일 때 이어 듣기 대상 곡(resumable)은 위치를 보존한다 —
  // 나가는 곡은 멈춘 자리를 그대로 두고, 들어오는 곡은 되감지 않고 그 자리에서 재생한다.
  const keepPos = (idx: number) => !!opts?.resume && RYZE_BGM_TRACKS[idx].resumable;
  const prevIdx = ryzeBgmState.track;
  const prev = ryzeAudios[prevIdx];
  const prevAudible = !!prev && (!prev.paused || !!prev._fadeTimer);
  if (prev && prevAudible) {
    fadeRyzeAudio(prev, 0, RYZE_BGM_FADE_MS, () => { prev.pause(); if (!keepPos(prevIdx)) rewindRyzeAudio(prev, prevIdx); });
  }
  setRyzeBgmState({ track: i, playing: true });
  // 이전 곡이 소리 나고 있었다면 그 페이드아웃 + 짧은 간격이 끝난 뒤에 새 곡을 시작한다.
  if (prevAudible) {
    ryzeSwitchTimer = window.setTimeout(() => {
      ryzeSwitchTimer = undefined;
      if (ryzeBgmState.track !== i || !ryzeBgmState.playing) return;
      const n = getRyzeAudio(i);
      if (n.paused && !keepPos(i)) rewindRyzeAudio(n, i);
      playRyzeTrackWithFade(i);
    }, RYZE_BGM_FADE_MS + RYZE_BGM_SWITCH_GAP_MS);
    return;
  }
  // 아직 페이드아웃 중이라 소리가 나고 있는 곡을 곧바로 다시 고른 경우엔 처음으로 되감지
  // 않고(뚝 튀는 소리 방지) 그 자리에서 음량만 다시 올린다.
  const next = getRyzeAudio(i);
  if (next.paused && !keepPos(i)) rewindRyzeAudio(next, i);
  playRyzeTrackWithFade(i);
};

// 소리 나는 영상이 재생되기 시작하면 배경음악을 페이드아웃으로 멈추고(재생 위치는 그대로),
// 영상이 화면을 벗어나면 멈춘 지점부터 페이드인으로 다시 이어 재생한다. 배경음악이 원래 꺼져 있었다면
// (사용자가 정지해 둔 상태) 아무것도 하지 않는다.
export const duckRyzeBgmForVideo = () => {
  if (!ryzeBgmState.playing || ryzeDucked) return;
  ryzeDucked = true;
  cancelRyzeSwitch();
  const audio = ryzeAudios[ryzeBgmState.track];
  setRyzeBgmState({ playing: false });
  if (audio) fadeRyzeAudio(audio, 0, RYZE_BGM_FADE_MS, () => audio.pause());
};
export const unduckRyzeBgm = () => {
  if (!ryzeDucked) return;
  ryzeDucked = false;
  if (!ryzeInArea || ryzeBgmState.playing) return;
  setRyzeBgmState({ playing: true });
  playRyzeTrackWithFade(ryzeBgmState.track);
};

// 휠 "제스처" 게이트 — 휠 스냅(화면/카드 단위로 한 칸씩 넘기기)이 트랙패드 한 번의 스와이프를
// 두 칸 이상으로 받아들이지 않게 한다. 트랙패드는 손가락을 뗀 뒤에도 관성으로 휠 이벤트가
// 1~2초간 계속(점점 작아지며) 들어오는데, 애니메이션 시간만큼의 타이머 잠금은 이 관성이 끝나기
// 전에 풀려 버려서 남은 관성 이벤트가 곧바로 "다음 칸" 입력으로 처리되던 게 원인이었다.
// 그래서 한 칸을 넘기고 나면 "그 제스처가 끝났다"고 판단될 때까지 이후 이벤트를 전부 무시한다:
//  - 이벤트가 GAP_MS 이상 끊기면 → 손을 뗐다가 새로 시작한 것
//  - 델타 크기가 직전보다 눈에 띄게 커지면 → 관성(감소)이 아니라 새 스와이프가 시작된 것
// 마우스 휠 한 칸(노치)은 이벤트 사이가 충분히 벌어져 있어 매번 새 제스처로 인식된다.
const RYZE_WHEEL_GESTURE_GAP_MS = 100;
export const createRyzeWheelGate = () => {
  let lastT = 0;
  let lastAbs = 0;
  let consumed = false; // 이번 제스처로 이미 한 칸을 넘겼는가
  let busyUntil = 0; // 애니메이션 잠금(이 시각 전엔 어떤 입력도 받지 않음)
  return {
    // 이 휠 이벤트로 "새 칸 이동"을 시작해도 되는지. 매 휠 이벤트마다 한 번만 호출한다.
    accepts(e: WheelEvent): boolean {
      const now = performance.now();
      const abs = Math.abs(e.deltaY);
      const gap = now - lastT;
      const rising = abs > lastAbs * 1.5 + 3;
      lastT = now;
      lastAbs = abs;
      if (now < busyUntil) return false;
      if (consumed) {
        if (gap > RYZE_WHEEL_GESTURE_GAP_MS || rising) consumed = false;
        else return false;
      }
      return true;
    },
    // 한 칸 이동을 실제로 시작했을 때 호출 — ms 동안 잠그고, 그 제스처의 관성도 소비 처리한다.
    consume(ms: number) {
      consumed = true;
      busyUntil = performance.now() + ms;
    },
  };
};

// 히어로 1회 재생 플래그
// 히어로 스플래시가 "이번 RYZE 방문"에서 이미 재생됐는지 — RYZE 영역(pathname 기준) 안에서
// project-new ↔ projects/:n 사이를 오가는 동안엔 true로 유지되어 히어로가 다시 재생되지 않고,
// RYZE 영역을 완전히 벗어나면(예: 홈으로 이동) false로 리셋되어 다음 재진입 때 다시 재생된다.
let ryzeHeroPlayed = false;
export const getRyzeHeroPlayed = () => ryzeHeroPlayed;
// 다른 모듈(NewProjectPlaceholder)에서 이 값을 "쓸" 때 쓰는 setter — import된 let 바인딩은
// 외부에서 직접 대입할 수 없어(읽기 전용 라이브 바인딩) 함수로 감싼다.
export const markRyzeHeroPlayed = () => {
  ryzeHeroPlayed = true;
};

// 화면별 자동 재생 곡(RYZE_BGM_TRACKS 인덱스 = 곡 번호 - 1). 표에 없는 RYZE 화면(메인, Overview, Work 목록)은
// 메인 음악 #3 FLAGSHIP STORE. 같은 곡을 쓰는 화면끼리 이동하면 끊기지 않고 이어진다.
const RYZE_MAIN_TRACK = 2;
const RYZE_ROUTE_TRACKS: Record<string, number> = {
  '/projects/2/planning': 0, // Planning — #1 SHOWROOM
  '/projects/2/brand-design': 3, // Brand & Visuals — #4 AFTERHOURS
  '/projects/2/content-design': 2, // Content Design — #3 FLAGSHIP STORE
  '/projects/3': 2, // AI Workflow Deep-dive — #3 FLAGSHIP STORE
  '/projects/4': 0, // Reflection — #1 SHOWROOM
};
// RYZE 관련 페이지("/project-new"와 그 안의 카드 상세 "/projects/:n") 사이를 이동하는
// 동안에는 BGM이 끊기지 않아야 하므로, 개별 페이지 컴포넌트가 아니라 라우트 상위(AppRoutes)에서
// pathname을 관찰해 "RYZE 프로젝트 영역에 있는지"가 바뀔 때만 재생/정지한다.
export function useRyzeBgm(pathname: string) {
  const isRyzePage = pathname === '/project-new' || pathname.startsWith('/projects/');
  const sectionTrack = RYZE_ROUTE_TRACKS[pathname] ?? RYZE_MAIN_TRACK;
  const wasRyzePage = useRef(false);
  // 탭이 숨겨지기 직전에 실제로 재생 중이었는지 — 사용자가 토글 버튼으로 직접 정지해둔 상태라면
  // 탭이 다시 보여도 멋대로 재생을 재개하지 않기 위해 필요하다.
  const wasPlayingBeforeHide = useRef(false);

  useEffect(() => {
    if (isRyzePage && !wasRyzePage.current) {
      // RYZE 영역 진입 — 모든 곡을 처음 상태로 되돌리고 그 화면의 곡을 처음부터 재생 시작
      ryzeInArea = true;
      ryzeDucked = false;
      disarmRyzeAutoplayUnlock();
      ryzeAudios.forEach((a, i) => { if (a) stopRyzeAudio(a, i); });
      setRyzeBgmState({ track: sectionTrack, playing: false, waiting: false });
      const audio = getRyzeAudio(sectionTrack);
      audio.volume = RYZE_BGM_TRACKS[sectionTrack].gain;
      audio.muted = false;
      if (!document.hidden) {
        // 소리가 실제로 시작된 뒤에야 playing으로 바꾼다(그 전엔 UI 막대가 멈춰 있다). 대기 중에 사용자가
        // 토글을 눌렀다면(ryzePlayToken이 바뀜) 그쪽 요청을 따르고 이 결과는 버린다. 브라우저가 자동재생을
        // 막았다면(사용자 조작 없이 링크로 바로 진입) 첫 입력에서 재시도하도록 건다.
        const token = ++ryzePlayToken;
        audio.play().then(() => {
          applyRyzeBoost(audio, RYZE_BGM_TRACKS[sectionTrack].boost);
          if (token === ryzePlayToken) setRyzeBgmState({ playing: true });
        }).catch(() => {
          if (token === ryzePlayToken && ryzeInArea) armRyzeAutoplayUnlock();
        });
      } else {
        armRyzeAutoplayUnlock();
      }
    } else if (!isRyzePage && wasRyzePage.current) {
      // RYZE 영역 완전 이탈 — 다음 재진입 때 히어로가 다시 재생되도록 리셋
      ryzeHeroPlayed = false;
    }
    if (!isRyzePage && wasRyzePage.current) {
      // RYZE 영역 이탈 — 뚝 끊지 않고 ~1초 페이드아웃 후 정지(재생 중이던 곡 전부)
      ryzeInArea = false;
      ryzeDucked = false;
      disarmRyzeAutoplayUnlock();
      ryzePlayToken++;
      setRyzeBgmState({ playing: false, waiting: false });
      ryzeAudios.forEach((a, i) => {
        if (a && (!a.paused || a._fadeTimer)) {
          fadeRyzeAudio(a, 0, RYZE_BGM_LEAVE_FADE_MS, () => { a.pause(); rewindRyzeAudio(a, i); });
        }
      });
    }
    wasRyzePage.current = isRyzePage;
  }, [isRyzePage]);

  // RYZE 영역 안에서 챕터 화면이 바뀔 때 곡을 맞춘다. 재생 중이면 크로스페이드로 전환하고,
  // 사용자가 정지해 둔 상태면 소리는 내지 않은 채 선택된 곡만 바꿔 둔다(다시 재생하면 그 곡).
  // 영역 진입 시점의 곡은 위 effect가 이미 sectionTrack으로 맞추므로 그땐 아무것도 안 한다.
  useEffect(() => {
    if (!isRyzePage || ryzeBgmState.track === sectionTrack) return;
    if (ryzeBgmState.playing) selectRyzeBgmTrack(sectionTrack, { resume: true });
    else setRyzeBgmState({ track: sectionTrack });
  }, [isRyzePage, sectionTrack]);

  // 다른 탭/창으로 이탈하면 완전히 일시정지, 돌아오면 이어서 재생.
  // 예전엔 muted만 토글했는데, 백그라운드 상태에서도 오디오 디코딩·루프 재시작은 계속 진행되다 보니
  // (특히 루프 이음매에서) 브라우저/OS에 따라 muted가 반영되는 타이밍이 살짝 어긋나며 "뚝뚝"거리는
  // 클릭음이 새어나오는 경우가 있었다. 아예 pause()로 디코딩 자체를 멈추면 이 문제가 원천적으로
  // 사라진다 — 였는데, 창을 "최소화"할 때는 Windows/Chrome 조합에 따라 최소화 애니메이션 도중
  // visibilitychange가 hidden→visible→hidden처럼 순간적으로 여러 번(플리커) 발생하는 경우가
  // 있고, 그때마다 곧바로 pause/play를 그대로 따라가다 보니 아주 짧게 재생됐다 멈추는 게
  // 반복되며 오히려 "뚝뚝"거리는 소리로 들렸다. 실제 상태가 바뀐 뒤 200ms 동안 더 이상 바뀌지
  // 않을 때만(디바운스) 적용해 이 플리커를 걸러낸다.
  useEffect(() => {
    let debounceTimer: number | undefined;
    const apply = () => {
      if (document.hidden) {
        wasPlayingBeforeHide.current = ryzeBgmState.playing;
        // 진행 중이던 페이드도 같이 취소하고 전부 즉시 멈춘다(백그라운드에선 페이드가 의미 없다).
        ryzeAudios.forEach((a) => {
          if (!a) return;
          if (a._fadeTimer) { window.clearInterval(a._fadeTimer); a._fadeTimer = undefined; }
          a.pause();
        });
      } else if (wasRyzePage.current && wasPlayingBeforeHide.current) {
        // 숨겨지기 직전 사용자 의도상 재생 중이었고, 현재 RYZE 영역에 있을 때만(영역을 이미
        // 떠났다면 wasRyzePage가 false라 재개하지 않는다) 지금 선택된 곡을 이어서 재생한다 —
        // 사용자가 직접 정지해둔 상태는 건드리지 않는다.
        playRyzeTrackWithFade(ryzeBgmState.track);
      }
    };
    const onVisibility = () => {
      if (debounceTimer) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(apply, 200);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (debounceTimer) window.clearTimeout(debounceTimer);
    };
  }, []);
}

// RYZE BGM 재생/정지 토글 버튼 — skiper-ui.com/v1/skiper25 "Music Toggle Button"의
// 마이크로 인터랙션(호버/탭 시 패딩이 스프링으로 늘어나는 알약 모양 버튼, 재생 중엔
// 100ms마다 무작위 높이로 흔들리는 5개의 웨이브폼 바, 정지 시 모든 바가 최소 높이로
// 가라앉는 스프링 애니메이션)을 그대로 재현한다. 다만 자체 오디오를 새로 재생하는 대신
// 이미 떠 있는 RYZE BGM 싱글턴(ryzeBgm)의 재생/일시정지를 그대로 토글한다.
// 채워진 알약(pill) 배경 자체가 "PLANNING"/"Back to Work" 텍스트와 같은 방식으로 반전된다 —
// 이 토글이 놓인 화면 모서리가 어두운 배경이면 onDarkBg=true를 넘겨, 알약은 밝은색(#F9FAFB)+
// 바는 어두운색(#0A0A0A)으로, 아니면(밝은 배경) 알약은 어두운색(#0A0A0A)+바는 밝은색(#F9FAFB)으로
// 자동으로 대비를 맞춘다(둘 다 항상 서로 반대색이라 대비가 깨지지 않는다).
export const RyzeMusicToggle: React.FC<{ onDarkBg?: boolean }> = ({ onDarkBg = false }) => {
  const bgColor = onDarkBg ? '#F9FAFB' : '#0A0A0A';
  const color = onDarkBg ? '#0A0A0A' : '#F9FAFB';
  const BARS = 5;
  const getRandomHeights = () => Array.from({ length: BARS }, () => Math.random() * 0.8 + 0.2);
  const [heights, setHeights] = useState<number[]>(() => Array(BARS).fill(0.1));
  // 재생 상태는 BGM 플레이어의 공용 상태(useRyzeBgmState)를 그대로 구독한다 — 곡 전환/정지에
  // 페이드가 걸려 있어 audio.paused만으론 막대 애니메이션 시점을 정확히 못 정하기 때문.
  const { playing, waiting } = useRyzeBgmState();
  // 재생을 요청했어도 소리가 아직 안 났다면(파일을 받는 중 등) 막대는 멈춰 있는다.
  const isPlaying = playing && !waiting;

  useEffect(() => {
    if (isPlaying) {
      const waveformIntervalId = window.setInterval(() => setHeights(getRandomHeights()), 100);
      return () => window.clearInterval(waveformIntervalId);
    }
    setHeights(Array(BARS).fill(0.1));
  }, [isPlaying]);

  return (
    <motion.div
      onClick={toggleRyzeBgm}
      initial={{ padding: '11px 11px ' }}
      whileHover={{ padding: '15px 18px ' }}
      whileTap={{ padding: '15px 18px ' }}
      transition={{ duration: 1, bounce: 0.6, type: 'spring' }}
      className="cursor-pointer rounded-full transition-colors duration-300"
      style={{ backgroundColor: bgColor }}
      aria-label={playing ? 'Pause music' : 'Play music'}
      role="button"
    >
      {/* 여기에 exit를 넣지 않는다 — 자기만의 AnimatePresence가 없어서 페이지 전환(AppRoutes)의 exit로 등록된다.
          페이지가 사라지는 중에 이 버튼이 처음 나타나면(RYZE 첫 애니메이션 도중 뒤로 가기) 끝나지 않는 exit를
          기다리느라 다음 화면이 뜨지 않고 검은 화면에서 멈춘다. 사라지는 모습은 페이지 페이드아웃이 처리한다. */}
      <motion.div
        initial={{ opacity: 0, filter: 'blur(4px)' }}
        animate={{ opacity: 1, filter: 'blur(0px)' }}
        transition={{ type: 'spring', bounce: 0.35 }}
        className="flex h-[15px] w-full items-center gap-1 rounded-full"
      >
        {heights.map((height, index) => (
          <motion.div
            key={index}
            className="rounded-full transition-colors duration-300"
            style={{ backgroundColor: color, width: onDarkBg ? 1.6 : 1 }}
            initial={{ height: 1 }}
            animate={{ height: Math.max(3, height * 12) }}
            transition={{ type: 'spring', stiffness: 300, damping: 10 }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
};

// 메인 홈(RyzeProjectsSection)에서만 있던 "호버하면 왼쪽에 곡명이 뜨는" 기능 — 다른 RYZE
// 화면(Overview/Planning)의 토글에도 똑같이 필요해서 여기로 옮겨 공유한다. 라벨 색은 토글의
// 알약(pill) 색과 같은 방향으로(onDarkBg에 따라 #0A0A0A/#F9FAFB) 반전해, 배경이 밝든
// 어둡든 항상 또렷이 읽히게 한다. 바깥에서 굳이 64×56 박스로 다시 감쌀 필요 없도록 그 박스도
// 내부에 포함한다 — 호출부는 위치(fixed/absolute + top/right)만 잡아주면 된다.
//
// 곡 목록은 "스크롤 프리뷰(scroll peek)" 기법의 세로 캐러셀이다 — 지금 재생 중인 곡이 토글
// 바로 옆 자리에 온전히 놓이고, 그 위/아래 이웃 곡은 윗/아랫부분만 살짝 걸쳐 보이게(위아래로
// 페이드되는 마스크) 잘라 "위/아래에 더 있다"는 걸 암시한다(+ 까딱이는 화살표 = scroll signal).
// 곡을 고르면 목록 전체가 위/아래로 슬라이드해, 고른 곡은 토글 옆 자리로 들어오고 이전에
// 재생하던 곡은 그 위(또는 아래)로 밀려나 걸쳐 보이는 상태가 된다. 보이는 곡은 눌러서 재생한다.
// 호버 영역이 끊기지 않게 목록은 토글 박스에 바로 붙여(오른쪽 padding 12px) 둔다.
const RYZE_BGM_ROW_H = 22;
// 이웃 곡이 걸쳐 보이는 높이 = PEEK_H - ROW_GAP. 예전엔 16-6=10px뿐이라 글자(약 12px)가 절반도
// 안 보여 읽히지 않았다 — 지금은 20-3=17px라 글자 전체가 보이고 아래쪽만 살짝 페이드된다.
const RYZE_BGM_ROW_GAP = 8;
const RYZE_BGM_PEEK_H = 25;
// 창(window) 높이 = 위 peek + 활성 곡 행 + 아래 peek. 활성 곡 행의 세로 중심이 토글(64×56 박스의
// 중심 y=28)과 같은 높이에 오도록 창의 top을 잡는다.
const RYZE_BGM_PANEL_H = RYZE_BGM_PEEK_H + RYZE_BGM_ROW_H + RYZE_BGM_PEEK_H;
const RYZE_BGM_PANEL_TOP = 28 - RYZE_BGM_PEEK_H - RYZE_BGM_ROW_H / 2;
// 마스크로 사라지는 구간은 위·아래 각 4px로 짧게 — 걸쳐 보이는 이웃 곡 글자가 읽히게 한다.
const RYZE_BGM_PEEK_MASK = 'linear-gradient(to bottom, transparent 0, #000 4px, #000 calc(100% - 4px), transparent 100%)';

const RyzeBgmTrackList: React.FC<{ inkColor: string }> = ({ inkColor }) => {
  const { track } = useRyzeBgmState();
  const last = RYZE_BGM_TRACKS.length - 1;
  // focus = 지금 토글 옆 자리에 "보고 있는" 곡. 재생 중인 곡(track)과는 별개다 — 마우스 휠로
  // 목록을 위아래로 넘겨 보다가(focus만 이동) 마음에 드는 곡을 눌러야 그 곡이 재생된다. 처음엔
  // 재생 중인 곡에서 시작하고, 곡이 실제로 바뀌면(클릭 등) 그 곡으로 따라간다.
  const [focus, setFocus] = useState(track);
  useEffect(() => setFocus(track), [track]);
  // 곡 순서는 고정(RYZE_BGM_TRACKS 배열 순서)이고, focus 곡이 창의 가운데 슬롯(위 peek 높이만큼 내려온 자리)에
  // 오도록 줄 전체를 위/아래로 슬라이드한다 — 이전 곡은 위(또는 아래)로 밀려나 걸쳐 보이는
  // 상태로 남고, 고른 곡이 토글 옆 자리로 올라온다.
  const stripY = RYZE_BGM_PEEK_H - focus * (RYZE_BGM_ROW_H + RYZE_BGM_ROW_GAP);

  // 마우스 휠 — 목록 위에서 굴리면 한 번에 한 곡씩 넘긴다. React의 onWheel은 passive라
  // preventDefault가 안 먹어서(페이지 스냅 스크롤/일반 스크롤로 새버림) 네이티브 리스너를
  // passive:false로 직접 달고, stopPropagation으로 window의 스냅 스크롤 핸들러까지 막는다.
  // 휠은 짧은 시간에 여러 번 발생하므로 휠 제스처 게이트로 한 번의 굴림/스와이프가 한 곡만 넘기게 한다.
  const windowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = windowRef.current;
    if (!el) return;
    const gate = createRyzeWheelGate();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // 220ms 쿨다운만으로는 트랙패드 관성이 곡을 여러 개 건너뛰게 했다 — 한 스와이프 = 한 곡.
      if (Math.abs(e.deltaY) < 4 || !gate.accepts(e)) return;
      gate.consume(220);
      setFocus((f) => Math.min(last, Math.max(0, f + (e.deltaY > 0 ? 1 : -1))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [last]);

  return (
    <div className="relative">
      <div
        ref={windowRef}
        style={{ height: RYZE_BGM_PANEL_H, overflow: 'hidden', maskImage: RYZE_BGM_PEEK_MASK, WebkitMaskImage: RYZE_BGM_PEEK_MASK }}
      >
        <motion.div
          className="flex flex-col"
          style={{ gap: RYZE_BGM_ROW_GAP }}
          initial={false}
          animate={{ y: stripY }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        >
          {RYZE_BGM_TRACKS.map((t, i) => (
            <motion.button
              key={t.label}
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              onClick={() => {
                selectRyzeBgmTrack(i);
                setFocus(i);
              }}
              className="relative text-right text-[10px] md:text-xs uppercase tracking-[0.08em] font-semibold whitespace-nowrap cursor-pointer transition-opacity duration-300 hover:!opacity-70"
              style={{
                height: RYZE_BGM_ROW_H,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                transformOrigin: 'center center',
                color: inkColor,
                // 재생 중인 곡만 또렷하게, 나머지는 옅게(예전 0.75 → 0.38)
                opacity: i === track ? 1 : 0.38,
              }}
            >
              {/* 재생 중인 곡 표시 — 휠로 다른 곡을 넘겨 보는 중에도 어느 곡이 재생 중인지 알 수 있게 */}
              {i === track && (
                <motion.span
                  className="absolute rounded-full"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  style={{ right: -10, top: '50%', width: 4, height: 4, marginTop: -2, backgroundColor: inkColor }}
                />
              )}
              {t.label}
            </motion.button>
          ))}
        </motion.div>
      </div>
      {/* scroll signal — 위/아래에 더 있는 곡이 있을 때만, 걸쳐 보이는 글자와 겹치지 않게 창 바깥
          (위는 -10px, 아래는 +10px)에 까딱이는 화살표를 둔다. */}
      <AnimatePresence>
        {focus < last && (
          <div key="down" className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ top: RYZE_BGM_PANEL_H + 10, color: inkColor }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6, y: [0, 3, 0] }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 0.2 }, y: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' } }}
            >
              <ChevronDown size={12} strokeWidth={2.5} />
            </motion.div>
          </div>
        )}
        {focus > 0 && (
          <div key="up" className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ top: -22, color: inkColor }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6, y: [0, -3, 0] }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 0.2 }, y: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' } }}
            >
              <ChevronUp size={12} strokeWidth={2.5} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// 색 규칙: 토글 바로 뒤에 실제로 그려진 화면(이미지/영상 픽셀·배경색)의 밝기를 실시간으로 읽어
// (useRyzeBackdropIsDark — Next 버튼과 같은 감지기) 어두우면 밝은 알약, 밝으면 어두운 알약으로
// 자동 반전한다. 호출부가 화면별로 따로 정해주던 onDarkBg는 이제 "첫 측정 전 초기값"일 뿐이다.
// 단, lockColor를 주면 자동 반전을 끄고 onDarkBg 값 그대로 색을 고정한다(예: Work 목록은 항상 하얀 알약).
export const RyzeMusicToggleWithLabel: React.FC<{ onDarkBg?: boolean; lockColor?: boolean }> = ({ onDarkBg = true, lockColor = false }) => {
  const [hovered, setHovered] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const measuredDark = useRyzeBackdropIsDark(rootRef, onDarkBg);
  const isDarkBackdrop = lockColor ? onDarkBg : measuredDark;
  const inkColor = isDarkBackdrop ? '#F9FAFB' : '#0A0A0A';
  return (
    // select-none: 곡명/토글은 일반 텍스트라 클릭하면 브라우저가 그 자리에 선택(캐럿) 위치를 만들어
    // 깜빡이는 커서가 뜬다 — 선택 자체를 막아 없앤다.
    <div ref={rootRef} className="relative select-none" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <AnimatePresence>
        {hovered && (
          <motion.div
            key="tracks"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ type: 'spring', stiffness: 340, damping: 26 }}
            className="absolute"
            style={{ right: 64, top: RYZE_BGM_PANEL_TOP, paddingRight: 12 }}
          >
            <RyzeBgmTrackList inkColor={inkColor} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-center" style={{ width: 64, height: 56 }}>
        <RyzeMusicToggle onDarkBg={isDarkBackdrop} />
      </div>
    </div>
  );
};

// ── 버튼 뒤 화면 밝기 실시간 감지 ──────────────────────────────────────────────
// 음악 토글은 화면(섹션)별로 "이 모서리가 어두운지"를 표로 적어두고 반전했지만, Next 버튼은
// 사진 갤러리·캐러셀처럼 스크롤할 때마다 뒤 배경이 계속 바뀌는 자리에 상시 떠 있어 표로는 맞출
// 수 없다. 그래서 버튼 중심 바로 뒤에 실제로 그려진 것(이미지/영상의 픽셀, 또는 배경색)을
// 직접 읽어 밝기(0=검정 ~ 1=흰색)를 계산한다.
const RYZE_PROBE_CLASS = 'ryze-backdrop-probing';
let ryzeProbeStyleInjected = false;
const ensureRyzeProbeStyle = () => {
  if (ryzeProbeStyleInjected) return;
  ryzeProbeStyleInjected = true;
  // elementsFromPoint는 pointer-events:none 요소(배경 사진 대부분)를 건너뛰므로, 측정하는
  // 그 순간에만 모든 요소를 잡히게 만든다.
  const el = document.createElement('style');
  el.textContent = `html.${RYZE_PROBE_CLASS} * { pointer-events: auto !important; }`;
  document.head.appendChild(el);
};

const parseRgba = (c: string): [number, number, number, number] | null => {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
};
const lumaOf = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

// 이미지마다 작게 줄인 캔버스를 한 번만 만들어 재사용한다(매번 원본을 그리면 무겁다).
const ryzeSampleCanvases = new WeakMap<HTMLImageElement, { ctx: CanvasRenderingContext2D; w: number; h: number } | null>();
const sampleMediaLuma = (el: HTMLImageElement | HTMLVideoElement, x: number, y: number): number | null => {
  const isVideo = el instanceof HTMLVideoElement;
  const nw = isVideo ? el.videoWidth : (el as HTMLImageElement).naturalWidth;
  const nh = isVideo ? el.videoHeight : (el as HTMLImageElement).naturalHeight;
  if (!nw || !nh) return null;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  // object-fit(cover/contain/fill)을 반영해 화면 좌표 → 원본 이미지 좌표로 바꾼다(가운데 정렬 가정).
  const fit = getComputedStyle(el).objectFit;
  let sx: number, sy: number;
  if (fit === 'cover' || fit === 'contain') {
    const k = fit === 'cover' ? Math.max(rect.width / nw, rect.height / nh) : Math.min(rect.width / nw, rect.height / nh);
    sx = (x - rect.left - (rect.width - nw * k) / 2) / k;
    sy = (y - rect.top - (rect.height - nh * k) / 2) / k;
  } else {
    sx = ((x - rect.left) / rect.width) * nw;
    sy = ((y - rect.top) / rect.height) * nh;
  }
  if (sx < 0 || sy < 0 || sx >= nw || sy >= nh) return null;
  try {
    let ctx: CanvasRenderingContext2D | null;
    let cw: number, ch: number;
    if (isVideo) {
      // 영상은 프레임이 계속 바뀌므로 캐시 없이 지금 프레임의 작은 사본을 그린다.
      cw = 64; ch = Math.max(1, Math.round((64 * nh) / nw));
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      ctx = c.getContext('2d', { willReadFrequently: true });
      ctx?.drawImage(el, 0, 0, cw, ch);
    } else {
      let cached = ryzeSampleCanvases.get(el as HTMLImageElement);
      if (cached === undefined) {
        const w = 128, h = Math.max(1, Math.round((128 * nh) / nw));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const cx = c.getContext('2d', { willReadFrequently: true });
        if (cx) cx.drawImage(el, 0, 0, w, h);
        cached = cx ? { ctx: cx, w, h } : null;
        ryzeSampleCanvases.set(el as HTMLImageElement, cached);
      }
      if (!cached) return null;
      ctx = cached.ctx; cw = cached.w; ch = cached.h;
    }
    if (!ctx) return null;
    // 버튼 크기 정도의 주변(원본 기준 ±3%)을 평균 내 한 점의 잡티에 흔들리지 않게 한다.
    const px = Math.floor((sx / nw) * cw), py = Math.floor((sy / nh) * ch);
    const r = Math.max(1, Math.round(cw * 0.03));
    const x0 = Math.max(0, px - r), y0 = Math.max(0, py - r);
    const d = ctx.getImageData(x0, y0, Math.min(cw - x0, r * 2), Math.min(ch - y0, r * 2)).data;
    let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { sum += lumaOf(d[i], d[i + 1], d[i + 2]); n++; }
    return n ? sum / n : null;
  } catch {
    return null; // 다른 출처 이미지 등으로 픽셀을 읽을 수 없는 경우
  }
};

// (x, y) 지점 뒤에 보이는 화면의 밝기. 위에서부터 내려가며 반투명 배경색은 섞고, 불투명한
// 배경색이나 이미지/영상을 만나면 멈춘다. ignore 요소(버튼 자신)와 그 안쪽은 건너뛴다.
const measureRyzeBackdropLuma = (x: number, y: number, ignore: HTMLElement | null): number => {
  ensureRyzeProbeStyle();
  const root = document.documentElement;
  root.classList.add(RYZE_PROBE_CLASS);
  let stack: Element[] = [];
  try { stack = document.elementsFromPoint(x, y); } finally { root.classList.remove(RYZE_PROBE_CLASS); }
  let acc = 0, remaining = 1; // 위 레이어부터 누적한 밝기와 아직 비쳐 보이는 비율
  for (const el of stack) {
    if (ignore && (el === ignore || ignore.contains(el))) continue;
    if ((el as HTMLElement).closest?.('[data-ryze-probe-ignore]')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement) {
      const l = sampleMediaLuma(el, x, y);
      if (l !== null) return acc + remaining * l;
      continue;
    }
    const bg = parseRgba(cs.backgroundColor);
    if (bg && bg[3] > 0) {
      const l = lumaOf(bg[0], bg[1], bg[2]);
      acc += remaining * bg[3] * l;
      remaining *= 1 - bg[3];
      if (remaining < 0.05) return acc;
    }
  }
  return acc + remaining * 0.04; // 끝까지 아무것도 없으면 사이트 기본 배경(#0A0A0A)
};

// ref 요소 뒤 화면이 어두운지 실시간으로 추적한다 — 스크롤/리사이즈 때, 그리고 캐러셀·영상처럼
// 스크롤 없이도 바뀌는 화면을 위해 0.4초마다 다시 잰다. 경계값 근처에서 깜빡이지 않도록
// 어두움→밝음은 0.58 이상, 밝음→어두움은 0.42 이하일 때만 바꾼다(히스테리시스).
export function useRyzeBackdropIsDark(ref: React.RefObject<HTMLElement | null>, initial = true) {
  const [isDark, setIsDark] = useState(initial);
  const isDarkRef = useRef(initial);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const luma = measureRyzeBackdropLuma(r.left + r.width / 2, r.top + r.height / 2, el);
      const next = isDarkRef.current ? luma < 0.58 : luma < 0.42;
      if (next !== isDarkRef.current) {
        isDarkRef.current = next;
        setIsDark(next);
      }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // 이미지가 늦게 로드되며 뒤 화면이 바뀌는 경우도 잡는다.
    window.addEventListener('load', schedule, true);
    const timer = window.setInterval(schedule, 400);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('load', schedule, true);
      window.clearInterval(timer);
    };
  }, [ref]);
  return isDark;
}

// "다음으로" 버튼 — 01 Overview → 02 Work → 챕터들 → 03 → 04로 이어지게 하는 상시 버튼.
// 위치: 사이트 공용 "맨 위로" 원형 버튼(App.tsx ScrollToTopButton: right 32px, bottom 32px,
// 48×48) 바로 위에, 오른쪽 끝을 그 버튼과 맞춰 둔다(bottom 32 + 48 + 간격 12 = 92px).
// 형태: 음악 토글과 같은 꽉 찬 알약 — 뒤 화면이 어두우면 밝은 알약(#F9FAFB)+검정 글자,
// 밝으면 검정 알약(#0A0A0A)+밝은 글자로 실시간 반전한다(useRyzeBackdropIsDark).
// 글자: 위 작은 안내줄(카드 라벨 "No 02 — The Craft" 톤) + 아래 목적지 이름(대문자, 넓은 자간).
// 크기·위치를 바꾸려면 아래 RYZE_NEXT_BTN_* 값만 고치면 된다.
const RYZE_NEXT_BTN_RIGHT = 32;   // 맨 위로 버튼과 오른쪽 끝 맞춤(px)
const RYZE_NEXT_BTN_BOTTOM = 100; // 맨 위로 버튼(32 + 48) 위로 20px 띄움(px)
// 맨 위로 버튼이 없는 화면(Overview 등)에서는 그 버튼 자리(아래 32px)에 둔다.
export const RYZE_NEXT_BTN_BOTTOM_NO_TOPBTN = 32;
export const RyzeNextLink: React.FC<{
  kicker: string;       // 작은 안내줄 — 예: "Next — No 02 The Craft"
  label: string;        // 목적지 이름 — 예: "Work"
  onClick: () => void;
  delay?: number;       // 나타날 때 지연(초)
  bottom?: number;      // 아래 여백(px) — 기본은 맨 위로 버튼 위
}> = ({ kicker, label, onClick, delay = 0, bottom = RYZE_NEXT_BTN_BOTTOM }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const onDark = useRyzeBackdropIsDark(ref);
  // 페이지 맨 끝(마지막 화면)까지 스크롤했을 때만 나타난다. 스크롤이 없는 짧은 화면은 항상 보인다.
  const visible = useRyzeReachedEnd();
  const bg = onDark ? '#F9FAFB' : '#0A0A0A';
  const fg = onDark ? '#0A0A0A' : '#F9FAFB';
  return (
    <motion.button
      ref={ref}
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 12 }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: visible ? delay : 0, scale: { type: 'spring', bounce: 0.5, duration: 0.6 } }}
      className={`fixed z-50 cursor-pointer rounded-full flex items-center gap-3 pl-5 pr-3 py-3 uppercase text-left transition-colors duration-300 shadow-[0_6px_24px_rgba(0,0,0,0.12)] ${visible ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{ right: RYZE_NEXT_BTN_RIGHT, bottom, backgroundColor: bg, color: fg, fontFamily: RYZE_FONT }}
      aria-label={`${kicker}: ${label}`}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      {/* 안내줄(kicker)은 화면에 표시하지 않고 스크린리더용 aria-label에만 남긴다. */}
      <span className="text-[12px] leading-none tracking-widest font-semibold">{label}</span>
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center transition-colors duration-300"
        style={{ backgroundColor: fg, color: bg }}
      >
        <ArrowRight className="w-3 h-3" />
      </span>
    </motion.button>
  );
};

// 문서 맨 아래(마지막 화면)에 도달했는지 — 남은 스크롤 거리가 화면 높이의 threshold 배
// 이하이면 true. 스크롤이 없는 짧은 페이지는 항상 true.
export function useRyzeReachedEnd(threshold = 0.35) {
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const check = () => {
      const doc = document.documentElement;
      const remaining = doc.scrollHeight - (window.scrollY + window.innerHeight);
      setReached(remaining <= window.innerHeight * threshold);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    // 이미지가 늦게 로드되며 문서 길이가 바뀌는 경우까지 반영
    const ro = new ResizeObserver(check);
    ro.observe(document.body);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
      ro.disconnect();
    };
  }, [threshold]);
  return reached;
}

// (RyzeWorkChapterDetail.tsx에서 이동) Brand & Visuals 갤러리·Planning·AI Workflow가 함께 쓴다.
// 스크롤 진행률 표시 — "스크롤이 가능하다"와 "얼마나 남았다"를 한 번에 보여주는 얇은 세로
// 트랙+썸(thumb). 트랙(옅은 톤, 전체 스크롤 가능 범위)은 항상 화면에 고정돼 있고, 그 위의
// 썸(진한 톤)은 뷰포트가 전체 문서에서 차지하는 비율만큼의 길이로, 스크롤한 위치에 맞춰
// 위→아래로 움직인다. 브라우저 기본 스크롤바와 같은 원리라 설명 없이도 바로 이해된다.
export const RYZE_SCROLL_PROGRESS_TRACK_H = 280; // px — h-[280px]와 반드시 같은 값이어야 한다.

export const RyzeScrollProgress: React.FC<{
  color: string;
  rightClassName?: string;
  // 트랙 위치를 right 클래스 대신 직접 지정할 때(예: Brand 갤러리 컬럼 바로 옆) — 주면 right 클래스는 무시된다.
  style?: React.CSSProperties;
  thumbColor?: string;
  sectionLimit?: number;
  forceHidden?: boolean;
}> = ({
  color,
  rightClassName = 'right-6 md:right-12',
  style,
  thumbColor = '#0A0A0A',
  sectionLimit,
  forceHidden = false,
}) => {
  const [visible, setVisible] = useState(false); // 스크롤할 내용이 있을 때만 표시
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 스크롤 위치(progress)는 매 프레임 바뀌는 값이라, 이걸 React state로 들고 있으면
    // setState → 리렌더 → 커밋을 스크롤 중 계속 반복하게 되어 미세한 버벅임의 원인이 된다.
    // (requestAnimationFrame으로 호출 빈도를 프레임당 1회로 줄여도, 리액트 리렌더 자체의
    // 비용은 여전히 남는다.) 그래서 progress는 state로 두지 않고, ref로 잡은 DOM 노드의
    // style.transform/height를 rAF 안에서 직접 바꾼다 — 리렌더 없이 컴포지터 레이어만
    // 갱신되므로(top/height % 대신 transform 사용) 훨씬 매끄럽다.
    //
    // sectionLimit — Planning처럼 한 페이지 안에 화면 단위로 이어 붙인 서로 다른 목차
    // 섹션(문제 정의 / 페르소나 & 저니맵 / ...)이 있을 때, 진행률을 문서 전체 스크롤
    // 높이가 아니라 "지금 속한 섹션이 차지하는 화면 수(sectionLimit)"만으로 계산한다 —
    // 그래야 문제 정의 구간 안에서는 정확히 그 5화면만 기준으로 0~100%가 채워지고, 뒤에
    // 다른 섹션(페르소나 & 저니맵 등)이 이어 붙어도 그만큼 진행률이 끌려가지 않는다.
    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const vh = window.innerHeight;
      const totalH = sectionLimit ? sectionLimit * vh : doc.scrollHeight;
      const scrollable = totalH - vh;
      const hasScroll = scrollable > 0;
      setVisible((prev) => (prev === hasScroll ? prev : hasScroll));
      if (!hasScroll || !thumbRef.current) return;
      const thumbRatio = Math.min(1, vh / totalH);
      const progress = Math.min(1, Math.max(0, window.scrollY / scrollable));
      const thumbH = thumbRatio * RYZE_SCROLL_PROGRESS_TRACK_H;
      const y = progress * (RYZE_SCROLL_PROGRESS_TRACK_H - thumbH);
      thumbRef.current.style.height = `${thumbH}px`;
      thumbRef.current.style.transform = `translateY(${y}px)`;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sectionLimit]);

  // 썸을 잡아 끌면 그만큼 문서가 스크롤된다 — 썸 이동량(px)에 (스크롤 가능한 거리 / 썸이 움직일 수
  // 있는 거리)를 곱해 scrollY로 환산한다. Planning의 네이티브 scroll-snap(mandatory)은 드래그 중
  // 매 프레임 가장 가까운 화면 경계로 끌어당겨 썸이 뚝뚝 끊기므로, 드래그하는 동안만 끄고 놓으면
  // 복구한다(복구되는 순간 가장 가까운 화면 경계로 자연스럽게 안착). 스크롤 → 썸 위치 갱신은
  // 기존 scroll 리스너가 그대로 맡으므로 드래그 코드는 scrollTo만 호출하면 된다.
  const onThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // 지연 로딩 등으로 문서 높이가 마지막 스크롤 이후 바뀌었을 수 있어, 잡는 순간 다시 잰다.
    const doc0 = document.documentElement;
    const vh0 = window.innerHeight;
    const totalH0 = sectionLimit ? sectionLimit * vh0 : doc0.scrollHeight;
    const scrollable = totalH0 - vh0;
    // 트랙이 스케일 레이어 안에 있으면 화면에 그려지는 크기가 280px와 다르다 — 포인터 이동량(화면 px)과
    // 단위를 맞추려고 상수가 아니라 실제로 그려진 트랙/썸 크기에서 이동 가능 거리를 구한다.
    const travel = (e.currentTarget.parentElement?.getBoundingClientRect().height ?? 0) - e.currentTarget.getBoundingClientRect().height;
    if (e.button !== 0 || scrollable <= 0 || travel <= 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const startY = e.clientY;
    const startScroll = window.scrollY;
    const root = document.documentElement;
    root.style.scrollSnapType = 'none';
    document.body.style.userSelect = 'none';
    const onMove = (ev: PointerEvent) => {
      const next = startScroll + ((ev.clientY - startY) * scrollable) / travel;
      window.scrollTo({ top: Math.min(scrollable, Math.max(0, next)), behavior: 'instant' });
    };
    const onEnd = () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onEnd);
      el.removeEventListener('pointercancel', onEnd);
      root.style.scrollSnapType = '';
      document.body.style.userSelect = '';
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onEnd);
    el.addEventListener('pointercancel', onEnd);
  };

  // 예전엔 visible=false일 때 트랙/썸 DOM 자체를 return null로 안 그렸는데, 그러면 마운트 직후
  // useEffect의 첫 update() 호출 시점엔 아직 (visible이 true로 리렌더되기 전이라) thumbRef.current가
  // null이라 썸의 height/transform을 못 정해주고 그냥 빠져나갔다 — 그래서 실제로 스크롤 이벤트가
  // 한 번 발생해야만(다음 update() 호출에서야 비로소 ref가 존재) 썸이 나타나 보이는 버그였다.
  // 이제 DOM은 항상 그려두고 visible만으로 표시 여부를 CSS로 제어해, 마운트 첫 프레임부터
  // thumbRef가 항상 존재하도록 한다.
  //
  // 트랙에 CSS opacity를 직접 주면 그 안의 썸(자식)까지 곱연산으로 함께 옅어져 버려서
  // "짙은 사각형"이 안 보이는 원인이었다 — 트랙은 반투명 배경색(hexToRgba)으로, 썸은
  // 불투명한 원래 색 그대로 둬서 서로 대비가 확실히 나게 분리한다. 썸(짙은 부분)은 페이지
  // 톤(color prop)과 무관하게 항상 #0A0A0A 고정.
  //
  // forceHidden — Planning에서 "문제 정의" 구간을 벗어나(페르소나 & 저니맵 등) 더 이상 이
  // 트랙이 의미 없어질 때, 부모가 아예 언마운트해버리면 트랜지션 없이 뚝 끊겨 사라진다.
  // 그 대신 계속 마운트한 채 opacity만 0으로 내려, 아래 transition-opacity로 부드럽게
  // 사라지게 한다(visible=false로 스크롤할 내용이 없을 때와 동일하게 처리).
  return (
    <div
      className={`hidden md:block fixed ${style ? '' : rightClassName} bottom-24 w-2 h-[280px] pointer-events-none transition-opacity duration-500 ease-out ${visible && !forceHidden ? '' : 'opacity-0'}`}
      style={{ backgroundColor: hexToRgba(color, 0.15), ...style }}
    >
      {/* 트랙은 pointer-events-none이라, 썸만 auto로 켜서 잡을 수 있게 한다. 폭 8px는 잡기 어려워
          좌우로 투명한 터치 영역(-inset-x-3)을 덧댄다. */}
      <div
        ref={thumbRef}
        onPointerDown={onThumbPointerDown}
        className="absolute left-0 top-0 w-2 pointer-events-auto cursor-pointer touch-none"
        style={{ backgroundColor: thumbColor, willChange: 'transform' }}
      >
        <div className="absolute -inset-x-3 inset-y-0" />
      </div>
    </div>
  );
};

// (RyzeOverview.tsx에서 이동) Overview 인트로와 REFLECTION(RyzeReflection.tsx)이 함께 쓰는
// "글줄이 아래에서 위로 올라오는" 마스크 리빌.
// 텍스트 한 줄을 아래에서 위로 밀어올려 등장시키는 마스크 리빌 —
// overflow-hidden 마스크 + 안쪽 레이어의 y 이동 방식이다(opacity는 건드리지 않음).
// "revealed"가 false→true로 바뀌는 순간 한 번만 재생되고, delay로 줄마다 순차적으로 나타난다.
export const RevealUp: React.FC<{
  children: React.ReactNode;
  revealed: boolean;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ children, revealed, delay = 0, className, style }) => (
  <div className={`overflow-hidden ${className || ''}`} style={style}>
    <motion.div
      initial={false}
      animate={{ y: revealed ? '0%' : '100%' }}
      transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1], delay: revealed ? delay : 0 }}
    >
      {children}
    </motion.div>
  </div>
);

// 자동 줄바꿈되는 문단을 "화면에 실제로 접힌 줄" 단위로 쪼개서 한 줄씩 RevealUp을 적용한다.
// 어디서 줄이 접힐지는 폭·폰트에 따라 브라우저가 정하므로 코드에서 미리 알 수 없다 — 그래서
// 보이지 않는 복사본(measure)에 단어를 하나씩 <span>으로 깔아 두고, 각 단어의 세로 위치(offsetTop)가
// 같은 것끼리 묶어 "n번째 줄 = 이 단어들"을 알아낸다. 폰트가 늦게 로드돼 줄바꿈이 달라지면 다시
// 잰다. 줄 수는 onLineCount로 알려줘서, 다음 문단이 이어서 나타날 타이밍(딜레이)을 계산하게 한다.
export const RevealLines: React.FC<{
  text: string;
  revealed: boolean;
  startDelay: number;
  step?: number;
  onLineCount?: (count: number) => void;
}> = ({ text, revealed, startDelay, step = 0.06, onLineCount }) => {
  const measureRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<string[]>([]);
  const words = text.split(' ');

  useLayoutEffect(() => {
    const measure = () => {
      const root = measureRef.current;
      if (!root) return;
      const rows: string[][] = [];
      let lastTop = 0;
      root.querySelectorAll<HTMLElement>('[data-w]').forEach((w) => {
        const top = w.offsetTop;
        if (rows.length === 0 || Math.abs(top - lastTop) > 4) {
          rows.push([]);
          lastTop = top;
        }
        rows[rows.length - 1].push(w.textContent || '');
      });
      const next = rows.map((r) => r.join(' '));
      setLines((prev) => (prev.length === next.length && prev.every((l, i) => l === next[i]) ? prev : next));
    };
    measure();
    document.fonts?.ready.then(measure);
    document.fonts?.addEventListener?.('loadingdone', measure);
    return () => document.fonts?.removeEventListener?.('loadingdone', measure);
  }, [text]);

  useEffect(() => {
    if (lines.length > 0) onLineCount?.(lines.length);
  }, [lines.length, onLineCount]);

  return (
    <div className="relative">
      <div
        ref={measureRef}
        aria-hidden
        style={{ position: 'absolute', left: 0, right: 0, top: 0, visibility: 'hidden', pointerEvents: 'none' }}
      >
        {words.map((w, i) => (
          <React.Fragment key={i}>
            <span data-w>{w}</span>
            {i < words.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </div>
      {lines.map((l, i) => (
        <RevealUp key={i} revealed={revealed} delay={startDelay + i * step} className="whitespace-nowrap">
          {l}
        </RevealUp>
      ))}
    </div>
  );
};
