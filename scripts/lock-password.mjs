// 뷰어가 첨부 파일을 받을 때 넣을 비밀번호(숫자 6자리)를 정한다. 처음 한 번, 그리고 번호를 바꿀 때만 쓴다.
//   사용법: npm run lock-password
// 자물쇠(공개 키)와 열쇠(개인 키) 한 쌍을 만들고, 열쇠만 비밀번호로 잠가 public/side/files/key.json 에 둔다.
// 그래서 파일을 잠그거나 바꿀 때(lock-file)는 비밀번호가 필요 없고, 열 때(LockedFile.tsx)만 필요하다.
// 비밀번호 자체는 어디에도 저장하지 않는다.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 숫자 6자리는 경우의 수가 적어서, 한 번 대입하는 데 드는 시간을 일부러 길게 잡았다.
const ITERATIONS = 3_000_000;
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/side/files');

const fail = (message) => { console.error(`\n${message}`); process.exit(1); };

// 입력한 글자가 화면에 보이지 않는 비밀번호 입력
const askPassword = (label) => new Promise((resolve) => {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) fail('터미널에서 직접 실행해 주세요.');
  stdin.setRawMode(true); // 안내 문구보다 먼저 켜야 빠르게 입력해도 글자가 보이지 않는다
  stdout.write(label);
  stdin.setEncoding('utf8');
  stdin.resume();
  let value = '';
  const onData = (chunk) => {
    for (const ch of chunk) {
      if (ch === '\r' || ch === '\n') {
        stdin.off('data', onData);
        stdin.setRawMode(false);
        stdin.pause();
        stdout.write('\n');
        resolve(value);
        return;
      }
      if (ch === '\u0003') { stdin.setRawMode(false); fail('취소했습니다.'); }
      if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
      else if (ch >= ' ') value += ch;
    }
  };
  stdin.on('data', onData);
});

// 잘못 입력하면 명령을 다시 실행할 필요 없이 그 자리에서 다시 묻는다
let password;
for (;;) {
  password = await askPassword('뷰어용 비밀번호 (숫자 6자리, 화면에 보이지 않음): ');
  if (!/^\d{6}$/.test(password)) { console.log('숫자 6자리여야 합니다. 다시 입력해 주세요.\n'); continue; }
  if (password === (await askPassword('비밀번호 다시 입력: '))) break;
  console.log('두 비밀번호가 다릅니다. 처음부터 다시 입력해 주세요.\n');
}

const { subtle } = crypto;
const pair = await subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
const wrapper = await subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const privateKey = await subtle.encrypt({ name: 'AES-GCM', iv }, wrapper, await subtle.exportKey('pkcs8', pair.privateKey));
const publicKey = await subtle.exportKey('spki', pair.publicKey);

const b64 = (data) => Buffer.from(data).toString('base64');
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, 'key.json'), `${JSON.stringify({ iterations: ITERATIONS, salt: b64(salt), iv: b64(iv), privateKey: b64(privateKey), publicKey: b64(publicKey) }, null, 2)}\n`);
console.log('\n비밀번호를 등록했습니다. 이제 파일을 잠그거나 바꿀 때는 비밀번호가 필요 없습니다.');
const old = (await readdir(dir)).filter((name) => name.endsWith('.enc'));
if (old.length) console.log(`이전 비밀번호로 잠근 파일은 원본을 다시 잠가야 합니다(npm run lock-file): ${old.join(', ')}`);
