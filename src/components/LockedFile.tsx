import { Download, FileText } from 'lucide-react';
import React, { useId, useState } from 'react';
import type { SideFile } from '../data/sideProjects';
import { getImageUrl } from '../ryze/shared';

// 비밀번호가 맞아야만 받을 수 있는 첨부 파일 카드(문서 아이콘 + 확장자를 뺀 원본 파일 이름 + 형식·크기). 누르면 비밀번호 칸이 펼쳐진다.
// 서버가 없는 사이트라 "맞는지 검사"하는 대신, 암호화된 파일(.enc)을 브라우저에서 비밀번호로 직접 푼다.
// 비밀번호(숫자 6자리)로 key.json의 열쇠(개인 키)를 풀고, 그 열쇠로 파일을 연다. 틀리면 열쇠가 풀리지 않는다.
// 잠그는 쪽은 scripts/lock-file.mjs, 비밀번호를 정하는 쪽은 scripts/lock-password.mjs

const MAGIC = 'SIDE2';

class WrongPassword extends Error {}

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

const unlock = async (path: string, password: string) => {
  // 파일이나 비밀번호를 바꾼 직후에도 예전 것을 쓰지 않도록 항상 최신인지 확인한다
  const [keyRes, res] = await Promise.all(['side/files/key.json', path].map((p) => fetch(getImageUrl(p), { cache: 'no-cache' })));
  if (!keyRes.ok || !res.ok) throw new Error('파일을 찾을 수 없음');
  const lock = await keyRes.json();
  const data = new Uint8Array(await res.arrayBuffer());
  if (new TextDecoder().decode(data.slice(0, 5)) !== MAGIC) throw new Error('잠긴 파일이 아님');

  const { subtle } = window.crypto;
  const base = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const wrapper = await subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(lock.salt), iterations: lock.iterations },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  );
  const pkcs8 = await subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(lock.iv) }, wrapper, fromBase64(lock.privateKey))
    .catch(() => { throw new WrongPassword(); });
  const rsa = await subtle.importKey('pkcs8', pkcs8, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
  const aes = await subtle.importKey('raw', await subtle.decrypt({ name: 'RSA-OAEP' }, rsa, data.slice(5, 389)), 'AES-GCM', false, ['decrypt']);
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: data.slice(389, 401) }, aes, data.slice(401));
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
      <span className="block text-[15px] font-medium leading-snug [overflow-wrap:anywhere]">{file.name}</span>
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
              aria-label={`${file.name} 관리자 비밀번호 6자리`}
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
