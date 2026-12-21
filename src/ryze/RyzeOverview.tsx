// RYZE 프로젝트 "Overview"(/projects/2) 및 개별 카드 상세(/projects/:n) 화면 —
// 인트로 페이지(흰색 3분할), Work 챕터 목록, 카드 상세(엘리베이터 화면).
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { getImageUrl, RevealLines, RevealUp, RYZE_AI_WORKFLOW_IMAGES, RYZE_BG, RYZE_FONT, RYZE_INK, RyzeDesignScaleLayer, RyzeNextLink, RYZE_NEXT_BTN_BOTTOM_NO_TOPBTN, RyzeScrollProgress, RyzeWorkIntroContext, useRyzeCompact, useRyzeDesignMetrics } from './shared';
import { QRCodeSVG } from 'qrcode.react';
import { RYZE_CARD_COPY, RYZE_CARD_IMAGES, RYZE_GRID_COUNT } from './RyzeProjectsSection';
import { prefetchRyzeWorkChapterImages } from './RyzeWorkChapterDetail';
import { getRyzeGalleryBg } from './RyzeWorkGallery';
import { RYZE_REFLECTION_BG, RyzeReflection } from './RyzeReflection';


// 화면 상단에 놓이는 평범한(pill이 아닌) 텍스트형 "Back to Main" 버튼 — RyzeWorkChapterList와
// 카드 상세(ProjectDetail의 일반 카드 분기)에서 마크업이 동일해 하나로 통합.
// (인트로의 절대 위치·pill 스타일 버튼은 시각적으로 달라 별도로 유지한다.)
const RyzeBackToMainButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <motion.button
    onClick={onClick}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    className="group cursor-pointer text-sm uppercase tracking-widest font-semibold transition-opacity opacity-60 hover:opacity-100 flex items-center gap-2"
    style={{ color: RYZE_INK, fontFamily: RYZE_FONT }}
  >
    <ArrowRight className="w-4 h-4 rotate-180 transition-transform duration-300 group-hover:-translate-x-1" /> Back to Main
  </motion.button>
);

// Overview 상세 페이지(/projects/1)의 유일한 콘텐츠 — 밝은 대지(#F5F5F5) 페이지 3장을 나란히
// 배치한 인쇄물/룩북 스타일 레이아웃. 페이지 사이의 얇은 틈(gap)으로 뒤에 깔린 어두운 배경이
// 비쳐 각 페이지의 구분감을 준다. 각 페이지는 번호, 타이틀, 본문으로 구성된다.
// 페이지에 들어오면 3장이 아래에서 위로 차례로 올라오고, 그 위에서 글줄이 아래→위로 나타난다.
// 본문 텍스트 상자의 가로폭(px). 피그마의 "고정 너비(Fixed width) + 높이 자동(Auto height)" 텍스트
// 박스와 같은 원리 — 글이 이 폭을 넘으면 자동으로 다음 줄로 내려간다. 숫자를 줄이면 줄이 더 자주
// 접히고, 늘리면 한 줄에 더 많이 들어간다. (2560px 디자인 캔버스 기준 값이라 화면 배율에 맞춰
// 함께 줄고 커진다.)
const RYZE_OVERVIEW_BODY_WIDTH = 680;

const RYZE_OVERVIEW_INTRO_PAGES: {
  number: string;
  title: string;
  body?: string[];
  note?: string[];
  // 분류 제목(title) 아래에 "- 항목"이 이어지는 목록. 제목에는 작대기가 붙지 않는다.
  groups?: { title: string; items: string[] }[];
  date?: string;
  // 패널 남은 공간 가운데에 크게 그려지는 QR 코드의 링크 주소.
  qr?: string;
}[] = [
  {
    number: '01',
    title: 'AI Design Project',
    // 한 항목이 한 문단이고(줄바꿈은 아래 RYZE_OVERVIEW_BODY_WIDTH 폭을 넘을 때 자동으로 된다),
    // 빈 문자열('')은 문단 사이 간격이다.
    body: [
      '가상의 패션 브랜드 RYZE는, AI라는 매체를 활용해 디자이너가 단일 직군의 경계를 넘어 기획부터 전략, 시각적 디렉팅에 이르는 과정을 어떻게 입체적으로 확장할 수 있는가 실험하는 프로젝트입니다.',
      '',
      '본 프로젝트는 단순히 툴의 속도나 결과물 생산에 주목하는 것이 아니라, AI를 사고의 지평을 넓히고 비전을 구체화하는 전략적 매개체로 어떻게 다룰 수 있는가에 집중합니다.',
      '',
      '이 과정에서 AI의 결과물을 일방적으로 수용하는 것이 아니라, 예리한 시선으로 맥락을 검증하고 다듬어 가능성과 브랜드의 철학이 가장 이상적인 형태로 결속되는 지점을 완성해 나갑니다.',
    ],
    date: '2026.08 ~ 2026.09',
  },
  {
    number: '02',
    title: 'Duration / Scope',
    body: ['4 Weeks / Solo Project'],
    qr: 'https://hanvit310v-star.github.io/Design-Portfolio/#/project-new',
  },
  {
    number: '03',
    title: 'Tool Used',
    groups: [
      { title: '비주얼 · 영상 에셋 제작', items: ['Higgsfield', 'Midjourney'] },
      { title: '기획 및 리서치 · 카피라이팅', items: ['ChatGPT', 'Google Gemini'] },
      { title: 'UI/UX 및 그래픽 디자인', items: ['Figma', 'Adobe Photoshop', 'Adobe Illustrator'] },
      { title: '웹 · 인터랙션 개발', items: ['Claude Code', 'Github', 'Vercel'] },
    ],
  },
];

// Duration / Scope 패널 QR 코드의 한 변 길이(2560 디자인 캔버스 기준 px).
const RYZE_OVERVIEW_QR_SIZE = 480;

const RyzeOverviewIntro: React.FC<{ onBack: () => void; designScale: number; designCanvasH: number }> = ({ onBack, designScale, designCanvasH }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);
  // 본문 문단별로 "화면에 몇 줄로 접혔는지"를 기록해 두는 곳 — 다음 요소(다음 문단, 날짜)가
  // 앞 문단의 마지막 줄이 나타난 뒤에 이어서 나타나도록 딜레이를 계산하는 데 쓴다.
  const [lineCounts, setLineCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    // disconnect 없이 계속 관찰 — 화면에서 벗어나면 revealed를 다시 false로 되돌려, 나중에
    // 재진입할 때 리빌 애니메이션이 처음부터 다시 재생되게 한다.
    const io = new IntersectionObserver(
      ([entry]) => {
        setRevealed(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="relative w-full overflow-hidden" style={{ backgroundColor: '#0A0A0A' }}>
      {/* 페이지 높이(920/1080px)가 두 단계 브레이크포인트 고정값이라, 목표 세 해상도
          (1920/2560/3840)는 전부 md: 기준(1080px)을 그대로 써서 절대 높이가 같아지고 상대
          비중이 달라진다 — 2560 캔버스로 감싸 비율을 유지한다. */}
      <RyzeDesignScaleLayer enabled scale={designScale}>
      {/* 높이는 뷰포트 높이(designCanvasH) 전체 — 히어로가 없어졌으므로 흰색 3분할이 화면을 꽉
          채운다(스케일을 곱하면 정확히 실제 화면 높이가 된다). */}
      <div className="relative flex" style={{ height: Math.round(designCanvasH), gap: '3px' }}>
        {/* Back to Main — Planning의 Back to Work와 완전히 같은 규칙: 여백·배경 상자 없이 글자만
            (text-sm 14px, 왼쪽 48px/아래 40px)이고, 이 버튼도 스케일 캔버스 안쪽이라 화면 배율을
            그대로 따라 커지고 작아진다(Planning의 Back to Work도 같은 캔버스 안쪽에서 같은 배율을
            따른다). 흰색 패널 위라 글자색만 어두운 색(#0A0A0A)이다.
            패널이 다 올라온 뒤(0.9초 후)에 나타나도록 딜레이를 준다. */}
        <motion.button
          onClick={onBack}
          initial={false}
          animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 12 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: revealed ? 0.9 : 0 }}
          className="group cursor-pointer absolute z-10 text-sm uppercase tracking-widest font-semibold transition-opacity opacity-70 hover:opacity-100 flex items-center gap-2"
          style={{
            color: '#0A0A0A',
            fontFamily: RYZE_FONT,
            bottom: 40,
            left: 48,
          }}
        >
          <ArrowRight className="w-4 h-4 rotate-180 transition-transform duration-300 group-hover:-translate-x-1" /> Back to Main
        </motion.button>
        {RYZE_OVERVIEW_INTRO_PAGES.map((page, i) => {
          // 패널은 i번째마다 0.12초씩 늦게 올라오고, 글줄은 패널이 어느 정도 올라온 뒤(0.45초 후)
          // 같은 순서로 이어서 나타난다. 숫자를 바꾸면 속도/간격을 조절할 수 있다.
          const pageDelay = 0.45 + i * 0.12;
          let lineIndex = 0;
          const nextDelay = () => pageDelay + lineIndex++ * 0.06;
          return (
            <motion.div
              key={i}
              className="relative flex-1 h-full flex flex-col px-6 md:px-10 py-8 md:py-12"
              style={{ backgroundColor: '#F5F5F5', color: '#0A0A0A', fontFamily: RYZE_FONT }}
              initial={false}
              animate={{ y: revealed ? '0%' : '100%' }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: revealed ? i * 0.12 : 0 }}
            >
              <div className="flex flex-col gap-8 md:gap-10 w-full">
                <RevealUp revealed={revealed} delay={nextDelay()} className="text-[15px] md:text-[16px] tracking-[2px] opacity-70 font-medium">
                  {page.number}
                </RevealUp>
                <RevealUp revealed={revealed} delay={nextDelay()} className="text-2xl md:text-[28px] font-bold">
                  <span style={{ letterSpacing: '-0.28px' }}>{page.title}</span>
                </RevealUp>
                {page.body && (
                  <div
                    className="text-[15px] md:text-[20px] leading-[1.6]"
                    style={{ opacity: 0.75, maxWidth: RYZE_OVERVIEW_BODY_WIDTH, wordBreak: 'keep-all' }}
                  >
                    {page.body.map((line, li) => {
                      if (line === '') return <div key={li} className="h-4" />;
                      // 이 문단이 시작하는 딜레이 — 앞에서 나온 줄 수만큼 뒤로 민다. 아직 못 쟀으면 3줄로 가정.
                      const key = `${i}-${li}`;
                      const startDelay = pageDelay + lineIndex * 0.06;
                      lineIndex += lineCounts[key] ?? 3;
                      return (
                        <RevealLines
                          key={li}
                          text={line}
                          revealed={revealed}
                          startDelay={startDelay}
                          onLineCount={(n) => setLineCounts((prev) => (prev[key] === n ? prev : { ...prev, [key]: n }))}
                        />
                      );
                    })}
                  </div>
                )}
                {page.note && (
                  <div className="max-w-[300px] md:max-w-[390px] text-[15px] md:text-[20px] leading-[1.5]" style={{ opacity: 0.75 }}>
                    {page.note.map((line, li) => (
                      <RevealUp key={li} revealed={revealed} delay={nextDelay()}>{line}</RevealUp>
                    ))}
                  </div>
                )}
                {page.date && (
                  <RevealUp revealed={revealed} delay={nextDelay()} className="text-[13px] md:text-[17px] tracking-[1px] opacity-60">
                    {page.date}
                  </RevealUp>
                )}
                {page.groups && (
                  <div className="text-[15px] md:text-[20px] leading-[2.4]" style={{ opacity: 0.75 }}>
                    {page.groups.map((group, gi) => (
                      // 분류 사이에는 간격(mt-6)을 둔다. 분류 제목은 굵게(font-semibold), 항목은 "- " 형식 그대로.
                      <div key={gi} className={gi > 0 ? 'mt-6' : ''}>
                        <RevealUp revealed={revealed} delay={nextDelay()} className="font-semibold whitespace-nowrap">
                          {group.title}
                        </RevealUp>
                        {group.items.map((item, ii) => (
                          <RevealUp key={ii} revealed={revealed} delay={nextDelay()}>
                            <span className="flex">
                              <span>-</span>
                              <span className="ml-3">{item}</span>
                            </span>
                          </RevealUp>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {page.qr && (
                // QR 코드 — 제목/본문 아래 남은 공간의 정가운데. RYZE_OVERVIEW_QR_SIZE를 바꾸면 크기가 바뀐다.
                <motion.div
                  className="flex-1 flex items-center justify-center"
                  initial={false}
                  animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 24 }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: revealed ? 0.9 : 0 }}
                >
                  <QRCodeSVG
                    value={page.qr}
                    size={RYZE_OVERVIEW_QR_SIZE}
                    bgColor="#F5F5F5"
                    fgColor="#0A0A0A"
                    level="M"
                    marginSize={0}
                  />
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>
      </RyzeDesignScaleLayer>
    </section>
  );
};

// Overview 인트로의 태블릿·모바일(1279px 이하) 화면 — 흰색 3단을 세로로 쌓고, 2560 캔버스 대신 실제 px로 그린다.
// 내용(RYZE_OVERVIEW_INTRO_PAGES)은 PC 화면과 같은 배열을 그대로 쓴다. 태블릿(768px 이상)에서는 글자·여백이 조금 커진다.
const RyzeOverviewIntroCompact: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <section className="relative w-full pt-20 pb-32" style={{ backgroundColor: '#0A0A0A', fontFamily: RYZE_FONT }}>
    <div className="flex flex-col" style={{ gap: 3 }}>
      {RYZE_OVERVIEW_INTRO_PAGES.map((page, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i === 0 ? 0.2 : 0 }}
          className="px-6 py-12 md:px-12 md:py-16"
          style={{ backgroundColor: '#F5F5F5', color: '#0A0A0A' }}
        >
          <div className="text-[14px] md:text-[16px] tracking-[2px] opacity-70 font-medium">{page.number}</div>
          <h2 className="mt-6 text-[22px] md:text-[26px] font-bold" style={{ letterSpacing: '-0.28px' }}>{page.title}</h2>
          {page.body && (
            <div className="mt-6 text-[15px] md:text-[17px] leading-[1.7] max-w-[640px]" style={{ opacity: 0.75, wordBreak: 'keep-all' }}>
              {page.body.map((line, li) => (line === '' ? <div key={li} className="h-4" /> : <p key={li}>{line}</p>))}
            </div>
          )}
          {page.date && <div className="mt-6 text-[13px] md:text-[15px] tracking-[1px] opacity-60">{page.date}</div>}
          {page.groups && (
            <div className="mt-6 grid gap-6 md:grid-cols-2 text-[15px] md:text-[17px] leading-[2]" style={{ opacity: 0.75 }}>
              {page.groups.map((group, gi) => (
                <div key={gi}>
                  <div className="font-semibold">{group.title}</div>
                  {group.items.map((item, ii) => (
                    <div key={ii} className="flex"><span>-</span><span className="ml-3">{item}</span></div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      ))}
    </div>
    <button
      onClick={onBack}
      className="group cursor-pointer mt-10 mx-6 md:mx-12 text-xs uppercase tracking-widest font-semibold opacity-70 hover:opacity-100 flex items-center gap-2"
      style={{ color: RYZE_INK }}
    >
      <ArrowRight className="w-4 h-4 rotate-180" /> Back to Main
    </button>
  </section>
);

// "Work" 챕터 목록 — 첨부 레퍼런스 영상(핀터레스트 임베드 클립)의 디자인/모션을 그대로
// 재현한다. 영상을 프레임 단위로 뜯어보면: 우측 정렬된 굵은 세리프 대문자 목록, 항목 사이
// 얇은 구분선, 왼쪽에 붙은 작은 번호. 마우스 위치와 무관하게 WORKS → ABOUT → CONTACT
// 순서로 한 항목씩 자동으로 밝아지는(다른 항목은 흐려지는) 스포트라이트 애니메이션이
// 반복 재생됐다 — hover와는 별개의 자동 루프였다.
// Next 링크 안내줄에 쓰는 카드별 부제 — 그리드 카드 라벨("No 0N — …")의 뒷부분과 같은 문구.
const RYZE_NEXT_CARD_KICKER = ['A Brief Walkthrough', 'The Craft', 'The Method', 'The Reflection'];

// AI Workflow Deep-dive(/projects/3) 이미지 목록(경로+크기)은 shared.tsx의 RYZE_AI_WORKFLOW_IMAGES.
// 이미지 열 폭 = min(화면의 widthPct%, maxPx) 가운데 정렬 — Brand & Visuals 갤러리와 같은 규칙인데
// 거기(62% / 1400px)보다 여백이 적도록 넓게 잡았다. 숫자를 키우면 여백이 줄고 줄이면 늘어난다.
const RYZE_AI_WORKFLOW_WIDTH_PCT = 70;
const RYZE_AI_WORKFLOW_MAX_PX = 1600;
// 이미지 열 오른쪽 끝(뷰포트 px) — 스크롤 위치 표시를 그 바로 옆에 붙일 때 쓴다(RyzeWorkGallery의 getRyzeGalleryRightEdge와 같은 계산).
const getRyzeAiWorkflowRightEdge = (vw: number) => vw / 2 + Math.min((vw * RYZE_AI_WORKFLOW_WIDTH_PCT) / 100, RYZE_AI_WORKFLOW_MAX_PX) / 2;
// 이미지 열 바깥쪽 글로우 — Brand & Visuals 갤러리의 검정 그림자(RyzeWorkGallery.tsx의 shadow)와
// 같은 규격(번지는 10px + 가장자리 3px 2겹)에서 색만 흰색으로 바꿨다. 투명도(0.2/0.25)를 올리면 더 밝아진다.
const RYZE_AI_WORKFLOW_GLOW = '0 0 10px 0 rgba(255,255,255,0.2), 0 0 3px 0 rgba(255,255,255,0.25)';

// 우측 목차 — 항목 클릭 시 스크롤해 갈 이미지 번호(RYZE_AI_WORKFLOW_IMAGES 배열 위치, 0번은 표지).
// 이미지 순서를 바꾸면 여기 번호도 함께 고친다.
const RYZE_AI_WORKFLOW_TOC: { label: string; image: number }[] = [
  { label: 'Planning', image: 1 },
  { label: 'Brand & Visual', image: 2 },
  { label: 'Content Design', image: 4 },
];
const aiWorkflowImageId = (i: number) => `ryze-ai-workflow-${i}`;
// 지금 보고 있는 목차 항목 — 각 항목의 시작 이미지가 화면 위쪽 35% 선에 닿았거나 지나간 것 중 마지막.
// 첫 항목 이미지보다 위(표지)에서는 아무 항목도 켜지 않는다(-1).
const useAiWorkflowActiveToc = () => {
  const [active, setActive] = useState(-1);
  useEffect(() => {
    let ticking = false;
    const update = () => {
      const line = window.innerHeight * 0.35;
      let next = -1;
      RYZE_AI_WORKFLOW_TOC.forEach((item, i) => {
        const el = document.getElementById(aiWorkflowImageId(item.image));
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
  }, []);
  return active;
};
// 우측 목차 UI — RyzeWorkChapterDetail의 챕터 목차와 같은 모양(세로 가는 선 + 활성 항목 점·굵기).
const RyzeAiWorkflowToc: React.FC = () => {
  const active = useAiWorkflowActiveToc();
  return (
    <div className="hidden md:flex absolute z-20 right-6 md:right-12 top-64 md:top-80 flex-col gap-3 py-2 pointer-events-auto" style={{ fontFamily: RYZE_FONT }}>
      <div className="absolute right-0 top-0 bottom-0 w-px" style={{ backgroundColor: RYZE_INK, opacity: 0.15 }} />
      {RYZE_AI_WORKFLOW_TOC.map((item, i) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.4 + i * 0.08 }}
          onClick={() => {
            const el = document.getElementById(aiWorkflowImageId(item.image));
            if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top, behavior: 'smooth' });
          }}
          className="relative flex items-center justify-end pr-6 text-right cursor-pointer"
          style={{ fontSize: 20 }}
        >
          <span
            className="absolute right-[-2.5px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full transition-[opacity] duration-300"
            style={{ backgroundColor: RYZE_INK, opacity: i === active ? 1 : 0 }}
          />
          <span
            className="transition-[opacity,font-weight] duration-300"
            style={{ color: RYZE_INK, opacity: i === active ? 1 : 0.4, fontWeight: i === active ? 600 : 400 }}
          >
            {item.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
};

const RYZE_WORK_CHAPTER_LIST: { title: string; slug: string }[] = [
  { title: 'Planning', slug: 'planning' },
  { title: 'Brand & Visuals', slug: 'brand-design' },
  { title: 'Content Design', slug: 'content-design' },
];

const RyzeWorkChapterList: React.FC<{ onBack: () => void; onOpen: (slug: string) => void }> = ({ onBack, onOpen }) => {
  // 시간차 자동 순환은 제거 — 실제로 마우스가 올라간 항목에서만 반응한다. null이면
  // 아무 것도 호버되지 않은 기본 상태로, 이때는 전부 동일하게 밝게 보인다.
  const [hovered, setHovered] = useState<number | null>(null);
  // 이 화면의 제목 글자 크기는 clamp(24px, 6vw, 108px)라 1800px(=108/0.06) 이상 폭에서는
  // 전부 108px로 캡돼, 1920/2560/3840 세 목표 해상도에서 절대 크기는 같지만 화면에서 차지하는
  // 상대적 비중은 서로 달라 보인다(Planning에서 쓴 것과 같은 RyzeDesignScaleLayer로 감싸
  // 2560 기준 비율을 그대로 유지한다).
  // 1279px 이하(태블릿·모바일)에서는 2560 캔버스 축소를 끈다 — 제목이 clamp(24px, 6vw, …)라 작은 화면에서도 그대로 맞는다.
  const compact = useRyzeCompact();
  const { scale: designScale, canvasH: designCanvasH } = useRyzeDesignMetrics(!compact);
  // 챕터를 고르기 전에 갤러리 첫 화면 이미지를 미리 받아 둔다(인트로를 건너뛰고 들어온 경우 대비).
  useEffect(() => {
    prefetchRyzeWorkChapterImages();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="relative min-h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: RYZE_BG, color: RYZE_INK }}
    >
      {/* 검정 배경 대신 엘리베이터 화보 사진을 깐다 — object-cover라 어느 해상도·화면
          비율에서도 여백 없이 화면을 완전히 채우고, 넘치는 부분만 잘려나간다(인물이
          중앙에 있어 어느 비율이든 양옆/위아래 벽만 살짝 잘리고 인물은 항상 프레임 안에
          있다). 위에 어두운 그라데이션을 겹쳐 흰 텍스트/구분선 가독성을 지킨다. */}
      <img
        src={getImageUrl('RYZE/work-chapter-bg.webp')}
        alt=""
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
      />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(10,10,10,0.6) 0%, rgba(10,10,10,0.45) 35%, rgba(10,10,10,0.85) 100%)' }}
      />
      {/* RyzeDesignScaleLayer(2560 캔버스 전체 폭 기준 중앙 정렬 박스)로 감싸면, 이 박스가
          바깥의 px-6/12 패딩을 무시하고 뷰포트 전체 폭 기준으로 다시 중앙 정렬되면서 버튼이
          왼쪽 패딩 밖으로 밀려나 잘려 보였다 — 카드 상세(ProjectDetail)의 동일한 버튼처럼
          단순 패딩 컨테이너만 쓴다(제목과 달리 이 버튼은 캔버스 비율 유지가 필요 없다). */}
      <div className="relative px-6 md:px-12 py-10">
        <RyzeBackToMainButton onClick={onBack} />
      </div>
      <div className="relative flex-1 flex flex-col justify-center px-6 sm:px-10 md:px-14 lg:px-20 pb-24">
        <RyzeDesignScaleLayer enabled={!compact} scale={designScale} canvasH={designCanvasH}>
        {/* max-w-[1850px]는 이제 2560 디자인 캔버스 내부 좌표라, scale이 곱해지면 실제로는
            1850×scale px가 된다 — 2560 기준 비율이 그대로 유지된다. */}
        <div className="w-full max-w-[1850px] mx-auto">
          {RYZE_WORK_CHAPTER_LIST.map((chapter, i) => {
            const isActive = hovered === null || i === hovered;
            return (
              <motion.button
                key={chapter.slug}
                onClick={() => onOpen(chapter.slug)}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 + i * 0.08 }}
                className={`group w-full flex items-baseline justify-between gap-3 sm:gap-5 cursor-pointer py-4 sm:py-6 md:py-9 ${
                  i < RYZE_WORK_CHAPTER_LIST.length - 1 ? 'border-b-2' : ''
                }`}
                style={{ borderColor: 'rgba(245,245,240,0.15)' }}
              >
                {/* 번호 — flex 자식이라 항목 폭과 무관하게 항상 텍스트 왼쪽에 같은 간격으로
                    붙는다(전에는 absolute라 긴 제목과 겹치거나 짧은 제목과는 멀어졌었다).
                    shrink-0로 제목이 줄어도 번호 자체는 찌그러지지 않는다. Cormorant Garamond는
                    이 작은 크기에서는 획이 너무 가늘어 가독성이 떨어져서, 같은 세리프 계열이지만
                    더 단단한 Playfair Display(Bold)로 바꿨다. */}
                <span
                  className="shrink-0 text-lg sm:text-2xl md:text-[32px] tracking-[0.15em] transition-opacity duration-700"
                  style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, opacity: isActive ? 1 : 0.35 }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                {/* 제목 — 굵은 세리프 대문자, 우측 정렬. 활성 항목만 완전히 밝고 나머지는 흐리게.
                    clamp 최소값을 작게 잡아 320px 폭에서도 가장 긴 제목("Content Design")이
                    줄바꿈 없이 한 줄에 들어간다. */}
                <span
                  className="flex-1 min-w-0 uppercase text-right transition duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-2 md:group-hover:-translate-x-4"
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontWeight: 600,
                    fontSize: 'clamp(24px, 6vw, 108px)',
                    letterSpacing: '0.01em',
                    opacity: isActive ? 1 : 0.35,
                    display: 'inline-block',
                  }}
                >
                  {chapter.title}
                </span>
              </motion.button>
            );
          })}
        </div>
        </RyzeDesignScaleLayer>
      </div>
    </motion.div>
  );
};

// RYZE 개별 프로젝트 상세 — 그리드 카드(4개) 클릭 시 이동하는 페이지
export const RyzeProjectDetail: React.FC = () => {
  const { n } = useParams();
  const navigate = useNavigate();
  // Work로 넘어갈 때도 그리드에서 Work 카드를 누른 것과 똑같이 인트로(1회 재생)를 거친다.
  const runWorkIntro = React.useContext(RyzeWorkIntroContext);
  const idx = Math.max(1, Math.min(RYZE_GRID_COUNT, parseInt(n || '1', 10) || 1)) - 1;
  const copy = RYZE_CARD_COPY[idx];
  const portraitImage = RYZE_CARD_IMAGES[idx];
  // Overview 인트로(흰색 3분할)가 쓸 스케일/캔버스 높이.
  // idx 2(AI Workflow)도 스크롤 위치 표시를 2560 캔버스 기준으로 그리느라 스케일 값이 필요하다.
  const { scale: overviewScale, canvasH: overviewCanvasH } = useRyzeDesignMetrics(idx === 0 || idx === 2);
  const compact = useRyzeCompact(); // 1279px 이하 = 태블릿·모바일 화면

  if (idx === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="min-h-screen"
        style={{ backgroundColor: RYZE_BG, color: RYZE_INK }}
      >
        {compact ? (
          <RyzeOverviewIntroCompact onBack={() => navigate('/project-new')} />
        ) : (
          <RyzeOverviewIntro onBack={() => navigate('/project-new')} designScale={overviewScale} designCanvasH={overviewCanvasH} />
        )}
        {/* Next — 우하단 알약 버튼(색 반전 규칙은 shared.tsx RyzeNextLink). Overview엔 맨 위로
            버튼이 없어 그 버튼 자리(아래 32px)에 둔다. 스케일 캔버스 밖에 둬야 fixed가 화면 기준으로
            고정된다. 본문 글줄이 나타난 뒤(1.4초 후) 등장. */}
        <RyzeNextLink kicker="Next — No 02 The Craft" label="Work" onClick={() => runWorkIntro(() => navigate('/projects/2'))} delay={1.4} bottom={RYZE_NEXT_BTN_BOTTOM_NO_TOPBTN} />
      </motion.div>
    );
  }

  // "Work" 카드(그리드 2번째, idx===1) 전용 챕터 목록 페이지 — 첨부 레퍼런스 영상(핀터레스트
  // 임베드 클립) 재현. 훅을 써야 해서 별도 컴포넌트(RyzeWorkChapterList)로 분리했다.
  if (idx === 1) {
    return <RyzeWorkChapterList onBack={() => navigate('/project-new')} onOpen={(slug) => navigate(`/projects/2/${slug}`)} />;
  }

  // "AI Workflow Deep-dive" 카드(그리드 3번째, idx===2) 전용 — 세로로 긴 이미지 5장을
  // 번호 순서대로 가로폭 100%로 틈 없이 이어 붙인다. 이미지가 1~5.webp로 번호가 매겨져 있어
  // 배열 순서만 바꾸면 순서도 바뀐다. (원본 3840px 폭 WebP, 화질 90)
  if (idx === 2) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        // 첫 장 위·마지막 장 아래 여백 — Brand & Visuals 갤러리(RyzeWorkGallery.tsx)와 같은 pt-24 md:pt-28 pb-32
        className="min-h-screen pt-24 md:pt-28 pb-32"
        style={{ backgroundColor: getRyzeGalleryBg('brand-design') ?? RYZE_BG, color: RYZE_INK }}
      >
        {/* 이미지 위에 떠 있는 뒤로가기 — mix-blend-difference라 밝은/어두운 배경 어디서나 보인다. */}
        <div className="fixed top-0 left-0 z-20 px-6 md:px-12 py-10 mix-blend-difference">
          <RyzeBackToMainButton onClick={() => navigate('/project-new')} />
        </div>
        {/* 양옆은 Brand & Visuals와 같은 어두운 대지색, 가운데에 이미지 열 */}
        {/* 태블릿·모바일은 양옆 16px만 남기고 화면 폭을 거의 다 쓴다 */}
        <div className="mx-auto" style={{ width: compact ? 'calc(100% - 32px)' : `min(${RYZE_AI_WORKFLOW_WIDTH_PCT}%, ${RYZE_AI_WORKFLOW_MAX_PX}px)`, boxShadow: RYZE_AI_WORKFLOW_GLOW }}>
          {RYZE_AI_WORKFLOW_IMAGES.map(({ src, w, h }, i) => (
            <img
              key={src}
              id={aiWorkflowImageId(i)}
              src={getImageUrl(src)}
              alt={`AI Workflow ${i + 1}`}
              // width/height — 받기 전에도 비율대로 자리를 잡아 둔다(CSS가 w-full h-auto라 실제 크기는 화면 폭 기준).
              width={w}
              height={h}
              className="block w-full h-auto select-none"
              // 첫 장은 들어오자마자 보이는 부분이라 최우선으로 받고(fetchPriority) 같은 프레임에 그린다(sync).
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding={i === 0 ? 'sync' : 'async'}
              draggable={false}
            />
          ))}
        </div>
        {/* 스크롤 위치 표시 — Brand & Visuals 갤러리와 같은 컴포넌트·규칙: 2560 캔버스 안에 고정하고,
            이미지 열 오른쪽 끝 + 24px(뷰포트 px)를 캔버스 좌표로 환산해 붙인다. 썸은 밝은색(RYZE_INK). */}
        {/* 태블릿·모바일에서는 숨긴다 — 2560 캔버스 기준 위치라 작은 화면에서는 엉뚱한 곳에 그려진다. */}
        {!compact && <RyzeDesignScaleLayer enabled scale={overviewScale} canvasH={overviewCanvasH} fixed>
          <RyzeScrollProgress
            color={RYZE_INK}
            thumbColor={RYZE_INK}
            style={{ left: (getRyzeAiWorkflowRightEdge(document.documentElement.clientWidth) + 24) / overviewScale }}
          />
          <RyzeAiWorkflowToc />
        </RyzeDesignScaleLayer>}
        <RyzeNextLink
          kicker={`Next — No ${String(idx + 2).padStart(2, '0')} ${RYZE_NEXT_CARD_KICKER[idx + 1] ?? ''}`}
          label={RYZE_CARD_COPY[idx + 1].title}
          onClick={() => navigate(`/projects/${idx + 2}`)}
        />
      </motion.div>
    );
  }

  // "REFLECTION" 카드(그리드 4번째, idx===3) — 화면 본체는 RyzeReflection.tsx.
  // 다른 화면과 같은 검정 페이드인/아웃(0.4초)으로 들어오고 나간다.
  if (idx === 3) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="min-h-screen"
        style={{ backgroundColor: RYZE_REFLECTION_BG }}
      >
        <RyzeReflection onBack={() => navigate('/project-new')} />
        {/* 마지막 카드라 다음은 카드 그리드(아카이브 메인)로 돌아간다. */}
        <RyzeNextLink kicker="End of Archive" label="Back to RYZE" onClick={() => navigate('/project-new')} delay={1.4} bottom={RYZE_NEXT_BTN_BOTTOM_NO_TOPBTN} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: RYZE_BG, color: RYZE_INK }}
    >
      <div className="px-6 md:px-12 py-10">
        <RyzeBackToMainButton onClick={() => navigate('/project-new')} />
      </div>
      <div className="flex-1 flex flex-col items-center px-6 md:px-12 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="relative w-full max-w-[420px] aspect-[3/4] overflow-hidden rounded-xl"
        >
          <img
            src={getImageUrl(portraitImage)}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-x-0 bottom-0 pointer-events-none"
            style={{ height: '45%', background: 'linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0) 100%)' }}
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
          className="mt-8 flex flex-col items-center gap-3 text-center"
          style={{ fontFamily: RYZE_FONT }}
        >
          <span className="text-xs tracking-[0.3em] opacity-40">RYZE — {String(idx + 1).padStart(2, '0')}</span>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-wide">{copy.title}</h1>
          <p className="text-sm md:text-base opacity-60 max-w-md uppercase">{copy.desc}</p>
        </motion.div>
      </div>
      {/* Next — 03 → 04, 마지막(04)은 카드 그리드(아카이브 메인)로 돌아간다. */}
      <RyzeNextLink
        kicker={idx + 1 < RYZE_GRID_COUNT ? `Next — No ${String(idx + 2).padStart(2, '0')} ${RYZE_NEXT_CARD_KICKER[idx + 1] ?? ''}` : 'End of Archive'}
        label={idx + 1 < RYZE_GRID_COUNT ? RYZE_CARD_COPY[idx + 1].title : 'Back to RYZE'}
        onClick={() => navigate(idx + 1 < RYZE_GRID_COUNT ? `/projects/${idx + 2}` : '/project-new')}
      />
    </motion.div>
  );
};
