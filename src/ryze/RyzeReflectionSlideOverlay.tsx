// REFLECTION 슬라이드 전환 패널(카드 그리드 4번 카드 → /projects/4).
//
// 왜 라우트 바깥(AppRoutes)에 두나:
//  예전엔 이 패널이 카드 그리드(RyzeProjectsSection) 안에 있어서, 주소를 /projects/4로 바꾸는 순간
//  패널이 통째로 사라지고 /projects/4 화면이 새로 그려졌다. 그래서 ① 깜빡임을 숨기려고 글자 리빌이
//  다 끝날 때까지 주소 변경을 미뤘고(슬라이드가 끝났는데 주소가 늦게 바뀜), ② 그래도 새 화면의 사진이
//  다시 페이드인되며 깜빡였다. 라우트가 바뀌어도 살아 있는 이곳에 두면:
//   1) 슬라이드가 끝나는 즉시 주소를 /projects/4로 바꾸고(아래에서 같은 화면이 instant로 그려짐),
//   2) 이 패널은 그 위에서 글자 리빌을 끝까지 재생한 뒤, 똑같은 아래 화면과 바로 교체된다(깜빡임 없음).
//  나갈 때(Back to Main)는 다른 RYZE 화면과 똑같이 페이드아웃만 한다 — 슬라이드로 빠지지 않는다.
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { RyzeMusicToggleWithLabel } from './shared';
import { RYZE_REFLECTION_BG, RYZE_REFLECTION_REVEAL_DELAY, RYZE_REFLECTION_SLIDE, RyzeReflection } from './RyzeReflection';

const RYZE_REFLECTION_FADE_OUT = 0.4; // 슬라이드 도중 뒤로가기 시 패널이 사라지는 시간(초) — 라우트 페이드와 같은 값

type Phase = 'idle' | 'sliding' | 'revealing';

export function useRyzeReflectionSlide() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('idle');
  // 패널이 사라질 때 페이드할지(슬라이드 도중 뒤로가기) / 즉시 교체할지(아래에 같은 화면이 이미 있음)
  const [fadeOnExit, setFadeOnExit] = useState(false);
  const phaseRef = useRef<Phase>('idle');
  const go = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  const open = useCallback(() => {
    if (phaseRef.current !== 'idle') return;
    setFadeOnExit(false);
    go('sliding');
  }, []);

  // 슬라이드가 끝난 순간 — 주소를 바꾼다. 아래 /projects/4는 "이미 다 나타난 상태"로 그려진다.
  const onSlideDone = useCallback(() => {
    if (phaseRef.current !== 'sliding') return;
    go('revealing');
    navigate('/projects/4', { state: { ryzeReflectionSlide: true } });
  }, [navigate]);

  // 글자 리빌이 끝남 — 아래 화면과 똑같으므로 애니메이션 없이 바로 걷어낸다.
  const onRevealDone = useCallback(() => {
    if (phaseRef.current !== 'revealing') return;
    setFadeOnExit(false);
    go('idle');
  }, []);

  const onBack = useCallback(() => {
    const p = phaseRef.current;
    if (p === 'idle') return;
    if (p === 'revealing') {
      // 주소가 이미 /projects/4 — 패널은 즉시 걷고, 아래 같은 화면이 일반 라우트 페이드아웃으로 나간다.
      setFadeOnExit(false);
      go('idle');
      navigate('/project-new');
    } else {
      // 슬라이드 도중(주소는 아직 /project-new) — 패널만 페이드아웃, 그 아래 카드 그리드는 즉시 제자리로.
      setFadeOnExit(true);
      go('idle');
    }
  }, [navigate]);

  const context = useMemo(() => ({ active: phase !== 'idle', open }), [phase, open]);
  return { context, overlayProps: { open: phase !== 'idle', fadeOnExit, onSlideDone, onRevealDone, onBack } };
}

export const RyzeReflectionSlideOverlay: React.FC<{
  open: boolean;
  fadeOnExit: boolean;
  onSlideDone: () => void;
  onRevealDone: () => void;
  onBack: () => void;
}> = ({ open, fadeOnExit, onSlideDone, onRevealDone, onBack }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        key="ryze-reflection-panel"
        className="fixed inset-0 z-[60] overflow-hidden"
        style={{ backgroundColor: RYZE_REFLECTION_BG }}
        initial={{ x: '100%' }}
        animate={{ x: '0%' }}
        // exit은 슬라이드가 아니라 페이드(또는 즉시 교체) — 나갈 때 슬라이드와 페이드가 겹치지 않게.
        exit={{ opacity: 0, transition: { duration: fadeOnExit ? RYZE_REFLECTION_FADE_OUT : 0 } }}
        transition={RYZE_REFLECTION_SLIDE}
        onAnimationComplete={(def) => {
          if ((def as { x?: string }).x === '0%') onSlideDone();
        }}
      >
        <RyzeReflection revealDelay={RYZE_REFLECTION_REVEAL_DELAY} onBack={onBack} onRevealDone={onRevealDone} />
        {/* BGM 토글 — /projects/4 라우트에서 App.tsx가 띄우는 토글과 같은 자리·색이라, 교체돼도 그대로 이어진다. */}
        <div className="absolute z-30 top-[14px] right-3 md:right-5">
          <RyzeMusicToggleWithLabel onDarkBg={false} />
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);
