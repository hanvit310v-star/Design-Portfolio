import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { IMAGE_SIZES } from '../data/imageSizes';
import { formatSideDate, type SideProject } from '../data/sideProjects';
import { getImageUrl } from '../ryze/shared';
import LockedFile from './LockedFile';

// 사이드 프로젝트 공통 상세 팝업. 홈 위에 떠서 주소가 바뀌지 않고, 모든 작업이 이 틀 하나를 함께 쓴다.
// 열고 닫는 것은 SideProjects.tsx가 맡는다(AnimatePresence로 감싸 닫힐 때도 부드럽게 사라진다).
// 글꼴은 메인 프로젝트 상세(App.tsx의 ProjectDetail)와 같은 Pretendard다.
// 내용은 src/data/sideProjects.ts에서 채우고, 비어 있는 칸은 화면에서 숨긴다.

const HEADING = 'text-[20px] md:text-[22px] font-semibold leading-tight';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] gap-6 lg:gap-16 pt-14 md:pt-20">
    <h2 className={HEADING}>{title}</h2>
    <div className="min-w-0">{children}</div>
  </section>
);

interface Props {
  project: SideProject;
  next?: SideProject; // 책장에 보이는 순서로 다음 작업
  onClose: () => void;
  onSelect: (id: string) => void; // 팝업 안의 Next로 다른 작업을 볼 때
}

const SideProjectDetail: React.FC<Props> = ({ project, next, onClose, onSelect }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();

  // <dialog>의 showModal을 써서 포커스 가두기·Esc·뒤 화면 막기·닫은 뒤 포커스 복귀를 브라우저에 맡긴다.
  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    dialog.showModal();
    root.style.overflow = 'hidden'; // 팝업이 떠 있는 동안 뒤 화면이 스크롤되지 않게 한다
    return () => {
      root.style.overflow = prevOverflow;
      dialog.close();
    };
  }, []);

  // 보고 있는 동안 브라우저 탭 제목을 작업 제목으로 바꾼다.
  useEffect(() => {
    const prevTitle = document.title;
    document.title = project.title;
    return () => { document.title = prevTitle; };
  }, [project.title]);

  const facts = ([['분류', project.category], ['게시일', formatSideDate(project.date)], ['작업 기간', project.period], ['툴', project.tools]] as const).filter(([, value]) => value);

  return (
    <dialog
      ref={dialogRef}
      aria-label={project.title}
      onCancel={(e) => { e.preventDefault(); onClose(); }} // Esc
      onClose={(e) => { if (!e.currentTarget.open) onClose(); }} // 브라우저가 직접 닫은 경우
      className="fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none overflow-hidden bg-transparent text-white font-pretendard selection:bg-white/30 outline-none backdrop:bg-transparent"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80"
      />
      <motion.div
        initial={{ opacity: 0, y: reduced ? 0 : 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reduced ? 0 : 24, transition: { duration: 0.25, ease: 'easeIn' } }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-x-0 top-3 bottom-0 md:inset-y-8 md:inset-x-8 max-w-[1280px] mx-auto overflow-hidden rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#0a0a0a]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute z-10 top-3 right-3 md:top-5 md:right-5 w-11 h-11 rounded-full flex items-center justify-center bg-[#1a1a1a] border border-white/15 text-white/80 hover:text-white hover:bg-[#2a2a2a] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-white"
        >
          <X size={20} strokeWidth={1.5} />
        </button>
        {/* key: Next로 작업이 바뀌면 맨 위부터 다시 보여준다 */}
        <div key={project.id} className="ryze-no-scrollbar h-full overflow-y-auto overscroll-contain px-4 md:px-10 lg:px-16 pt-6 md:pt-12 pb-20 md:pb-24">
          <h1 className="pr-14 md:pr-16 mb-6 md:mb-10 text-[28px] md:text-[40px] font-bold leading-[1.25] tracking-tight break-keep">
            {project.title}
          </h1>

          <div className={`${project.video ? 'w-full aspect-video max-h-[72vh]' : 'h-[52vh] md:h-[min(66vh,620px)]'} rounded-2xl overflow-hidden bg-[#111]`}>
            {project.video ? (
              <video src={getImageUrl(project.video)} poster={getImageUrl(project.thumbnail)} controls playsInline preload="metadata" className="w-full h-full object-contain" />
            ) : (
              <img src={getImageUrl(project.thumbnail)} alt={project.title} className="w-full h-full object-contain" />
            )}
          </div>

          <Section title="Overview">
            {project.overview && (
              <p className="max-w-[36em] text-[17px] leading-[1.85] text-white/80 break-keep whitespace-pre-line">{project.overview}</p>
            )}
            <dl className={`grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-sm ${project.overview ? 'mt-8' : ''}`}>
              {facts.map(([label, value]) => (
                <React.Fragment key={label}>
                  <dt className="text-white/55">{label}</dt>
                  <dd>{value}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Section>

          {!!project.process?.length && (
            <Section title="Process">
              <div className="flex flex-col gap-10">
                {project.process.map((step) => {
                  const hasMedia = step.video || step.image;
                  return (
                    <div key={step.title} className={hasMedia ? 'grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8 items-center' : ''}>
                      {step.video ? (
                        <video src={getImageUrl(step.video)} poster={step.image && getImageUrl(step.image)} controls playsInline preload="metadata" className="w-full aspect-[4/3] object-contain rounded-xl bg-[#111]" />
                      ) : step.image ? (
                        <img src={getImageUrl(step.image)} alt={step.title} loading="lazy" className="w-full aspect-[4/3] object-cover rounded-xl bg-[#111]" />
                      ) : null}
                      <div>
                        <h3 className="text-[19px] font-semibold break-keep">{step.title}</h3>
                        <p className="mt-2 text-[15px] leading-[1.85] text-white/75 break-keep whitespace-pre-line">{step.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          {/* 메인 프로젝트 상세처럼 이미지를 틈 없이 이어 붙인다. 크기를 미리 알려 줘서 불러오는 동안 화면이 밀리지 않는다 */}
          {!!project.images?.length && (
            <section className="pt-14 md:pt-20">
              {!project.process?.length && <h2 className={`${HEADING} mb-6 md:mb-8`}>Process</h2>}
              <div className="rounded-2xl overflow-hidden">
                {project.images.map(({ src, mobile, alt }) => {
                  const [width, height] = IMAGE_SIZES[src] ?? [];
                  const [mobileWidth, mobileHeight] = (mobile && IMAGE_SIZES[mobile]) || [];
                  return (
                    <picture key={src}>
                      {mobile && <source media="(max-width: 767px)" srcSet={getImageUrl(mobile)} width={mobileWidth} height={mobileHeight} />}
                      <img src={getImageUrl(src)} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block w-full h-auto" />
                    </picture>
                  );
                })}
              </div>
            </section>
          )}

          {!!project.files?.length && (
            <Section title="Files">
              <ul className="flex flex-col gap-3">
                {project.files.map((file) => (
                  <li key={file.name}><LockedFile file={file} /></li>
                ))}
              </ul>
            </Section>
          )}

          {next && (
            <Section title="Next">
              <button type="button" onClick={() => onSelect(next.id)} className="text-left cursor-pointer text-[22px] md:text-[28px] font-bold leading-[1.25] tracking-tight text-white/80 hover:text-white transition-colors break-keep">
                {next.title}
              </button>
            </Section>
          )}
        </div>
      </motion.div>
    </dialog>
  );
};

export default SideProjectDetail;
