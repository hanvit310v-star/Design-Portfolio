import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { SIDE_PROJECTS, sideTitleClass } from '../data/sideProjects';
import { getImageUrl } from '../ryze/shared';

// 사이드 프로젝트 공통 상세 페이지 (/side/:id). 모든 작업이 이 틀 하나를 함께 쓴다.
// 내용은 src/data/sideProjects.ts에서 채우고, 비어 있는 칸은 화면에서 숨긴다.

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] gap-6 lg:gap-16 pt-14 md:pt-20">
    <h2 className="font-ivypresto font-light italic text-[34px] leading-tight">{title}</h2>
    <div className="min-w-0">{children}</div>
  </section>
);

// 돌아갈 때 홈 맨 위가 아니라 책장 위치로 가게 한다(SideProjects가 state를 읽는다).
const BackLink = () => (
  <Link to="/" state={{ to: 'side-projects' }} className="inline-block py-2.5 text-sm text-white/70 hover:text-white transition-colors">
    Side Projects로 돌아가기
  </Link>
);

const SideProjectDetail: React.FC = () => {
  const { id } = useParams();
  const index = SIDE_PROJECTS.findIndex((p) => p.id === id);
  const project = SIDE_PROJECTS[index];

  useEffect(() => { window.scrollTo(0, 0); }, []);

  const facts = project
    ? ([['분류', project.category], ['기간', project.period], ['도구', project.tools]] as const).filter(([, value]) => value)
    : [];
  const next = SIDE_PROJECTS.length > 1 ? SIDE_PROJECTS[(index + 1) % SIDE_PROJECTS.length] : undefined;

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-[#050505] text-white font-sans selection:bg-white/30 px-4 md:px-8 lg:px-20 pt-8 md:pt-10 pb-24 md:pb-32"
    >
      <div className="max-w-[1680px] mx-auto">
        <BackLink />
        {!project ? (
          <h1 className="mt-10 text-2xl font-semibold">작업을 찾을 수 없습니다.</h1>
        ) : (
          <>
            <h1
              className={`mt-5 md:mt-9 mb-6 md:mb-10 text-[44px] md:text-[80px] leading-[1.08] md:leading-[1.08] break-keep ${sideTitleClass(project.title)}`}
              style={{ textShadow: '0 0 18px rgba(255,255,255,0.3)' }}
            >
              {project.title}
            </h1>

            <div className="h-[52vh] md:h-[min(66vh,620px)] rounded-2xl overflow-hidden bg-[#111]">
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

            {!!project.images?.length && (
              <div className="flex flex-col gap-5 md:gap-8 pt-14 md:pt-20">
                {project.images.map((src, i) => (
                  <img key={src} src={getImageUrl(src)} alt={`${project.title} ${i + 1}`} loading="lazy" className="block w-full h-auto rounded-2xl" />
                ))}
              </div>
            )}

            {!!project.files?.length && (
              <Section title="Files">
                <ul>
                  {project.files.map((file) => {
                    const row = 'flex justify-between items-baseline gap-4 py-5 border-b border-white/15';
                    return (
                      <li key={file.label}>
                        {file.path ? (
                          <a href={getImageUrl(file.path)} target="_blank" rel="noopener noreferrer" className={`${row} hover:border-white transition-colors`}>
                            {file.label}
                            <span className="text-sm text-white/55">{file.type}</span>
                          </a>
                        ) : (
                          <div className={`${row} text-white/55`}>
                            {file.label}
                            <span className="text-sm">{file.type} · 준비 중</span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            {next && (
              <Section title="Next">
                <Link to={`/side/${next.id}`} className={`text-[34px] md:text-[46px] leading-tight md:leading-tight text-white/80 hover:text-white transition-colors break-keep ${sideTitleClass(next.title)}`}>
                  {next.title}
                </Link>
              </Section>
            )}
          </>
        )}
      </div>
    </motion.main>
  );
};

export default SideProjectDetail;
