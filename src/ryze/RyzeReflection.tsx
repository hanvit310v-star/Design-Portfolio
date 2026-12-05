// RYZE 4번째 카드 "REFLECTION"(/projects/4) 화면 — 왼쪽 절반은 사진, 오른쪽은 제목 + 소제목/본문.
// 폰트 규칙(Satoshi, 본문 20px·줄간격 1.6·투명도 0.75, 소제목 20px 굵게, 좌상단 라벨, 좌하단 뒤로가기)은
// Planning 화면을 따르고, 글자가 나타나는 효과는 Overview와 같은 "줄 단위로 아래→위로 올라오는"
// 마스크 리빌(shared.tsx의 RevealUp)을 쓴다. 본문은 RYZE_REFLECTION_SECTIONS에서 나눈 줄 그대로 그린다.
//
// 이 화면은 두 군데서 그려진다:
//  1) 카드 그리드에서 4번 카드를 누르면 — RyzeProjectsSection이 이 화면을 오른쪽에서 밀려 들어오는
//     패널 안에 그리고(글자 리빌까지 그 안에서 재생), 다 끝나면 /projects/4로 주소만 바꾼다.
//  2) /projects/4 라우트 — 위 1)을 거쳐 왔으면 instant(이미 다 나타난 상태)로, 그 밖의 경로(직접 접속,
//     AI Workflow의 Next 버튼)로 왔으면 처음부터 리빌을 재생한다.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { getImageUrl, RevealUp, RYZE_FONT, RyzeDesignScaleLayer, useRyzeCompact, useRyzeDesignMetrics } from './shared';

// ─── 수정하기 쉬운 값들 (2560px 디자인 캔버스 기준) ───────────────────────────────
export const RYZE_REFLECTION_IMAGE = 'RYZE/reflection/with-ai.webp';
export const RYZE_REFLECTION_BG = '#FFFFFF';
const RYZE_REFLECTION_INK = '#0A0A0A';
const IMAGE_W = 1280;        // 왼쪽 사진 폭 — 캔버스(2560)의 절반
const TEXT_GAP = 96;         // 사진 오른쪽 끝 ~ 글 시작까지 간격
const TEXT_TOP = '17.5%';    // 제목의 세로 위치(화면 높이 대비)
const TEXT_WIDTH = 940;      // 제목·소제목 상자 폭 — 본문은 줄을 직접 나누므로 이 폭과 무관
const TITLE_SIZE = 28;       // 제목 글자 크기

// 페이지 전환(카드 그리드 → REFLECTION) — 첨부 영상 재현: 새 화면이 오른쪽에서 들어오고, 기존 화면은
// 왼쪽으로 조금 밀리며 어두워진다. 처음엔 빠르고 끝으로 갈수록 천천히 멈춘다.
export const RYZE_REFLECTION_SLIDE = { duration: 0.9, ease: [0.65, 0.05, 0.2, 1] as const };
export const RYZE_REFLECTION_PUSH_X = '-20%'; // 기존 화면이 밀려나는 거리
export const RYZE_REFLECTION_DIM = 0.45;      // 기존 화면이 어두워지는 정도(검정 덮개 투명도)
export const RYZE_REFLECTION_REVEAL_DELAY = 0.45; // 슬라이드 시작 후 글자가 올라오기 시작하는 시점(초)

const RYZE_REFLECTION_TITLE = 'AI, 디자이너에게 요구되는 본질적 역량';
// 본문은 "한 항목 = 화면의 한 줄"이다. 자동 줄바꿈 없이 여기서 나눈 그대로 줄이 바뀐다.
const RYZE_REFLECTION_SECTIONS: { heading: string; lines: string[] }[] = [
  {
    heading: "1. 'AI를 잘 쓰는가'가 아닌 '무엇을 시킬지 아는가'",
    lines: [
      "AI와 협업하는 디자이너의 역량은 흔히 'AI를 얼마나 잘 다루는가'라는 기능적 숙련도로 평가되곤 합니다.",
      '그러나 툴은 수개월 단위로 교체되고, 누구나 유사한 수준의 결과물을 빠르게 만들어낼 수 있는 환경이 되었습니다.',
      "따라서 더 본질에 가까운 질문은 'AI에게 무엇을 시킬지 아는가'입니다.",
      '차별화의 핵심은 무엇을, 왜 만들어야 하는지 판단하는 기획력과 비판적 사고력에 있습니다.',
    ],
  },
  {
    heading: '2. 좋은 결과물은 명확한 정의에서 시작된다',
    lines: [
      'AI는 주어진 지시의 범위 안에서만 정확하게 작동합니다. 정의가 모호하면 결과물 역시 모호해질 수밖에 없습니다.',
      '디자인 원리와 사용자 이해를 바탕으로 목표와 기준을 먼저 설정하고, 이를 AI가 이해할 수 있는 언어로 구체화하는 것.',
      "이것이 'AI와 함께 일하는' 디자이너의 출발점입니다.",
    ],
  },
  {
    heading: '3. 최종 결정은 디자이너의 몫',
    lines: [
      'AI의 결과물은 외형적 완성도가 높더라도, 그것이 곧 좋은 디자인을 의미하지는 않습니다.',
      '결과물이 의도에 부합하는지 검수하고, 최적의 안을 선택하며, 그 근거를 설명하는 일은 여전히 사람의 영역입니다.',
      '명확히 정의하고, 정확히 지시하며, 올바르게 판단하는 힘이 현시대 디자이너에게 요구되는 가장 본질적인 기본기라고 생각합니다.',
    ],
  },
];
// 줄과 줄 사이 등장 간격(초) — Overview와 같은 값.
const LINE_STEP = 0.06;
// 한 줄이 다 올라오는 데 걸리는 시간(초) — shared.tsx RevealUp의 duration과 같아야 한다.
const LINE_DURATION = 0.7;

type RyzeReflectionProps = {
  instant?: boolean;          // true면 리빌 없이 처음부터 다 나타난 상태로 그린다
  revealDelay?: number;       // 마운트 후 리빌을 시작하기까지(초)
  onBack: () => void;
  onRevealDone?: () => void;  // 마지막 줄까지 다 올라왔을 때
};

// 화면 폭에 따라 PC 화면(RyzeReflectionDesktop, 기존 그대로)과 태블릿·모바일 화면(RyzeReflectionCompact) 중 하나를 그린다.
export const RyzeReflection: React.FC<RyzeReflectionProps> = (props) =>
  useRyzeCompact() ? <RyzeReflectionCompact {...props} /> : <RyzeReflectionDesktop {...props} />;

// ─── 태블릿·모바일 (1279px 이하) ────────────────────────────────────────────────────
// 2560 캔버스를 쓰지 않고 사진 → 제목 → 소제목/본문을 세로로 쌓는다. 본문은 PC처럼 줄을 직접 나누지
// 않고 화면 폭에 맞춰 자동 줄바꿈한다(PC용 줄 목록을 한 문단으로 이어 붙여 쓴다).
// 태블릿(768px 이상)에서는 사진을 왼쪽, 글을 오른쪽에 두는 2단으로 바뀐다.
const COMPACT_FADE = { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const };
const RyzeReflectionCompact: React.FC<RyzeReflectionProps> = ({ instant = false, revealDelay = 0.2, onBack, onRevealDone }) => {
  const [revealed, setRevealed] = useState(instant);
  const onRevealDoneRef = useRef(onRevealDone);
  onRevealDoneRef.current = onRevealDone;
  useEffect(() => {
    if (instant) return;
    const t = window.setTimeout(() => setRevealed(true), revealDelay * 1000);
    const done = window.setTimeout(() => onRevealDoneRef.current?.(), (revealDelay + 1.2) * 1000);
    return () => { window.clearTimeout(t); window.clearTimeout(done); };
  }, [instant, revealDelay]);
  const fade = (i: number) => ({
    initial: instant ? false : { opacity: 0, y: 16 },
    animate: revealed ? { opacity: 1, y: 0 } : undefined,
    transition: { ...COMPACT_FADE, delay: instant ? 0 : i * 0.08 },
  });

  return (
    <section
      className="relative w-full min-h-full md:min-h-screen md:flex"
      style={{ backgroundColor: RYZE_REFLECTION_BG, color: RYZE_REFLECTION_INK, fontFamily: RYZE_FONT }}
    >
      {/* 사진 — 모바일은 위쪽 전체 폭, 태블릿은 왼쪽 40% 고정 */}
      <div className="relative w-full aspect-[4/5] md:aspect-auto md:w-[40%] md:sticky md:top-0 md:h-screen overflow-hidden shrink-0">
        <img
          src={getImageUrl(RYZE_REFLECTION_IMAGE)}
          alt="AI와 함께 일하는 디자이너"
          draggable={false}
          className="absolute object-cover pointer-events-none select-none"
          style={{ left: -1, top: -1, width: 'calc(100% + 2px)', height: 'calc(100% + 2px)' }}
        />
        <span className="absolute left-5 top-5 text-xs font-bold uppercase tracking-widest text-white mix-blend-difference">
          Reflection
        </span>
      </div>

      {/* 글 — 아래 고정된 "Back to RYZE" 버튼에 가리지 않게 아래 여백을 넉넉히 둔다 */}
      <div className="px-6 pt-10 pb-36 md:px-12 md:pt-24 md:flex-1 md:max-w-[720px]">
        <motion.h2 {...fade(0)} className="text-[22px] md:text-[26px] font-bold leading-[1.35]" style={{ letterSpacing: '-0.28px', wordBreak: 'keep-all' }}>
          {RYZE_REFLECTION_TITLE}
        </motion.h2>
        {RYZE_REFLECTION_SECTIONS.map((s, i) => (
          <motion.div key={i} {...fade(i + 1)} className="mt-10 md:mt-12">
            <h3 className="text-[16px] md:text-[18px] font-bold leading-[1.6]" style={{ wordBreak: 'keep-all' }}>{s.heading}</h3>
            <p className="mt-4 text-[15px] md:text-[16px] leading-[1.75]" style={{ opacity: 0.75, wordBreak: 'keep-all' }}>
              {s.lines.join(' ')}
            </p>
          </motion.div>
        ))}
        <button
          onClick={onBack}
          className="group cursor-pointer mt-14 text-xs uppercase tracking-widest font-semibold opacity-70 hover:opacity-100 flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4 rotate-180" /> Back to Main
        </button>
      </div>
    </section>
  );
};

// ─── PC (1280px 이상) — 기존 화면 그대로 ──────────────────────────────────────────────
const RyzeReflectionDesktop: React.FC<RyzeReflectionProps> = ({ instant = false, revealDelay = 0.2, onBack, onRevealDone }) => {
  const { scale, canvasH } = useRyzeDesignMetrics(true);
  const [revealed, setRevealed] = useState(instant);
  // 사진이 이미 받아져 있으면(슬라이드 패널에서 방금 보여줬거나 미리 받아 둔 경우) 처음부터 보이게 한다 —
  // false로 시작하면 이미 떠 있던 사진이 다시 0→1로 페이드인되며 깜빡여 보인다.
  const [imgLoaded, setImgLoaded] = useState(() => {
    const probe = new Image();
    probe.src = getImageUrl(RYZE_REFLECTION_IMAGE);
    return probe.complete && probe.naturalWidth > 0;
  });
  const imgRef = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > 0) setImgLoaded(true);
  }, []);

  useEffect(() => {
    if (instant) return;
    const t = window.setTimeout(() => setRevealed(true), revealDelay * 1000);
    return () => window.clearTimeout(t);
  }, [instant, revealDelay]);

  // 순서대로 줄마다 딜레이를 매긴다(제목 → 소제목1 → 본문1 → 소제목2 → 본문2).
  let lineIndex = 0;
  const nextDelay = () => lineIndex++ * LINE_STEP;
  const titleDelay = nextDelay();
  const sections = RYZE_REFLECTION_SECTIONS.map((s) => {
    const headingDelay = nextDelay();
    const lineDelays = s.lines.map(() => nextDelay());
    return { ...s, headingDelay, lineDelays };
  });
  const totalMs = ((lineIndex - 1) * LINE_STEP + LINE_DURATION) * 1000;
  const totalMsRef = useRef(totalMs);
  totalMsRef.current = totalMs;
  const onRevealDoneRef = useRef(onRevealDone);
  onRevealDoneRef.current = onRevealDone;
  useEffect(() => {
    if (!revealed || instant) return;
    const t = window.setTimeout(() => onRevealDoneRef.current?.(), totalMsRef.current + 50);
    return () => window.clearTimeout(t);
  }, [revealed, instant]);

  return (
    <section className="relative w-full overflow-hidden" style={{ backgroundColor: RYZE_REFLECTION_BG }}>
      <RyzeDesignScaleLayer enabled scale={scale}>
        <div className="relative" style={{ height: Math.round(canvasH), color: RYZE_REFLECTION_INK, fontFamily: RYZE_FONT }}>
          {/* 왼쪽 사진 — 위·왼쪽·아래로 2px씩 넘치게 키워 스케일 반올림으로 모서리에 틈이 생기지 않게 한다. */}
          <motion.img
            ref={imgRef}
            onLoad={() => setImgLoaded(true)}
            src={getImageUrl(RYZE_REFLECTION_IMAGE)}
            alt="AI와 함께 일하는 디자이너"
            initial={false}
            animate={{ opacity: imgLoaded ? 1 : 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            fetchPriority="high"
            decoding="sync"
            draggable={false}
            className="absolute object-cover pointer-events-none select-none"
            style={{ left: -2, top: -2, width: IMAGE_W + 2, height: 'calc(100% + 4px)' }}
          />

          {/* 좌상단 라벨 — Planning의 "PLANNING" 라벨과 같은 규칙(14px 굵게, 대문자, 넓은 자간) */}
          <motion.span
            initial={instant ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: instant ? 0 : revealDelay }}
            className="absolute z-10 text-sm font-bold uppercase tracking-widest"
            style={{ left: 48, top: 40 }}
          >
            Reflection
          </motion.span>

          {/* 오른쪽 글 — 제목 / 소제목 / 본문 */}
          <div className="absolute" style={{ left: IMAGE_W + TEXT_GAP, top: TEXT_TOP, width: TEXT_WIDTH }}>
            <RevealUp revealed={revealed} delay={titleDelay} className="font-bold leading-[1.3]">
              <span style={{ fontSize: TITLE_SIZE, letterSpacing: '-0.28px' }}>{RYZE_REFLECTION_TITLE}</span>
            </RevealUp>
            {sections.map((s, i) => (
              <div key={i} className={i === 0 ? 'mt-14' : 'mt-16'}>
                <RevealUp revealed={revealed} delay={s.headingDelay} className="text-[20px] font-bold leading-[1.6]">
                  {s.heading}
                </RevealUp>
                <div className="mt-8 text-[20px] leading-[1.6]" style={{ opacity: 0.75, wordBreak: 'keep-all' }}>
                  {s.lines.map((line, j) => (
                    <RevealUp key={j} revealed={revealed} delay={s.lineDelays[j]} className="whitespace-nowrap w-max">
                      {line}
                    </RevealUp>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* 좌하단 뒤로가기 — Overview의 Back to Main과 같은 규칙(14px, 왼쪽 48px/아래 40px) */}
          <motion.button
            onClick={onBack}
            initial={instant ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: instant ? 0 : revealDelay + 0.2 }}
            className="group cursor-pointer absolute z-10 text-sm uppercase tracking-widest font-semibold transition-opacity opacity-70 hover:opacity-100 flex items-center gap-2"
            style={{ color: RYZE_REFLECTION_INK, left: 48, bottom: 40 }}
          >
            <ArrowRight className="w-4 h-4 rotate-180 transition-transform duration-300 group-hover:-translate-x-1" /> Back to Main
          </motion.button>
        </div>
      </RyzeDesignScaleLayer>
    </section>
  );
};
