import React from 'react';
import { motion } from 'motion/react';

// 홈의 포트폴리오 ↔ 사원증(About Me) 사이에 들어가는 "AI Archive" 바로가기 띠.
// 디자인은 아카이브 사이트(https://hanvit310v-star.github.io/ai-archive/)의 토큰을 그대로 따른다:
//   흰 종이(#fff) + 잉크(#0d0d0d), 넓은 Archivo 800(폭 112%), 1px 잉크 선.
//   Archivo 폰트는 index.html의 구글 폰트 <link>에서 불러온다.
// 섹션 전체가 링크라, 아무 곳이나 누르면 아카이브 사이트가 새 탭으로 열린다.
//
// 반응형: 제목 크기를 화면 너비(vw)가 아니라 "이 섹션 안쪽 너비"(cqw, container query 단위)에 맞춘다.
//   → 휴대폰·태블릿·데스크톱 어디서든 제목+화살표가 같은 비율(≈90%)로 가로를 채운다.
// 호버: 글자 사이가 벌어지며 오른쪽으로 밀려나고, 항상 보이는 화살표도 글자 끝에 붙어 함께 밀려난다.
const ARCHIVE_URL = 'https://hanvit310v-star.github.io/ai-archive/';

const INK = '#0d0d0d';
const HAIR = '#e3e3df';
// 메타 줄 — 오른쪽에 나열할 형식들과, 그 사이 슬래시 색(아카이브 사이트의 --placeholder 값)
const META_FORMATS = ['Essays', 'Videos', 'Photos'];
const META_SLASH = '#8a8a86';
const DISPLAY_FONT = "'Archivo', 'Pretendard', sans-serif";
// 호버 움직임 공통 곡선 — 아카이브 사이트의 --ease 값
const EASE = 'ease-[cubic-bezier(0.2,0.7,0.1,1)]';
// 호버 글로우 — 가까운 빛(좁고 조금 진함) + 먼 빛(넓고 아주 옅음) 두 겹으로 은은하게 번지게 한다.
// 더 밝게: 0.33 / 0.15 값을 올리기, 더 멀리 퍼지게: 56px / 160px 값을 올리기.
const GLOW_SHADOW = '0 0 56px 3px rgba(255,255,255,0.33), 0 0 160px 16px rgba(255,255,255,0.15)';

// 첨부 디자인의 화살표: 긴 가로선 + 오른쪽 끝 위쪽으로만 꺾인 짧은 사선(한쪽 날개).
// 선 굵기는 바로 위 구분선과 같은 1px — 화면 크기와 무관하게 일정하도록 non-scaling-stroke를 쓴다.
// 가로선과 사선을 "한 번에 이어 그린 꺾인 선" 하나로 만들어야 끝 꼭짓점이 뾰족하게 딱 맞는다
// (두 선을 따로 그리면 끝이 겹치기만 해서 모서리가 어긋나 보인다). 꼭짓점은 miter(뾰족한 이음)로 처리.
const ArchiveArrow = () => (
  <svg
    viewBox="0 0 110 24"
    fill="none"
    aria-hidden="true"
    className="block w-full h-auto overflow-visible stroke-current [stroke-width:1px]"
    strokeLinecap="butt"
    strokeLinejoin="miter"
    strokeMiterlimit={10}
  >
    <path d="M0 23H108L80 2" vectorEffect="non-scaling-stroke" />
  </svg>
);

const AiArchiveSection = React.memo(() => (
  <section
    id="ai-archive"
    // z-[1]: 호버 글로우가 아래 About Me 섹션(뒤에 그려지는 형제)에 가려지지 않도록 한 층 위로 올린다.
    className="group/section relative z-[1] bg-white px-4 md:px-8 lg:px-20 py-12 md:py-16 lg:py-20"
    style={{ color: INK }}
  >
    {/* 호버 글로우 — 섹션과 같은 크기의 투명 레이어에 흰 바깥 그림자를 준다. 섹션이 화면 가로를 꽉 채우므로
        빛은 위(포트폴리오)·아래(About Me) 경계로만 번진다. 평소 투명도 0 → 호버 시 1로 서서히(0.7초) 켜진다.
        (그림자 자체를 바꾸지 않고 투명도만 바꿔서 GPU가 가볍게 처리한다) */}
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 opacity-0 group-hover/section:opacity-100 transition-opacity duration-700 ${EASE}`}
      style={{ boxShadow: GLOW_SHADOW }}
    />
    <motion.a
      href={ARCHIVE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="AI Archive 사이트 새 탭으로 열기"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
      className="group block max-w-[1680px] mx-auto @container"
    >
      {/* 잡지 표지 맨 윗줄(메타 정보) — 아카이브 사이트의 라벨 스타일(굵은 대문자 + 넓은 자간).
          슬래시는 옅은 회색·얇은 굵기로 낮춰 단어 사이에 리듬을 준다. */}
      <div className="flex items-baseline justify-between gap-4 pb-3 md:pb-4 text-[11px] md:text-[12px] font-bold uppercase tracking-[0.16em] leading-none whitespace-nowrap">
        <span>Cho Han Vit</span>
        <span>
          {META_FORMATS.map((f, i) => (
            <React.Fragment key={f}>
              {i > 0 && <span className="mx-[0.6em] font-normal" style={{ color: META_SLASH }}>/</span>}
              {f}
            </React.Fragment>
          ))}
        </span>
      </div>

      {/* 큰 워드마크 + 화살표 — 위 검정 선과의 간격: 휴대폰 32px / 태블릿 48px / 데스크톱 64px */}
      <div className="border-t" style={{ borderColor: INK }}>
        <h2
          className="pt-8 md:pt-12 lg:pt-16 flex items-center whitespace-nowrap uppercase leading-[0.82]"
          style={{
            fontFamily: DISPLAY_FONT,
            fontWeight: 800,
            fontStretch: '112%',
            // 섹션 안쪽 너비의 12.5% — 최소 36px(아주 좁은 폰), 최대 210px(아주 넓은 모니터)
            fontSize: 'clamp(36px, 12.5cqw, 210px)',
          }}
        >
          <span className={`tracking-[-0.045em] group-hover:tracking-[-0.03em] transition-[letter-spacing] duration-700 ${EASE}`}>
            AI Archive
          </span>
          {/* 화살표: 글자처럼 항상 보인다. 글자 바로 뒤(같은 줄)에 붙어 있어서, 호버 때 글자 사이가 벌어지며
              제목이 오른쪽으로 길어지면 화살표도 그만큼 같은 속도·곡선으로 오른쪽으로 밀려난다.
              ml = 글자와의 간격(0.25em) + 오른쪽으로 10px 더 띄움 */}
          <span className="ml-[calc(0.25em+10px)] w-[0.8em] shrink-0 translate-y-[-0.06em]">
            <ArchiveArrow />
          </span>
        </h2>
      </div>

      {/* 소개 문장 — 잉크색(#0d0d0d), 휴대폰 15.5px / 태블릿 이상 17.5px, 줄간격 1.9 */}
      <div className="mt-6 md:mt-8 lg:mt-10 pt-4 md:pt-5 border-t" style={{ borderColor: HAIR }}>
        <p
          className="text-[15.5px] md:text-[17.5px] leading-[1.9] break-keep"
          style={{ color: INK, fontFamily: "'Pretendard', sans-serif", fontWeight: 400 }}
        >
          AI와 마주한 순간들의 흔적을 기록하는 공간입니다.
        </p>
      </div>
    </motion.a>
  </section>
));

export default AiArchiveSection;
