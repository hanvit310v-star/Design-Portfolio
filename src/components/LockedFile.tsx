import { Download, FileText } from 'lucide-react';
import React, { useId, useState } from 'react';
import type { SideFile } from '../data/sideProjects';
import { getImageUrl } from '../ryze/shared';

// 비밀번호가 맞아야만 받을 수 있는 첨부 파일 카드(문서 아이콘 + 이름 + 형식·크기). 누르면 비밀번호 칸이 펼쳐진다.
// 서버가 없는 사이트라 "맞는지 검사"하는 대신, 암호화된 파일(.enc)을 브라우저에서 비밀번호로 직접 푼다.
// 비밀번호(숫자 6자리)가 틀리면 풀리지 않는다. 잠그는 쪽은 scripts/lock-file.mjs

const MAGIC = 'SIDE1';
const ITERATIONS = 3_000_000; // scripts/lock-file.mjs와 같아야 한다

class WrongPassword extends Error {}

const unlock = async (path: string, password: string) => {
  const res = await fetch(getImageUrl(path));
  const data = new Uint8Array(await res.arrayBuffer());
  if (!res.ok || new TextDecoder().decode(data.slice(0, 5)) !== MAGIC) throw new Error('잠긴 파일이 아님');

  const { subtle } = window.crypto;
  const base = await subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: data.slice(5, 21), iterations: ITERATIONS },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  );
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: data.slice(21, 33) }, key, data.slice(33))
    .catch(() => { throw new WrongPassword(); });
  const nameEnd = 2 + new DataView(plain).getUint16(0);
  return { name: new TextDecoder().decode(plain.slice(2, nameEnd)), blob: new Blob([plain.slice(nameEnd)]) };
};

const save = (name: string, blob: Blob) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
};

const CARD = 'max-w-[560px] rounded-xl border border-white/12 bg-white/[0.04] overflow-hidden';
const ROW = 'w-full flex items-center gap-3.5 pl-3 pr-5 py-2.5 text-left';

const FileInfo = ({ file, note }: { file: SideFile; note?: string }) => (
  <>
    <span className="flex-none w-10 h-10 rounded-lg bg-white/[0.08] flex items-center justify-center text-white/85">
      <FileText size={20} strokeWidth={1.5} aria-hidden="true" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-medium leading-snug break-keep">{file.label}</span>
      <span className="block mt-0.5 text-[13px] leading-snug text-white/60">{[file.type, file.size, note].filter(Boolean).join(' · ')}</span>
    </span>
  </>
);

const LockedFile = ({ file }: { file: SideFile }) => {
  const { path } = file;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'wrong' | 'failed' | 'done'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!path || password.length !== 6 || status === 'busy') return;
    setStatus('busy');
    try {
      const { name, blob } = await unlock(path, password);
      save(name, blob);
      setPassword('');
      setStatus('done');
    } catch (error) {
      setStatus(error instanceof WrongPassword ? 'wrong' : 'failed');
    }
  };

  const message = {
    idle: '',
    busy: '확인하고 있습니다.',
    wrong: '비밀번호가 맞지 않습니다.',
    failed: '파일을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    done: '다운로드를 시작했습니다.',
  }[status];

  // 아직 파일이 없는 항목은 누를 수 없는 카드로 보여준다
  if (!path) return <div className={`${CARD} ${ROW} opacity-60`}><FileInfo file={file} note="준비 중" /></div>;

  return (
    <div className={`${CARD} transition-colors duration-300 hover:border-white/25 ${open ? 'border-white/25' : ''}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`group ${ROW} cursor-pointer transition-colors duration-300 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-white`}
      >
        <FileInfo file={file} />
        <Download size={18} strokeWidth={1.5} aria-hidden="true" className="flex-none text-white/55 group-hover:text-white transition-colors duration-300" />
      </button>
      {open && (
        <form id={id} onSubmit={submit} className="px-3 pt-1 pb-3">
          <div className="flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              autoComplete="off"
              aria-label={`${file.label} 관리자 비밀번호 6자리`}
              aria-describedby={`${id}-message`}
              aria-invalid={status === 'wrong'}
              placeholder="관리자 비밀번호 6자리"
              value={password}
              onChange={(e) => { setPassword(e.target.value.replace(/\D/g, '')); if (status !== 'busy') setStatus('idle'); }}
              className="min-w-0 flex-1 h-10 px-4 rounded-lg bg-white/5 border border-white/20 text-base placeholder:text-white/50 outline-none focus:border-white transition-colors"
            />
            <button
              type="submit"
              disabled={password.length !== 6 || status === 'busy'}
              className="h-10 px-5 rounded-lg bg-white text-[#0a0a0a] text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-default transition-opacity"
            >
              다운로드
            </button>
          </div>
          <p id={`${id}-message`} role="status" className={`text-sm ${message ? 'mt-2.5' : ''} ${status === 'wrong' || status === 'failed' ? 'text-[#ff8a80]' : 'text-white/70'}`}>
            {message}
          </p>
        </form>
      )}
    </div>
  );
};

export default LockedFile;
