import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { EMPTY_CARDS, SIDE_CATEGORIES, SIDE_PROJECTS, formatSideDate, sideTitleClass, type SideCategory, type SideProject } from '../data/sideProjects';
import { getImageUrl } from '../ryze/shared';
import SideProjectDetail from './SideProjectDetail';

// 홈 Portfolio 섹션의 메인 4개 아래에 붙는 "책장" 배치.
// 작업이 책등처럼 한 줄에 꽂혀 있고, 마우스를 올린(휴대폰에서는 누른) 작업만 컬러로 펼쳐진다.
// 내용은 src/data/sideProjects.ts에서만 수정한다 — 작업 개수에 맞춰 책장 폭이 자동으로 정해진다:
//   적을 때  : 책장이 작업 수만큼만 차지하고, 남는 오른쪽에 제목·소개가 들어간다
//   많을 때  : 책장이 가로를 꽉 채우고 책등이 점점 얇아진다(최소 폭부터는 옆으로 스크롤)

type Filter = 'All' | SideCategory;
type Sort = 'newest' | 'oldest';

const TABS: { name: Filter; count: number }[] = [
  { name: 'All' as Filter, count: SIDE_PROJECTS.length },
  ...SIDE_CATEGORIES.map((name) => ({
    name: name as Filter,
    count: SIDE_PROJECTS.filter((p) => p.category === name).length,
  })),
].filter((tab) => tab.count > 0);

// 게시일순 목록. 날짜가 같으면 sideProjects.ts에 적은 차례를 따른다.
const SORTED: Record<Sort, SideProject[]> = {
  newest: [...SIDE_PROJECTS].sort((a, b) => b.date.localeCompare(a.date)),
  oldest: [...SIDE_PROJECTS].sort((a, b) => a.date.localeCompare(b.date)),
};

const matches = (p: SideProject, filter: Filter) => filter === 'All' || p.category === filter;

const GAP = 6; // 책등 사이 간격
const SPINE_WIDTH = 180; // 자리가 넉넉할 때 접힌 책등의 폭
const INFO_MIN = 320; // 오른쪽에 제목·소개를 넣을 수 있는 최소 폭
const INFO_GAP = 48; // 책장과 소개 글 사이 간격
// 펼쳐지는 동안 책등들이 마우스 밑으로 지나가며 연달아 열리지 않도록 잠시 무시하는 시간(ms)
const OPEN_LOCK_MS = 180;

const spineMin = (W: number) => (W < 640 ? 40 : 28); // 접힌 책등의 최소 폭

// 펼쳤을 때의 폭. 이미지가 잘리지 않게 비율대로 펼치되, 다른 책등이 최소 폭은 갖도록 남겨 둔다.
const openWidth = (p: SideProject, count: number, W: number, H: number) => {
  const natural = H * Math.min(p.ratio ?? 0.8, 16 / 9);
  if (W < 640) return Math.min(natural, count === 1 ? W : 250);
  if (count === 1) return Math.min(natural, W * 0.6);
  return Math.min(natural, Math.max(W * 0.45, W - (count - 1) * (spineMin(W) + GAP)));
};

// 보이는 작업들의 폭(px)을 정한다. 어떤 작업이 펼쳐져도 전체 폭(total)이 같게 맞춰서 오른쪽 끝이 흔들리지 않게 한다.
// emptyCount는 뒤에 붙는 빈 카드 수 — 접힌 책등과 같은 폭을 쓴다.
const layoutShelf = (items: SideProject[], emptyCount: number, activeId: string, W: number, H: number) => {
  const n = items.length + emptyCount;
  const gaps = GAP * (n - 1);
  const widest = Math.max(...items.map((p) => openWidth(p, n, W, H)));
  const compact = widest + SPINE_WIDTH * (n - 1) + gaps;
  const hasInfo = W >= 640 && W - compact >= INFO_MIN + INFO_GAP;
  const total = hasInfo ? compact : W;

  const active = items.find((p) => p.id === activeId) ?? items[0];
  let open = n === 1 ? total : openWidth(active, n, W, H);
  let closed = 0;
  if (n > 1) {
    closed = Math.max(spineMin(W), Math.min((total - open - gaps) / (n - 1), open)); // 남는 폭은 접힌 책등들이 나눠 갖되, 펼친 작업보다 넓어지지는 않는다
    if (!hasInfo) open = Math.max(open, total - gaps - closed * (n - 1)); // 그래도 남으면 펼친 작업이 채운다
  }
  return { total, hasInfo, open, closed };
};

// 다른 페이지(메인 프로젝트)에 다녀왔을 때 보던 분류·정렬과 작업이 그대로 펼쳐져 있도록 기억해 둔다.
const remembered: { filter: Filter; sort: Sort; id: string } = { filter: 'All', sort: 'newest', id: SORTED.newest[0]?.id ?? '' };

const SpineMedia = ({ project, playing }: { project: SideProject; playing: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {});
    else {
      v.pause();
      v.currentTime = 0; // 다음에 다시 처음부터, 멈춘 동안에는 첫 장면이 보이게
    }
  }, [playing]);

  const src = project.preview ?? project.video;
  const style = { objectPosition: project.focus };
  return src ? (
    <video ref={videoRef} src={getImageUrl(src)} style={style} poster={getImageUrl(project.thumbnail)} muted loop playsInline preload="none" className="side-spine-media" />
  ) : (
    <img src={getImageUrl(project.thumbnail)} alt="" style={style} draggable={false} loading="lazy" className="side-spine-media" />
  );
};

const SideProjects = React.memo(() => {
  const [filter, setFilter] = useState<Filter>(remembered.filter);
  const [sort, setSort] = useState<Sort>(remembered.sort);
  const [activeId, setActiveId] = useState(remembered.id);
  const [engaged, setEngaged] = useState(false); // 마우스·키보드·터치로 책장을 보고 있는 중인지 (영상 미리보기용)
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [animated, setAnimated] = useState(false); // 처음 그릴 때와 창 크기를 바꿀 때는 애니메이션 없이 바로 맞춘다
  const [openId, setOpenId] = useState<string | null>(null); // 상세 팝업으로 보고 있는 작업
  const frameRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const lockUntil = useRef(0);
  const pointerType = useRef('mouse');
  const closing = useRef(false);
  const beforeSort = useRef<Map<Element, number> | null>(null); // 정렬을 바꾸기 직전 책등들의 위치

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const W = frame.clientWidth;
      const H = frame.clientHeight;
      setSize((prev) => (prev.W === W && prev.H === H ? prev : { W, H }));
      setAnimated(false);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  // 팝업은 주소를 바꾸지 않는다. 대신 방문 기록에 같은 주소로 한 칸을 쌓아 두어,
  // 뒤로 가기(휴대폰의 뒤로 가기 포함)를 누르면 사이트를 벗어나지 않고 팝업만 닫힌다.
  useEffect(() => {
    const sync = (e: PopStateEvent) => {
      closing.current = false;
      setOpenId(e.state?.side ?? null);
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const openDetail = (id: string) => {
    window.history.pushState({ ...window.history.state, side: id }, '');
    setOpenId(id);
  };
  const switchDetail = (id: string) => {
    window.history.replaceState({ ...window.history.state, side: id }, '');
    setFilter((f) => (matches(SIDE_PROJECTS.find((p) => p.id === id)!, f) ? f : 'All'));
    setActiveId(id); // 닫았을 때 마지막으로 본 작업이 펼쳐져 있게 한다
    setOpenId(id);
  };
  const closeDetail = () => {
    if (closing.current || !window.history.state?.side) return; // 연달아 눌러도 한 칸만 되돌아간다
    closing.current = true;
    window.history.back();
  };

  useEffect(() => {
    remembered.filter = filter;
    remembered.sort = sort;
    remembered.id = activeId;
  }, [filter, sort, activeId]);

  // 정렬을 바꾸면 책등이 순간이동하지 않고 원래 자리에서 새 자리로 미끄러진다. 시간·곡선은 폭 변화(index.css)와 같다.
  useLayoutEffect(() => {
    const before = beforeSort.current;
    beforeSort.current = null;
    if (!before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    before.forEach((left, el) => {
      const dx = left - el.getBoundingClientRect().left;
      if (dx) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' });
    });
  }, [sort]);

  const active = SIDE_PROJECTS.find((p) => p.id === activeId);
  if (!active) return null; // 작업이 하나도 없으면 이 영역 자체를 숨긴다

  const { W, H } = size;
  const projects = SORTED[sort];
  const visible = projects.filter((p) => matches(p, filter));
  const emptyCount = filter === 'All' ? EMPTY_CARDS : 0; // 빈 카드는 분류가 없으므로 All에서만 보인다
  const shelf = layoutShelf(visible, emptyCount, activeId, W, H);
  // 전체 작업 수가 적으면 제목이 항상 오른쪽에 있으므로 아래 제목 줄은 아예 만들지 않는다.
  // (분류를 바꿀 때마다 섹션 높이가 변하지 않도록 '전체' 기준으로만 정한다)
  const needsCaption = !layoutShelf(SIDE_PROJECTS, EMPTY_CARDS, activeId, W, H).hasInfo;

  const open = (id: string) => {
    setEngaged(true);
    setAnimated(true);
    if (id !== activeId) setActiveId(id);
  };

  const selectFilter = (next: Filter) => {
    if (next === filter) return;
    setAnimated(true);
    setFilter(next);
    if (!matches(active, next)) setActiveId(projects.find((p) => matches(p, next))!.id);
    shelfRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  // 정렬을 바꾸면 새 순서의 맨 앞 작업을 펼친다.
  const toggleSort = () => {
    const next: Sort = sort === 'newest' ? 'oldest' : 'newest';
    const shelfEl = shelfRef.current;
    if (shelfEl) {
      beforeSort.current = new Map([...shelfEl.children].map((el) => [el, el.getBoundingClientRect().left]));
      shelfEl.scrollLeft = 0;
    }
    setAnimated(true);
    setSort(next);
    setActiveId(SORTED[next].find((p) => matches(p, filter))!.id);
  };

  // 휴대폰: 누른 작업이 화면 밖으로 걸쳐 펼쳐지면 다 보이도록 책장을 옆으로 민다(펼침이 끝난 뒤).
  const revealAfterOpen = (el: HTMLElement) => {
    window.setTimeout(() => {
      const box = shelfRef.current;
      if (!box) return;
      const s = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const dx = r.right > s.right - 16 ? r.right - s.right + 16 : r.left < s.left ? r.left - s.left : 0;
      if (dx) box.scrollBy({ left: dx, behavior: 'smooth' });
    }, 680);
  };

  const detail = projects.find((p) => p.id === openId);
  const nextDetail = detail && projects.length > 1 ? projects[(projects.indexOf(detail) + 1) % projects.length] : undefined;

  return (
    <div id="side-projects" className="mt-24 md:mt-36 pt-14 border-t border-white/10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-8">
        <h2
          className="font-ivypresto text-[40px] md:text-5xl leading-none md:leading-none font-light italic whitespace-nowrap"
          style={{ textShadow: '0 0 18px rgba(255,255,255,0.22)' }}
        >
          Side Projects
        </h2>
        {/* 목차: 왼쪽은 분류, 오른쪽은 날짜순 정렬. 작업이 적어도 항상 보인다 */}
        <div className="flex items-center justify-between gap-5 md:gap-8">
          <div
            role="group"
            aria-label="사이드 프로젝트 분류"
            className="ryze-no-scrollbar min-w-0 flex gap-6 md:gap-8 overflow-x-auto"
          >
            {TABS.map(({ name, count }) => {
              const on = filter === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => selectFilter(name)}
                  className={`relative py-3 whitespace-nowrap text-sm cursor-pointer transition-colors duration-300 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:bg-white after:origin-left after:transition-transform after:duration-500 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-white ${on ? 'text-white after:scale-x-100' : 'text-white/55 hover:text-white after:scale-x-0'}`}
                >
                  {name}
                  <sup className="ml-[5px] text-[11px] tabular-nums">{count}</sup>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={toggleSort}
            aria-label={`날짜순 정렬, 지금은 ${sort === 'newest' ? '최신순' : '오래된순'}`}
            className="flex-none flex items-center gap-1.5 py-3 pl-5 md:pl-8 text-sm whitespace-nowrap cursor-pointer text-white/55 hover:text-white transition-colors duration-300 relative before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-3.5 before:w-px before:bg-white/20 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-white"
          >
            {sort === 'newest' ? '최신순' : '오래된순'}
            <ArrowDown size={14} strokeWidth={1.5} aria-hidden="true" className={`transition-transform duration-500 ${sort === 'newest' ? '' : 'rotate-180'}`} />
          </button>
        </div>
      </div>

      {/* 모양·움직임은 index.css의 .side-shelf / .side-spine, 폭은 위 layoutShelf가 정한다 */}
      <div ref={frameRef} className="side-frame relative mt-6 md:mt-9">
        <div
          ref={shelfRef}
          className={`side-shelf ryze-no-scrollbar ${animated ? 'is-animated' : ''}`}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setEngaged(false); }}
        >
          {W > 0 && projects.map((project, i) => {
            const isActive = project.id === activeId;
            const isOff = !matches(project, filter);
            const isLast = emptyCount === 0 && project === visible[visible.length - 1];
            return (
              <button
                key={project.id}
                type="button"
                aria-haspopup="dialog"
                aria-label={`${project.title}, ${project.category}, 게시일 ${formatSideDate(project.date)}`}
                aria-hidden={isOff || undefined}
                tabIndex={isOff ? -1 : 0}
                className={`side-spine cursor-pointer ${isActive ? 'is-active' : ''} ${isOff ? 'is-off' : ''}`}
                style={{
                  width: isOff ? 0 : isActive ? shelf.open : shelf.closed,
                  marginRight: isOff || isLast ? 0 : GAP,
                  '--media-w': `${openWidth(project, SIDE_PROJECTS.length + EMPTY_CARDS, W, H)}px`,
                } as React.CSSProperties}
                onPointerDown={(e) => { pointerType.current = e.pointerType; }}
                onPointerMove={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  pointerType.current = 'mouse';
                  const now = performance.now();
                  if (isActive) { if (!engaged) setEngaged(true); return; }
                  if (now < lockUntil.current) return;
                  lockUntil.current = now + OPEN_LOCK_MS;
                  open(project.id);
                }}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) open(project.id); }}
                onClick={(e) => {
                  // 터치: 첫 번째 누름은 펼치기, 펼쳐진 것을 다시 누르면 상세 팝업
                  if (pointerType.current !== 'mouse' && !isActive) {
                    open(project.id);
                    revealAfterOpen(e.currentTarget);
                    return;
                  }
                  open(project.id);
                  openDetail(project.id);
                }}
              >
                <SpineMedia project={project} playing={isActive && engaged && !openId} />
                <span className="side-spine-number">{String(i + 1).padStart(2, '0')}</span>
              </button>
            );
          })}
          {W > 0 && Array.from({ length: EMPTY_CARDS }, (_, i) => (
            // 아직 내용이 없는 자리 — 버튼이 아니라서 눌러도 아무 일도 일어나지 않는다
            <div
              key={`empty-${i}`}
              aria-hidden="true"
              className={`side-spine is-empty ${emptyCount ? '' : 'is-off'}`}
              style={{ width: emptyCount ? shelf.closed : 0, marginRight: emptyCount && i < EMPTY_CARDS - 1 ? GAP : 0 }}
            >
              <span className="side-empty-label">Coming Soon</span>
            </div>
          ))}
        </div>

        {shelf.hasInfo && W > 0 && (
          // 책장이 짧을 때 남는 오른쪽 자리에 들어가는 제목·소개.
          // 분류를 바꿔 새로 나타날 때는 책장이 다 줄어든 뒤에 보이도록 늦게 켠다(is-late).
          <div className={`absolute bottom-0 right-0 ${animated ? 'side-fade is-late' : ''}`} style={{ left: shelf.total + INFO_GAP }}>
            <div key={active.id} onClick={() => openDetail(active.id)} className="side-title side-fade w-fit cursor-pointer">
              <span className="block text-sm text-white/60">{active.category} · <time dateTime={active.date}>{formatSideDate(active.date)}</time></span>
              <h3 className={`mt-3 text-[32px] lg:text-[44px] leading-[1.15] lg:leading-[1.15] break-keep ${sideTitleClass(active.title)}`}><button type="button" aria-haspopup="dialog" className="text-left cursor-pointer">{active.title}</button></h3>
              {active.overview && (
                <p className="mt-4 max-w-[30em] text-[15px] leading-[1.8] text-white/70 break-keep line-clamp-4">{active.overview}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {needsCaption && (
        <div className={`mt-5 min-h-[58px] md:min-h-10 ${shelf.hasInfo ? 'invisible' : ''}`}>
          <div key={active.id} onClick={() => openDetail(active.id)} className="side-title side-fade cursor-pointer flex flex-wrap items-baseline gap-x-5 gap-y-1 w-fit">
            <h3 className={`w-full md:w-auto text-[26px] md:text-3xl leading-tight md:leading-tight break-keep ${sideTitleClass(active.title)}`}><button type="button" aria-haspopup="dialog" className="text-left cursor-pointer">{active.title}</button></h3>
            <span className="text-sm text-white/60">{active.category} · <time dateTime={active.date}>{formatSideDate(active.date)}</time></span>
          </div>
        </div>
      )}

      <AnimatePresence>
        {detail && <SideProjectDetail key="detail" project={detail} next={nextDetail} onClose={closeDetail} onSelect={switchDetail} />}
      </AnimatePresence>
    </div>
  );
});

export default SideProjects;
