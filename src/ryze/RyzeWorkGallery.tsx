import React, { useEffect, useRef, useState } from 'react';
import { duckRyzeBgmForVideo, fadeRyzeAudio, getImageUrl, isRyzeImagePrefetched, prefetchRyzeImage, runWhenRyzeIdle, unduckRyzeBgm, useRyzeCompact } from './shared';

// 작업물 갤러리가 있는 챕터(Brand & Visuals, Content Design)가 같이 쓰는 갤러리 — 챕터별로 폴더와
// 파일 목록만 다르고 레이아웃은 같다. 양옆 여백(대지) 색은 챕터 페이지 배경과 같아야 경계가 안
// 보여서 한 곳에서 export한다.
const RYZE_GALLERY_DARK_BG = '#161616';
const RYZE_GALLERY_LIGHT_BG = '#F9FAFB';

// [파일명, 세로 px] 목록 — public/RYZE/<folder> 폴더의 파일을 숫자 순서대로 세로로 이어 붙인다
// (29CM/CGV 상세의 PortfolioImages와 같은 "이미지 이어붙이기" 방식). 세로 값은 가로 3840px
// 기준 비율값이다(실제 파일은 표시 폭 최대 1500px × 레티나 2배에 맞춰 가로 3000px로 줄여 두었다 —
// 비율은 같으므로 이 값은 그대로 둔다. 3000px를 넘는 새 이미지를 넣을 땐 같은 폭으로 줄인다). 세로 값은 lazy 로딩 중에도 레이아웃이 밀리지 않게
// aspect-ratio를 미리 잡아두는 용도다. 영상(.webm/.mp4)은 해상도가 달라(아래 VIDEO_W) 자기
// 비율로 잡는다.
const BX_ITEMS: [string, number][] = [
  ['1.webp', 2492],
  ['2.webp', 1148],
  ['final-color.webm', 1244], // 3번 자리 — 이미지 대신 영상(1670×1244)
  ['4.webp', 3026],
  ['5.webp', 5402],
  ['6.webp', 5446],
  ['7.webp', 7550],
  ['8.webp', 5032],
  ['9.webp', 4532],
  ['10.webp', 2420],
  ['11.webp', 2202],
  ['12.webp', 3880],
  ['13.webp', 3342],
  ['14.webp', 4544],
  ['15.webp', 5270],
  ['16.webp', 5032],
  ['17.webp', 2890],
  ['18.webp', 2594],
  ['19.webp', 2324],
];
const CT_ITEMS: [string, number][] = [
  ['1.webp', 2484],
  ['2.png', 3426],
  ['3.webp', 4342],
  ['4.webp', 2806],
  ['5.webp', 3632],
];
// Content Design의 Result — 위 메인 컬럼 아래에 간격을 두고, 메인 컬럼과 같은 가로 폭 안에 이미지를
// 묶음(group) 단위로 배치한다. 한 묶음은 여러 줄(row)로 이뤄지고, 한 줄의 칸(cell)들은 폭을 똑같이
// 나눠 갖는다. 칸은 이미지 한 장이거나, 이미지 배열(= 그 칸 안에서 위아래로 쌓임)이다. 줄 안/줄
// 사이는 RESULT_GAP_PX, 묶음과 묶음 사이는 RESULT_GROUP_GAP_PX만큼 띄운다. 영상(.mp4/.webm)도
// 같은 칸에 넣을 수 있다. [파일명, 원본 가로 px, 원본 세로 px].
const RESULT_GAP_PX = 20; // 한 묶음 안의 이미지 사이 간격
const RESULT_GROUP_GAP_PX = 160; // Result 묶음과 묶음 사이 간격
const RESULT_TOP_PX = 360; // 메인 컬럼과 Result 사이 간격
// [파일명, 원본 가로 px, 원본 세로 px].
type ResultImg = [string, number, number];
type ResultCell = ResultImg | ResultImg[];
// 격자(grid) 묶음 — 칸 크기가 서로 다른 레이아웃(예: 키 큰 영상 한 개 + 작은 이미지 여러 장)용.
// columns는 CSS grid-template-columns, 항목의 [열, 행]은 CSS grid-column/grid-row 값이다. 칸이 정해진
// 격자에서는 영상/이미지를 칸 크기에 맞춰 채운다(object-fit: cover — 미세한 높이 차이만 잘린다).
type ResultGridItem = { file: string; col: string; row: string };
type ResultGrid = { columns: string; items: ResultGridItem[] };
type ResultGroup = ResultCell[][] | ResultGrid;
const CT_RESULT_GROUPS: ResultGroup[] = [
  // 6번 시리즈 — 3장 한 줄.
  [
    [
      ['6-1.webp', 1720, 9398],
      ['6-2.webp', 1720, 12818],
      ['6-3.webp', 1720, 9728],
    ],
  ],
  // 7번 시리즈 — 3장 한 줄.
  [
    [
      ['7-1.webp', 2160, 5232],
      ['7-2.webp', 2160, 3840],
      ['7-3.webp', 2160, 5050],
    ],
  ],
  // 8번 — 왼쪽 두 열에 8-S 이미지 3장(위 줄 8-S-1·8-S-2, 아래 줄 8-S-3), 오른쪽 한 열에 키 큰 8-1
  // 영상이 두 줄 높이를 다 차지한다. 열 비율은 시안(스틸 폭 : 영상 폭 ≈ 1 : 1.5)을 따른다.
  {
    columns: '1fr 1fr 1.5fr',
    items: [
      // 용량 최적화본 — 8-S는 원본 PNG(총 15.2MB)를 같은 해상도(1792×2400)의 WebP(총 1.1MB, 육안 차이 없음)로,
      // 8-1은 원본(26MB)을 같은 해상도·프레임·음성의 H.264(8.8MB)로 다시 압축했다. 원본 파일은 같은 폴더에 그대로 있다.
      { file: '8-S-1.webp', col: '1', row: '1' },
      { file: '8-S-2.webp', col: '2', row: '1' },
      { file: '8-S-3.webp', col: '1', row: '2' },
      { file: '8-1-web.mp4', col: '3', row: '1 / span 2' },
    ],
  },
  // 9번 시리즈 — 왼쪽 칸에 9-1 한 장, 오른쪽 칸에 9-2·9-3이 위아래로 함께(3분할).
  [
    [
      ['9-1.webp', 3584, 4800],
      [
        ['9-2.webp', 4050, 4784],
        ['9-3.webp', 1792, 2400],
      ],
    ],
  ],
];

// 컬럼 폭 = min(viewport의 widthPct%, maxPx) — 챕터마다 양옆 여백을 따로 조절할 수 있다.
// bg — 양옆 대지 색. 밝은 대지(light)면 챕터 UI(라벨/목차/버튼/인디케이터)의 글자색을 어둡게 반전한다.
const GALLERIES: Record<
  string,
  { folder: string; items: [string, number][]; result?: ResultGroup[]; widthPct: number; maxPx: number; bg: string }
> = {
  'brand-design': { folder: 'RYZE/bx(webp)', items: BX_ITEMS, widthPct: 62, maxPx: 1400, bg: RYZE_GALLERY_DARK_BG },
  'content-design': { folder: 'RYZE/ct(webp)', items: CT_ITEMS, result: CT_RESULT_GROUPS, widthPct: 66, maxPx: 1500, bg: RYZE_GALLERY_DARK_BG },
};
export const hasRyzeGallery = (slug: string) => slug in GALLERIES;
export const getRyzeGalleryBg = (slug: string) => GALLERIES[slug]?.bg;
export const isRyzeGalleryLight = (slug: string) => GALLERIES[slug]?.bg === RYZE_GALLERY_LIGHT_BG;
// 컬럼의 오른쪽 끝 x(실제 뷰포트 px) — 스크롤 인디케이터 바를 컬럼 바로 옆에 붙이는 데 쓴다.
export const getRyzeGalleryRightEdge = (slug: string, vw: number) => {
  const g = GALLERIES[slug];
  return vw / 2 + Math.min((vw * g.widthPct) / 100, g.maxPx) / 2;
};

// 이미지 미리 받기 — 챕터에 들어간 뒤에야 요청이 나가면 첫 화면이 그만큼 늦게 뜬다. 같은 파일을 받는
// 시점만 앞당기는 것이라 총 전송량은 늘지 않는다(C단계의 "나머지 미리 받기"만 안 볼 수도 있는 이미지를
// 더 받는다). 영상은 용량이 커서(최대 27MB) 제외한다.
const galleryImageSrcs = (slug: string): string[] => {
  const g = GALLERIES[slug];
  const files: string[] = g.items.map(([file]) => file);
  g.result?.forEach((group) => {
    if (!Array.isArray(group)) group.items.forEach(({ file }) => files.push(file));
    else group.forEach((row) => row.forEach((cell) => (Array.isArray(cell[0]) ? (cell as ResultImg[]) : [cell as ResultImg]).forEach(([file]) => files.push(file))));
  });
  return files.filter((file) => !isVideo(file)).map((file) => getImageUrl(`${g.folder}/${file}`));
};
// 영상 포스터 — 영상 첫 장면을 캡처한 작은 이미지. 영상이 아직 덜 받아졌을 때 검은 칸 대신 보여서,
// 느린 인터넷에서도 화면이 멈춘 것처럼 보이지 않는다. 새 영상을 넣으면 첫 장면 webp를 같은 폴더에 두고 여기 추가.
const VIDEO_POSTERS: Record<string, string> = {
  'final-color.webm': 'final-color-poster.webp',
  '8-1-web.mp4': '8-1-poster.webp',
};
const galleryPosterSrc = (slug: string, file: string) => {
  const poster = VIDEO_POSTERS[file];
  return poster ? getImageUrl(`${GALLERIES[slug].folder}/${poster}`) : undefined;
};

// 메인 컬럼 영상 미리 받기 — 엘리베이터 화면에서 <video> 요소를 미리 만들어 받기 시작하고, 챕터에
// 들어가면 새 요소를 만들지 않고 이 요소를 그대로 화면에 끼워 넣는다(GalleryWarmVideo). 영상은 이미지와
// 달리 다른 <video>끼리 받아 둔 데이터를 공유한다는 보장이 없어서, 같은 요소를 재사용해야 확실하다.
const ryzeWarmVideos = new Map<string, HTMLVideoElement>();
const getRyzeWarmVideo = (src: string, poster?: string) => {
  let el = ryzeWarmVideos.get(src);
  if (!el) {
    el = document.createElement('video');
    el.muted = true;
    el.loop = true;
    el.playsInline = true;
    el.setAttribute('muted', '');
    el.setAttribute('playsinline', '');
    el.disablePictureInPicture = true;
    el.preload = 'auto';
    if (poster) el.poster = poster;
    el.src = src;
    ryzeWarmVideos.set(src, el);
  }
  return el;
};
const galleryMainVideos = (slug: string) =>
  GALLERIES[slug].items.filter(([file]) => isVideo(file)).map(([file]) => ({
    src: getImageUrl(`${GALLERIES[slug].folder}/${file}`),
    poster: galleryPosterSrc(slug, file),
  }));
// 다른 챕터로 들어가면 그 챕터와 상관없는 영상 받기를 멈춰, 지금 볼 이미지와 대역폭을 다투지 않게 한다.
// (화면에 붙어 있는 영상은 건드리지 않는다.) 다음에 엘리베이터 화면에 오면 다시 받기 시작한다.
let ryzeWarmBlocked = false;
export const stopRyzeGalleryVideoWarm = (keepSlug?: string) => {
  // 엘리베이터에서 시작한 받기 순서가 아직 영상 차례 전이라면, 이후에도 영상을 만들지 않게 막아 둔다.
  ryzeWarmBlocked = !(keepSlug && GALLERIES[keepSlug] && galleryMainVideos(keepSlug).length > 0);
  const keep = new Set(keepSlug && GALLERIES[keepSlug] ? galleryMainVideos(keepSlug).map((v) => v.src) : []);
  ryzeWarmVideos.forEach((el, src) => {
    if (keep.has(src) || el.isConnected) return;
    el.removeAttribute('src');
    el.load();
    ryzeWarmVideos.delete(src);
  });
};
// 영상이 재생을 시작할 만큼 받아졌거나(canplay) 일정 시간이 지나면 다음 받기로 넘어간다.
const VIDEO_WARM_WAIT_MS = 4000;
const waitVideoCanPlay = (el: HTMLVideoElement) =>
  new Promise<void>((resolve) => {
    if (el.readyState >= 3) return resolve();
    const done = () => { el.removeEventListener('canplay', done); clearTimeout(t); resolve(); };
    const t = window.setTimeout(done, VIDEO_WARM_WAIT_MS);
    el.addEventListener('canplay', done);
  });

// B — 엘리베이터 화면(챕터 목록)이나 Work 인트로가 시작되는 시점에 부르는 미리 받기. 순서:
//   1) Brand & Visuals 첫 화면 이미지 2장(작음) — 디코딩까지
//   2) 바로 아래 칸의 영상 — 재생 시작할 만큼 받아질 때까지(최대 VIDEO_WARM_WAIT_MS) 다른 받기를 미룸
//   3) 두 갤러리의 나머지 앞쪽 이미지들(count장씩)
// 영상이 덩치 큰 이미지 뒤에서 기다리지 않게 하려는 순서다.
let ryzeGalleryHeadsStarted = false;
export const prefetchRyzeGalleryHeads = (count = 4) => {
  if (ryzeGalleryHeadsStarted && ryzeWarmVideos.size > 0) return;
  ryzeGalleryHeadsStarted = true;
  ryzeWarmBlocked = false;
  const first = galleryImageSrcs('brand-design').slice(0, 2);
  Promise.all(first.map((src) => prefetchRyzeImage(src, true)))
    .then(() => ryzeWarmBlocked ? undefined : Promise.all(galleryMainVideos('brand-design').map((v) => waitVideoCanPlay(getRyzeWarmVideo(v.src, v.poster)))))
    .then(() => {
      Object.keys(GALLERIES).forEach((slug) => galleryImageSrcs(slug).slice(0, count).forEach((src) => prefetchRyzeImage(src, true)));
    });
};
// C — 챕터에 들어온 뒤 브라우저가 한가할 때 나머지 이미지를 순서대로 한 장씩 받아 캐시에 둔다(동시에 여러 장을
// 받아 지금 보고 있는 이미지와 대역폭을 다투지 않도록 직렬). 디코딩은 하지 않아 메모리를 아낀다.
const useRyzeGalleryPrefetchRest = (slug: string) => {
  useEffect(() => {
    if (!GALLERIES[slug]) return;
    let cancelled = false;
    const idle = (cb: () => void) => runWhenRyzeIdle(cb, 2000);
    const queue = galleryImageSrcs(slug).filter((src) => !isRyzeImagePrefetched(src));
    const next = () => {
      if (cancelled) return;
      const src = queue.shift();
      if (!src) return;
      prefetchRyzeImage(src, false).then(() => idle(next));
    };
    idle(next);
    return () => {
      cancelled = true;
    };
  }, [slug]);
};

// 목차(TOC) 항목 → 클릭 시 스크롤해 갈 갤러리 항목 번호(1부터, 목록 순서 = 화면 순서; 영상 칸도
// 한 칸으로 센다). 목차 UI는 RyzeWorkChapterDetail이 그리고, 여기서는 데이터와 위치 계산만 맡는다.
// image는 메인 컬럼의 N번째 항목, resultGroup는 Result 줄(0부터)의 시작 위치를 가리킨다.
export const RYZE_GALLERY_TOC: Record<string, { label: string; image?: number; resultGroup?: number }[]> = {
  'brand-design': [
    { label: 'Brand Definition', image: 2 },
    { label: 'Logo & Wordmark', image: 8 },
    { label: 'Brand Identity System', image: 10 },
    { label: 'Application', image: 13 },
  ],
  'content-design': [
    { label: 'Content Design System', image: 1 },
    { label: 'Result', resultGroup: 0 },
  ],
};
const galleryItemId = (slug: string, n: number) => `ryze-gallery-${slug}-${n}`;
const galleryResultGroupId = (slug: string, r: number) => `ryze-gallery-${slug}-result-${r}`;
const tocTargetId = (slug: string, item: { image?: number; resultGroup?: number }) =>
  item.resultGroup !== undefined ? galleryResultGroupId(slug, item.resultGroup) : galleryItemId(slug, item.image ?? 1);
export const scrollToRyzeGalleryItem = (slug: string, item: { image?: number; resultGroup?: number }) => {
  const el = document.getElementById(tocTargetId(slug, item));
  if (!el) return;
  window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top, behavior: 'smooth' });
};
// 지금 보고 있는 목차 항목 — 각 항목의 시작 이미지가 화면 위쪽 35% 선에 닿았거나 지나간 것 중
// 마지막 항목. 첫 항목의 이미지보다 위(앞)에서는 첫 항목으로 둔다.
export function useRyzeGalleryActiveToc(slug: string) {
  const toc = RYZE_GALLERY_TOC[slug];
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!toc) return;
    let ticking = false;
    const update = () => {
      const line = window.innerHeight * 0.35;
      let next = 0;
      toc.forEach((item, i) => {
        const el = document.getElementById(tocTargetId(slug, item));
        if (el && el.getBoundingClientRect().top <= line) next = i;
      });
      setActive(next);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [slug, toc]);
  return active;
}

// 소리 있는 영상(withSound)의 재생 음량(0~1) — 페이드인의 목표값. 배경음악(Showroom 기준 1)과의 균형용.
const SOUND_VIDEO_VOLUME = 0.4;
// 페이지 아래쪽 영상의 받기 시작 거리 — 화면 높이의 200%(= 화면 2개) 앞에서 받기 시작한다.
// 도착했는데 아직 멈춰 있으면 늘리고, 데이터를 아끼고 싶으면 줄인다.
const VIDEO_NEAR_MARGIN = '200% 0px';
const IMAGE_W = 3840;
const VIDEO_W = 1670;
const isVideo = (file: string) => file.endsWith('.webm') || file.endsWith('.mp4');

// 영상은 페이지에 들어오자마자 재생하지 않고, 스크롤해서 영상이 화면에 보이는 순간 처음부터
// 재생을 시작한다(첫 재생). 한 번 시작한 뒤에는 멈추지 않고 loop로 계속 반복한다 — 그래서
// 관찰은 첫 재생 때만 필요하고, 시작하면 바로 해제한다. 자동 재생은 브라우저 정책상 muted +
// playsInline이어야 허용된다.
const GalleryVideo: React.FC<{
  id?: string;
  src: string;
  aspect?: string;
  boxShadow?: string;
  preload?: 'auto' | 'metadata';
  // fill — 자기 비율 대신 부모 칸(격자)을 꽉 채운다(object-fit: cover).
  fill?: boolean;
  style?: React.CSSProperties;
  // withSound — 소리가 있는 영상. 화면에 보이는 동안만 소리 포함으로 재생하고(그동안 배경음악은
  // 페이드아웃), 화면을 벗어나면 영상을 멈추고 배경음악을 페이드인으로 이어 재생한다.
  withSound?: boolean;
  poster?: string;
}> = ({ id, src, aspect, boxShadow, preload = 'auto', fill = false, style, withSound = false, poster }) => {
  const ref = useRef<HTMLVideoElement>(null);
  // 미리 받기 — preload="metadata"로 시작한 영상은 화면에 가까워지면(VIDEO_NEAR_MARGIN 안으로 들어오면)
  // 전체 받기로 바꾼다. 페이지 맨 아래 큰 영상을 처음부터 받지 않으면서도, 도착했을 땐 재생할 만큼 받아져 있게.
  useEffect(() => {
    const el = ref.current;
    if (!el || preload === 'auto') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        el.preload = 'auto';
        // preload 값만 바꾸면 브라우저가 이미 멈춘 받기를 다시 시작하지 않아서 load()로 다시 시작시킨다.
        if (el.paused) el.load();
      },
      { rootMargin: VIDEO_NEAR_MARGIN },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [preload]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (withSound) {
      // 소리 영상 — 보이는 동안 재생(들어올 때마다 처음부터), 벗어나면 일시정지. 들어올 때 영상 소리는 페이드인,
      // 나갈 때는 페이드아웃. 소리 있는 자동 재생은 브라우저가 사용자 조작(클릭 등) 이전엔 막을 수
      // 있어서, 막히면 음소거로 재생만 하고 배경음악은 그대로 둔다.
      let visible = false;
      const enter = () => {
        el.currentTime = 0; // 화면에 들어올 때마다 처음부터
        el.muted = false;
        if (el.paused) el.volume = 0;
        el.play().then(
          () => {
            if (!visible) return; // 재생 시작 직전에 이미 화면을 벗어난 경우
            duckRyzeBgmForVideo();
            fadeRyzeAudio(el, SOUND_VIDEO_VOLUME, 900);
          },
          () => {
            el.muted = true;
            el.volume = 1;
            el.play().catch(() => {});
          },
        );
      };
      const leave = () => {
        unduckRyzeBgm();
        fadeRyzeAudio(el, 0, 900, () => el.pause());
      };
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting === visible) return;
          visible = entry.isIntersecting;
          if (visible) enter();
          else leave();
        },
        { threshold: 0.3 },
      );
      io.observe(el);
      return () => {
        io.disconnect();
        if (visible) {
          unduckRyzeBgm();
          el.pause();
        }
      };
    }
    // 소리 없는 영상 — 처음 보일 때 처음부터 재생하고, 화면을 벗어나면 일시정지(안 보이는 동안
    // 영상 디코딩이 CPU/GPU를 계속 쓰지 않게), 다시 들어오면 멈췄던 지점부터 이어서 재생한다.
    let started = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        // isIntersecting은 1px만 걸쳐도 true라서, 30% 이상 보이는지는 비율로 직접 판단한다.
        if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
          if (!started) { el.currentTime = 0; started = true; }
          el.play().catch(() => {});
        } else if (!el.paused) {
          el.pause();
        }
      },
      { threshold: [0, 0.3] },
    );
    io.observe(el);
    return () => { io.disconnect(); el.pause(); };
  }, [withSound]);
  return (
    <video
      id={id}
      ref={ref}
      src={src}
      className={fill ? 'block w-full h-full object-cover select-none' : 'block w-full h-auto select-none'}
      style={{ aspectRatio: aspect, boxShadow, ...style }}
      muted={!withSound}
      loop
      playsInline
      preload={preload}
      poster={poster}
      disablePictureInPicture
    />
  );
};

// 메인 컬럼의 소리 없는 영상 — 엘리베이터 화면에서 미리 받아 둔 <video> 요소(getRyzeWarmVideo)를 이 칸에
// 끼워 넣는다(미리 안 받았으면 여기서 새로 만든다). 재생 규칙은 GalleryVideo의 소리 없는 영상과 같다:
// 30% 이상 보이면 재생, 벗어나면 일시정지. 칸을 떠나도 요소는 버리지 않아, 다시 들어오면 바로 보인다.
const GalleryWarmVideo: React.FC<{ id?: string; src: string; poster?: string; aspect: string }> = ({ id, src, poster, aspect }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const el = getRyzeWarmVideo(src, poster);
    el.className = 'block w-full h-full object-cover select-none';
    host.appendChild(el);
    let started = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
          if (!started) { el.currentTime = 0; started = true; }
          el.play().catch(() => {});
        } else if (!el.paused) {
          el.pause();
        }
      },
      { threshold: [0, 0.3] },
    );
    io.observe(host);
    return () => { io.disconnect(); el.pause(); el.remove(); };
  }, [src, poster]);
  return (
    <div
      id={id}
      ref={box}
      className="w-full"
      style={{ aspectRatio: aspect, backgroundImage: poster ? `url("${poster}")` : undefined, backgroundSize: 'cover' }}
    />
  );
};

// Behance 작업물 페이지처럼 이미지를 화면 폭 가득이 아니라 가운데 컬럼에 두고 양옆에 대지 여백을
// 남긴다. 컬럼 좌우 끝에는 여백과 구분되도록 그림자를 깐다(이미지끼리 이어지는 세로 경계에는
// 그림자가 생기지 않도록 그림자는 개별 이미지가 아니라 컬럼 전체에 한 번만 준다).
export const RyzeWorkGallery: React.FC<{ slug: string }> = ({ slug }) => {
  const gallery = GALLERIES[slug];
  useRyzeGalleryPrefetchRest(slug);
  // 1279px 이하(태블릿·모바일)에서는 양옆 16px만 남기고 화면 폭을 거의 다 쓴다. PC 폭 공식은 그대로.
  const compact = useRyzeCompact();
  if (!gallery) return null;
  const colWidth = compact ? 'calc(100% - 32px)' : `min(${gallery.widthPct}%, ${gallery.maxPx}px)`;
  const shadow = '0 0 10px 0 rgba(0,0,0,0.6), 0 0 3px 0 rgba(0,0,0,0.7)';
  return (
    <div className="w-full flex flex-col items-center pt-24 md:pt-28 pb-32" style={{ backgroundColor: gallery.bg }}>
      <div className="flex flex-col" style={{ width: colWidth, boxShadow: shadow }}>
        {gallery.items.map(([file, h], i) =>
          isVideo(file) ? (
            <GalleryWarmVideo key={file} id={galleryItemId(slug, i + 1)} src={getImageUrl(`${gallery.folder}/${file}`)} poster={galleryPosterSrc(slug, file)} aspect={`${VIDEO_W} / ${h}`} />
          ) : (
            <img
              key={file}
              id={galleryItemId(slug, i + 1)}
              src={getImageUrl(`${gallery.folder}/${file}`)}
              alt=""
              width={IMAGE_W}
              height={h}
              className="block w-full h-auto select-none"
              style={{ aspectRatio: `${IMAGE_W} / ${h}` }}
              loading={i < 2 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
            />
          ),
        )}
      </div>
      {gallery.result && (
        // 메인 컬럼과 같은 폭 안에서 한 줄의 칸들이 같은 너비로 나눠 갖는다(flex-1) — 그림자는 각 이미지에.
        <div className="flex flex-col" style={{ width: colWidth, marginTop: RESULT_TOP_PX, gap: RESULT_GROUP_GAP_PX }}>
          {gallery.result.map((group, g) => (
            <div key={g} id={galleryResultGroupId(slug, g)} className="flex flex-col" style={{ gap: RESULT_GAP_PX }}>
              {!Array.isArray(group) ? (
                <div className="grid" style={{ gridTemplateColumns: group.columns, gap: RESULT_GAP_PX }}>
                  {group.items.map(({ file, col, row }) => {
                    const src = getImageUrl(`${gallery.folder}/${file}`);
                    const place = { gridColumn: col, gridRow: row, boxShadow: shadow };
                    return isVideo(file) ? (
                      <GalleryVideo key={file} src={src} boxShadow={shadow} preload="metadata" fill style={place} withSound poster={galleryPosterSrc(slug, file)} />
                    ) : (
                      <img key={file} src={src} alt="" className="block w-full h-auto select-none" style={place} loading="lazy" decoding="async" draggable={false} />
                    );
                  })}
                </div>
              ) : group.map((row, r) => (
                <div key={r} className="flex items-start" style={{ gap: RESULT_GAP_PX }}>
                  {row.map((cell, c) => {
                    const imgs = Array.isArray(cell[0]) ? (cell as ResultImg[]) : [cell as ResultImg];
                    return (
                      <div key={c} className="flex min-w-0 flex-1 flex-col" style={{ gap: RESULT_GAP_PX }}>
                        {imgs.map(([file, w, h]) =>
                          isVideo(file) ? (
                            // 큰 파일이라 미리 전부 받지 않고(metadata), 화면에 보일 때 재생이 시작되며 받는다.
                            <GalleryVideo key={file} src={getImageUrl(`${gallery.folder}/${file}`)} aspect={`${w} / ${h}`} boxShadow={shadow} preload="metadata" />
                          ) : (
                            <img
                              key={file}
                              src={getImageUrl(`${gallery.folder}/${file}`)}
                              alt=""
                              width={w}
                              height={h}
                              className="block w-full h-auto select-none"
                              style={{ aspectRatio: `${w} / ${h}`, boxShadow: shadow }}
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                            />
                          ),
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
