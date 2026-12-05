// RYZE Work 챕터(/projects/2/:chapter)의 태블릿·모바일(1279px 이하) 화면.
// PC 화면(RyzeWorkChapterDetail.tsx)은 2560px 캔버스를 축소하는 "한 화면씩 넘기는" 구조라 좁은 화면에서는
// 글·차트가 화면 밖으로 잘린다. 여기서는 같은 내용(데이터·차트는 RyzeWorkChapterDetail에서 그대로 가져온다)을
// 세로로 쌓아 일반 스크롤로 읽게 한다. 어느 화면을 쓸지는 RyzeWorkChapterRoute.tsx가 고른다.
//  - 모바일: 한 줄(1단)
//  - 태블릿(768px 이상, md:): 사진+글 2단, 카드류는 2~3열
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { getImageUrl, RYZE_FONT, RyzeMusicToggleWithLabel, RyzeNextLink } from './shared';
import {
  RYZE_BMC_BLOCKS,
  RYZE_DAWN_IMAGES,
  RYZE_JOURNEY2_OVERLAY,
  RYZE_PERSONA,
  RYZE_PLANNING_IMAGES,
  RYZE_PLANNING_PROBLEM_TEXTS,
  RYZE_ROADMAP_COLUMNS,
  RYZE_ROADMAP_KEY_ASSUMPTIONS,
  RYZE_WORK_CHAPTER_NEXT,
  RYZE_WORK_CHAPTER_TOC,
  RYZE_WORK_CHAPTERS,
  RyzeChartCard,
  RyzeGlassCeilingChartMemo,
  RyzePromotionGapChartMemo,
  RyzeStatBarChartMemo,
} from './RyzeWorkChapterDetail';
import { RyzeWorkGallery, getRyzeGalleryBg, stopRyzeGalleryVideoWarm } from './RyzeWorkGallery';

// ─── 수정하기 쉬운 값들 ──────────────────────────────────────────────────────────
const INK = '#0A0A0A';
const PAGE_BG = '#F9FAFB';
const EASE = [0.16, 1, 0.3, 1] as const;
// 스크롤해서 화면에 들어올 때 아래에서 살짝 올라오며 나타나는 효과(한 번만 재생)
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.7, ease: EASE, delay },
});
// 글자 크기 묶음 — 모바일 / 태블릿(md)
const T_TITLE = 'text-[18px] md:text-[20px] font-bold leading-[1.5]';
const T_BODY = 'text-[15px] md:text-[16px] leading-[1.75]';
const T_LABEL = 'text-[11px] font-bold uppercase tracking-widest';

// 목차 묶음 — 이름은 PC 목차(RYZE_WORK_CHAPTER_TOC.planning)와 같은 배열을 쓴다.
const TOC_IDS = ['planning-problem', 'planning-persona', 'planning-bmc', 'planning-roadmap'];

// 지금 화면 가운데쯤에 걸친 목차 묶음 번호
const useActiveGroup = () => {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const els = TOC_IDS.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(TOC_IDS.indexOf(e.target.id));
        });
      },
      { rootMargin: '-35% 0px -60% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
};

// ─── 공용 조각 ───────────────────────────────────────────────────────────────────
// 위쪽에 붙어 있는 머리말 — 챕터 이름 + BGM 토글, (Planning만) 그 아래 목차 칩
const CompactHeader: React.FC<{ title: string; dark?: boolean; children?: React.ReactNode }> = ({ title, dark = false, children }) => (
  <div
    className="sticky top-0 z-30 backdrop-blur-md"
    style={{ backgroundColor: dark ? 'rgba(10,10,10,0.85)' : 'rgba(249,250,251,0.9)', color: dark ? PAGE_BG : INK }}
  >
    <div className="flex items-center justify-between pl-5 md:pl-10 pr-2 md:pr-6 h-14">
      <span className={T_LABEL}>{title}</span>
      <RyzeMusicToggleWithLabel onDarkBg={dark} />
    </div>
    {children}
  </div>
);

const BackToWork: React.FC<{ dark?: boolean }> = ({ dark = false }) => {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/projects/2')}
      className="cursor-pointer text-xs uppercase tracking-widest font-semibold opacity-70 hover:opacity-100 flex items-center gap-2"
      style={{ color: dark ? PAGE_BG : INK }}
    >
      <ArrowRight className="w-4 h-4 rotate-180" /> Back to Work
    </button>
  );
};

const ChapterNext: React.FC<{ slug: string }> = ({ slug }) => {
  const navigate = useNavigate();
  const next = RYZE_WORK_CHAPTER_NEXT[slug];
  if (!next) return null;
  return <RyzeNextLink kicker={next.kicker} label={next.label} onClick={() => { window.scrollTo({ top: 0 }); navigate(next.to); }} />;
};

// 목차 묶음 하나의 머리 — "01 문제 정의"
const GroupHeading: React.FC<{ index: number; dark?: boolean }> = ({ index, dark = false }) => (
  <motion.div {...fadeUp()} className="px-5 md:px-10 pt-16 md:pt-20 pb-2 flex items-baseline gap-3" style={{ color: dark ? PAGE_BG : INK }}>
    <span className="text-[13px] font-semibold opacity-50 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
    <h2 className="text-[22px] md:text-[26px] font-bold" style={{ letterSpacing: '-0.28px' }}>{RYZE_WORK_CHAPTER_TOC.planning[index]}</h2>
  </motion.div>
);

// 문제 정의 화면 하나 = 그림(사진·차트·캐러셀) + 글. 태블릿에서는 그림 왼쪽, 글 오른쪽.
const ProblemBlock: React.FC<{ index: number; visual: React.ReactNode }> = ({ index, visual }) => {
  const t = RYZE_PLANNING_PROBLEM_TEXTS[index];
  return (
    <section className="px-5 md:px-10 py-10 md:py-14 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10 md:items-start">
      <motion.div {...fadeUp()} className="md:sticky md:top-32">{visual}</motion.div>
      <motion.div {...fadeUp(0.1)} className="mt-8 md:mt-0" style={{ wordBreak: 'keep-all' }}>
        <h3 className={T_TITLE}>{t.title}</h3>
        {t.subtitle && <p className="mt-1 text-[14px] md:text-[15px] opacity-75">{t.subtitle}</p>}
        <div className={`mt-6 flex flex-col gap-4 ${T_BODY}`} style={{ opacity: 0.75 }}>
          {t.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {t.sources && (
          <div className="mt-8 flex flex-col gap-1 text-[13px] md:text-[14px] leading-[1.6]" style={{ color: '#9A9A9A' }}>
            {t.sources.map((s, i) => <p key={i}>- {s}</p>)}
          </div>
        )}
        {t.quote && (
          <div className="mt-10 flex items-stretch gap-4">
            <div className="w-1 shrink-0" style={{ backgroundColor: INK }} />
            <p className="text-[15px] md:text-[16px] font-medium italic leading-relaxed whitespace-pre-line">{t.quote}</p>
          </div>
        )}
      </motion.div>
    </section>
  );
};

const Photo: React.FC<{ src: string; className?: string; position?: string }> = ({ src, className = 'aspect-[4/5]', position }) => (
  <div className={`relative w-full overflow-hidden ${className}`}>
    <img src={getImageUrl(src)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover select-none" style={position ? { objectPosition: position } : undefined} draggable={false} />
  </div>
);

// 여성 리더십 화면의 차트 묶음 — PC와 같은 차트 컴포넌트를 세로로 쌓는다.
// [&_svg]:!ml-0 — PC용 차트에 붙은 왼쪽 여백(ml-4/ml-12)을 좁은 카드에서는 없앤다(오른쪽이 잘리지 않게).
const ChartStack: React.FC = () => (
  <div className="flex flex-col gap-3 [&_svg]:!ml-0">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <RyzeChartCard className="h-[340px]">
        <RyzeStatBarChartMemo ink={INK} />
      </RyzeChartCard>
      <RyzeChartCard className="h-[300px] sm:h-[340px]">
        <RyzeGlassCeilingChartMemo ink={INK} />
      </RyzeChartCard>
    </div>
    <RyzeChartCard className="h-[230px]">
      <RyzePromotionGapChartMemo ink={INK} />
    </RyzeChartCard>
    {/* PC용 인용 카드는 한 줄 고정(whitespace-nowrap)이라 좁은 화면용으로 줄바꿈되는 판을 쓴다. */}
    <div className="rounded-xl p-6" style={{ backgroundColor: '#E7E9EC', color: INK, wordBreak: 'keep-all' }}>
      <div className="text-[14px] md:text-[15px] font-bold">여성 리더십과 성 고정관념 연구 동향</div>
      <div className="mt-1 text-[14px] md:text-[15px] opacity-65">백연정, 2024</div>
      <p className="mt-3 text-[14px] md:text-[15px] font-semibold italic leading-relaxed opacity-85">
        결단력이나 추진력 같은 '리더의 자질' 자체가 남성적인 이미지로 굳어져 있다 보니, 평가 기준부터 이미 불균형이 발생한다.
      </p>
    </div>
  </div>
);

// The Dawn of RYZE 사진 여러 장 — 손가락으로 옆으로 밀어서 넘긴다(스크롤 스냅).
const DawnCarousel: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {RYZE_DAWN_IMAGES.map((img) => (
          <div key={img.src} className="relative w-full shrink-0 snap-center aspect-[4/5]">
            <img src={getImageUrl(img.src)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover select-none" draggable={false} />
          </div>
        ))}
      </div>
      <div
        className="absolute right-4 top-3 text-[13px] font-semibold tabular-nums"
        style={{ color: RYZE_DAWN_IMAGES[index]?.dark ? PAGE_BG : INK }}
      >
        {index + 1}/{RYZE_DAWN_IMAGES.length}
      </div>
      <p className="mt-2 text-[12px] opacity-50">옆으로 밀어서 다음 사진 보기</p>
    </div>
  );
};

// 페르소나 "가치관"/"RYZE와의 접점" 목록 — 모바일은 라벨 위·설명 아래, 태블릿은 2단
const PersonaList: React.FC<{ title: string; rows: { label: string; desc: string }[] }> = ({ title, rows }) => (
  <motion.div {...fadeUp()} className="mt-10">
    <h4 className="text-[17px] md:text-[18px] font-bold pb-3" style={{ borderBottom: `1px solid ${INK}` }}>{title}</h4>
    <div className="mt-5 flex flex-col gap-5">
      {rows.map((r) => (
        <div key={r.label} className="md:grid md:grid-cols-[160px_1fr] md:gap-6" style={{ wordBreak: 'keep-all' }}>
          <p className="text-[15px] font-bold">{r.label}</p>
          <p className={`mt-1 md:mt-0 ${T_BODY}`}>{r.desc}</p>
        </div>
      ))}
    </div>
  </motion.div>
);

// ─── Planning ────────────────────────────────────────────────────────────────────
export const RyzePlanningCompact: React.FC = () => {
  const active = useActiveGroup();
  const stages = Object.entries(RYZE_JOURNEY2_OVERLAY);
  const [heroImg, powerImg, symbolicImg] = RYZE_PLANNING_IMAGES;
  const goTo = (i: number) => document.getElementById(TOC_IDS[i])?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen pb-40"
      style={{ backgroundColor: PAGE_BG, color: INK, fontFamily: RYZE_FONT }}
    >
      <CompactHeader title="Planning">
        {/* 목차 칩 — 누르면 그 묶음으로 이동, 스크롤 위치에 맞춰 활성 칩이 바뀐다 */}
        <div className="flex gap-2 px-5 md:px-10 pb-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {RYZE_WORK_CHAPTER_TOC.planning.map((label, i) => (
            <button
              key={label}
              onClick={() => goTo(i)}
              className="shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors duration-300"
              style={{ border: `1px solid ${INK}`, backgroundColor: i === active ? INK : 'transparent', color: i === active ? PAGE_BG : INK }}
            >
              {label}
            </button>
          ))}
        </div>
      </CompactHeader>

      {/* 01 문제 정의 — 5개 화면 */}
      <div id={TOC_IDS[0]} className="scroll-mt-28">
        <GroupHeading index={0} />
        <ProblemBlock index={0} visual={<Photo src={heroImg} />} />
        <ProblemBlock index={1} visual={<Photo src={powerImg} />} />
        <ProblemBlock index={2} visual={<ChartStack />} />
        <ProblemBlock index={3} visual={<Photo src={symbolicImg} />} />
        <ProblemBlock index={4} visual={<DawnCarousel />} />
      </div>

      {/* 02 페르소나 & 저니맵 */}
      <div id={TOC_IDS[1]} className="scroll-mt-28">
        <GroupHeading index={1} />
        <section className="px-5 md:px-10 py-10 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10 md:items-start">
          {/* 인물 사진 + 이름/직함 */}
          <motion.div {...fadeUp()} className="relative w-full aspect-[4/5] overflow-hidden md:sticky md:top-32">
            <img src={getImageUrl('RYZE/card-image-sample.webp')} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: '75% center' }} />
            <div className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none" style={{ background: 'linear-gradient(to top, #000 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0) 100%)' }} />
            <div className="absolute left-5 right-5 bottom-5 text-white" style={{ fontFamily: "'Pretendard', sans-serif" }}>
              <p className="text-[18px] font-bold">{RYZE_PERSONA.nameKo} ({RYZE_PERSONA.nameEn}), {RYZE_PERSONA.age}</p>
              <p className="mt-1 text-[14px] font-bold opacity-90">{RYZE_PERSONA.role}</p>
            </div>
          </motion.div>
          <div className="mt-8 md:mt-0" style={{ fontFamily: "'Pretendard', sans-serif", wordBreak: 'keep-all' }}>
            <motion.p {...fadeUp()} className={T_LABEL} style={{ fontFamily: RYZE_FONT }}>RYZE User Persona</motion.p>
            <motion.p {...fadeUp(0.1)} className={`mt-4 ${T_BODY}`} style={{ opacity: 0.8 }}>{RYZE_PERSONA.backstory}</motion.p>
            <PersonaList title="가치관" rows={RYZE_PERSONA.values} />
            <PersonaList title="RYZE와의 접점" rows={RYZE_PERSONA.touchpoints} />
          </div>
        </section>

        {/* 브랜드 경험 여정 — PC의 원 클릭 슬라이드 대신, 6단계를 세로 타임라인으로 전부 펼쳐 보여준다 */}
        <section className="px-5 md:px-10 py-10">
          <motion.p {...fadeUp()} className={T_LABEL}>Brand Experience Journey</motion.p>
          <motion.p {...fadeUp(0.05)} className="mt-2 text-[18px] md:text-[20px] font-bold">Ready to Shift?</motion.p>
          <motion.div {...fadeUp(0.1)} className="mt-6">
            <Photo src="RYZE/123123.webp" className="aspect-[16/10]" position="center bottom" />
          </motion.div>
          <ol className="mt-10 relative md:grid md:grid-cols-2 md:gap-x-10" style={{ fontFamily: "'Pretendard', sans-serif", wordBreak: 'keep-all' }}>
            {stages.map(([num, st]) => (
              <motion.li {...fadeUp()} key={num} className="relative pl-14 pb-10">
                {/* 세로 연결선 + 번호 원 */}
                <span className="absolute left-[19px] top-10 bottom-0 w-px" style={{ backgroundColor: 'rgba(10,10,10,0.2)' }} />
                <span className="absolute left-0 top-0 w-10 h-10 rounded-full flex items-center justify-center text-[16px] font-bold" style={{ backgroundColor: INK, color: PAGE_BG, fontFamily: RYZE_FONT }}>
                  {num}
                </span>
                <p className="pt-1.5 flex items-baseline gap-2">
                  <span className="text-[17px] font-bold">{st.koLabel}</span>
                  <span className="text-[13px] opacity-50" style={{ fontFamily: RYZE_FONT }}>{st.enLabel}</span>
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  {([['Action', st.action], ['Feeling', st.feeling], ['Touchpoint', st.touchpoint]] as const)
                    .filter(([, v]) => v !== '')
                    .map(([k, v]) => (
                      <div key={k}>
                        <p className="text-[12px] opacity-50" style={{ fontFamily: RYZE_FONT }}>{k}</p>
                        <p className="mt-0.5 text-[15px] font-semibold leading-[1.6] whitespace-pre-line">{v}</p>
                      </div>
                    ))}
                </div>
              </motion.li>
            ))}
          </ol>
        </section>
      </div>

      {/* 03 비즈니스 모델 — PC처럼 검정 배경 */}
      <div id={TOC_IDS[2]} className="scroll-mt-28" style={{ backgroundColor: INK }}>
        <GroupHeading index={2} dark />
        <div className="px-5 md:px-10 pt-6 pb-16 grid grid-cols-1 md:grid-cols-2 gap-3" style={{ fontFamily: "'Pretendard', sans-serif", wordBreak: 'keep-all' }}>
          {RYZE_BMC_BLOCKS.map((b, i) => (
            <motion.div {...fadeUp(i * 0.03)} key={b.title} className="rounded-2xl p-5" style={{ backgroundColor: '#181818' }}>
              <p className="text-[16px] font-bold" style={{ color: PAGE_BG }}>{b.title}</p>
              <div className="mt-3 flex flex-col gap-2 text-[15px] leading-[1.6]" style={{ color: 'rgba(249,250,251,0.75)' }}>
                {b.lines ? b.lines.map((l, j) => <p key={j}>{l}</p>) : <p>{b.paragraph}</p>}
              </div>
              {b.footnote && <p className="mt-3 text-[13px]" style={{ color: 'rgba(249,250,251,0.4)' }}>{b.footnote}</p>}
            </motion.div>
          ))}
        </div>
      </div>

      {/* 04 프로덕트 로드맵 — NOW / NEXT / LATER (모바일 세로, 태블릿 3단) + Key Assumptions */}
      <div id={TOC_IDS[3]} className="scroll-mt-28">
        <GroupHeading index={3} />
        <div className="px-5 md:px-10 pt-6 grid grid-cols-1 md:grid-cols-3" style={{ fontFamily: "'Pretendard', sans-serif", wordBreak: 'keep-all' }}>
          {RYZE_ROADMAP_COLUMNS.map((c, i) => (
            <motion.div
              {...fadeUp(i * 0.08)}
              key={c.title}
              className={`py-8 md:py-0 md:px-6 ${i > 0 ? 'border-t md:border-t-0 md:border-l' : 'md:pl-0'}`}
              style={{ borderColor: INK }}
            >
              <p className="text-[20px] font-bold" style={{ fontFamily: RYZE_FONT }}>{c.title}</p>
              <div className="mt-5 flex flex-col gap-5 text-[15px] leading-[1.6]">
                <div><p className="font-bold">목표</p><p>{c.goal}</p></div>
                <div><p className="font-bold">실행 가능성</p><p>{c.feasibility}</p></div>
                <div>
                  <p className="font-bold">검증 질문</p>
                  <p>{c.question}</p>
                  <ul className="mt-2 flex flex-col gap-2">
                    {c.bullets.map((b, j) => (
                      <li key={j} className="flex gap-2">
                        <span className="shrink-0">·</span>
                        <span>{b.text}{b.note && <span className="block opacity-40">{b.note}</span>}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div><p className="font-bold">선행 조건</p><p>{c.prerequisite}</p></div>
              </div>
            </motion.div>
          ))}
        </div>
        <motion.div {...fadeUp()} className="mx-5 md:mx-10 mt-10 pt-8" style={{ borderTop: `1px solid ${INK}`, fontFamily: "'Pretendard', sans-serif", wordBreak: 'keep-all' }}>
          <p className="text-[18px] font-bold" style={{ fontFamily: RYZE_FONT }}>Key Assumptions</p>
          <ul className="mt-4 flex flex-col gap-2 text-[15px] leading-[1.6]">
            {RYZE_ROADMAP_KEY_ASSUMPTIONS.map((a, i) => (
              <li key={i} className="flex gap-2"><span className="shrink-0">·</span><span>{a}</span></li>
            ))}
          </ul>
        </motion.div>
      </div>

      <div className="px-5 md:px-10 mt-16"><BackToWork /></div>
      <ChapterNext slug="planning" />
    </motion.div>
  );
};

// ─── 갤러리 챕터(Brand & Visuals / Content Design) ─────────────────────────────────
// 갤러리 본체(RyzeWorkGallery)는 PC와 같은 컴포넌트를 쓰고, 2560 캔버스 기준 고정 UI(라벨·목차·스크롤 표시)
// 대신 위쪽 머리말과 맨 아래 Back to Work만 둔다.
export const RyzeGalleryChapterCompact: React.FC<{ slug: string }> = ({ slug }) => {
  const title = RYZE_WORK_CHAPTERS.find((c) => c.slug === slug)?.title ?? '';
  useEffect(() => {
    stopRyzeGalleryVideoWarm(slug);
  }, [slug]);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen pb-40"
      style={{ backgroundColor: getRyzeGalleryBg(slug), color: PAGE_BG, fontFamily: RYZE_FONT }}
    >
      <CompactHeader title={title} dark />
      <RyzeWorkGallery slug={slug} />
      <div className="px-5 md:px-10"><BackToWork dark /></div>
      <ChapterNext slug={slug} />
    </motion.div>
  );
};
