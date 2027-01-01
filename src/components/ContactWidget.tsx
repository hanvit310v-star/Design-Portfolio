import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import React, { useEffect, useId, useRef, useState } from 'react';
import { CONTACT_ENDPOINT } from '../data/contact';

// 우하단 문의 버튼 + 채팅창 모양 패널. 보낸 내용은 중계 서버(contact-worker/)를 거쳐 텔레그램으로 온다.
// 개발 서버에서는 주소가 아직 없어도 화면을 볼 수 있게 로컬 중계 서버 주소를 대신 쓴다.
const ENDPOINT = CONTACT_ENDPOINT || (import.meta.env.DEV ? 'http://localhost:8787' : '');

const BUTTON_STEP = 64; // 탑 버튼·돋보기와 같은 세로 간격(버튼 48 + 여백 16)
const EASE = [0.16, 1, 0.3, 1] as const;

const FIELD = 'w-full rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-base md:text-[15px] text-white placeholder:text-white/50 outline-none focus:border-white/70 transition-colors';

const ERRORS: Record<number, string> = {
  400: '입력한 내용을 다시 확인해 주세요.',
  429: '잠시 뒤 다시 보내주세요. 짧은 시간에 여러 번 보냈습니다.',
};
const DEFAULT_ERROR = '보내지 못했습니다. 잠시 뒤 다시 시도해 주세요.';

const Bubble = ({ mine, children }: { mine?: boolean; children: React.ReactNode }) => (
  <p className={`max-w-[85%] w-fit px-4 py-3 rounded-2xl text-[15px] leading-relaxed whitespace-pre-line break-keep [overflow-wrap:anywhere] ${
    mine ? 'self-end rounded-br-md bg-white text-[#0a0a0a]' : 'rounded-bl-md bg-white/[0.08] text-white/90'
  }`}>
    {children}
  </p>
);

interface Props {
  visible: boolean;
  below: number; // 이 버튼 아래에 떠 있는 버튼 개수. 그만큼 위로 올라간다
  buttonClassName: string; // 탑 버튼과 같은 모양
}

const ContactWidget: React.FC<Props> = ({ visible, below, buttonClassName }) => {
  const id = useId();
  const reduced = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;
    // 터치 기기에서는 열자마자 키보드가 화면을 가리지 않도록 자동 포커스를 하지 않는다
    if (window.matchMedia('(pointer: fine)').matches) nameRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!ENDPOINT) return null;

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
      setError('');
    },
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    if (!form.name.trim() || !form.message.trim()) { setError('이름과 내용을 모두 적어주세요.'); return; }
    setStatus('sending');
    setError('');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, page: document.title }),
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) { setStatus('sent'); return; }
      setError(ERRORS[res.status] ?? DEFAULT_ERROR);
    } catch {
      setError(DEFAULT_ERROR);
    }
    setStatus('idle');
  };

  const writeAnother = () => {
    setForm((prev) => ({ ...prev, message: '' }));
    setStatus('idle');
  };

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.button
            ref={buttonRef}
            type="button"
            initial={{ opacity: 0, scale: 0.8, y: -BUTTON_STEP * below }}
            animate={{ opacity: 1, scale: 1, y: -BUTTON_STEP * below }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: reduced ? 0 : 0.3 }}
            onClick={() => setOpen(true)}
            aria-label="문의하기"
            aria-expanded={open}
            className={`${buttonClassName} cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white`}
          >
            <MessageCircle className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-labelledby={`${id}-title`}
            initial={{ opacity: 0, y: reduced ? 0 : 24, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : 16, scale: reduced ? 1 : 0.98, transition: { duration: 0.2, ease: 'easeIn' } }}
            transition={{ duration: 0.4, ease: EASE }}
            className="fixed z-[60] inset-x-3 bottom-3 sm:left-auto sm:right-8 sm:bottom-8 sm:w-[380px] max-h-[calc(100dvh-24px)] sm:max-h-[calc(100dvh-64px)] flex flex-col origin-bottom-right overflow-hidden rounded-2xl border border-white/15 bg-[#111] text-white font-pretendard shadow-2xl"
          >
            <header className="flex-none flex items-center justify-between pl-5 pr-3 py-3 border-b border-white/10">
              <h2 id={`${id}-title`} className="text-[17px] font-semibold">문의하기</h2>
              <button
                type="button"
                onClick={close}
                aria-label="닫기"
                className="w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-white"
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </header>

            <div className="ryze-no-scrollbar min-h-0 overflow-y-auto overscroll-contain p-5 flex flex-col gap-4">
              <Bubble>{'안녕하세요, 방문해 주셔서 감사합니다.\n문의를 남겨주시면\n이메일로 답장드리겠습니다.'}</Bubble>

              {status === 'sent' ? (
                <>
                  <Bubble mine>{form.message.trim()}</Bubble>
                  <div role="status"><Bubble>{`문의가 전달되었습니다.\n${form.email.trim()}로 답장드리겠습니다.`}</Bubble></div>
                  <button type="button" onClick={writeAnother} className="self-center mt-1 px-4 h-10 rounded-full text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer">
                    문의 더 남기기
                  </button>
                </>
              ) : (
                <form onSubmit={submit} className="flex flex-col gap-2.5">
                  <input ref={nameRef} required maxLength={40} autoComplete="name" aria-label="이름" placeholder="이름" className={`${FIELD} h-11`} {...field('name')} />
                  <input required type="email" maxLength={100} pattern="[^\s@]+@[^\s@]+\.[^\s@]+" title="name@example.com 형식으로 적어주세요." autoComplete="email" aria-label="답장받을 이메일" placeholder="답장받을 이메일" className={`${FIELD} h-11`} {...field('email')} />
                  <textarea required maxLength={2000} rows={5} aria-label="문의 내용" placeholder="문의 내용" className={`${FIELD} py-3 leading-relaxed resize-none`} {...field('message')} />
                  {/* 봇만 채우는 숨은 칸. 사람에게는 보이지 않고 키보드로도 닿지 않는다 */}
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...field('website')} />
                  <p role="alert" className="text-sm text-[#ff8a80] empty:hidden">{error}</p>
                  <button
                    type="submit"
                    disabled={status === 'sending'}
                    className="mt-1 h-11 rounded-xl bg-white text-[#0a0a0a] text-[15px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/90 disabled:opacity-50 disabled:cursor-default transition focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {status === 'sending' ? '보내는 중' : <>보내기 <ArrowUp size={16} strokeWidth={2} aria-hidden="true" /></>}
                  </button>
                  <p className="text-xs leading-relaxed text-white/55 break-keep">
                    보내기를 누르면 답장을 위한 이름과 이메일 수집에 동의하게 됩니다. 내용은 텔레그램으로 전달되며 답장 외에는 쓰지 않습니다.
                  </p>
                </form>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};

export default ContactWidget;
