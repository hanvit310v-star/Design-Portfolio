// 문의 알림을 텔레그램으로 받기 위한 설정. 처음 한 번, 그리고 봇을 바꾸거나 중계 서버 코드를 고쳤을 때 쓴다.
//   사용법: npm run contact-setup
// 봇 토큰은 화면에 보이지 않고, 파일로 저장하지 않으며, Cloudflare의 비밀 값으로만 올린다.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workerDir = path.join(root, 'contact-worker');
const configFile = path.join(root, 'src/data/contact.ts');

const fail = (message) => { console.error(`\n${message}`); process.exit(1); };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 입력한 글자가 화면에 보이지 않는 입력
const askHidden = (label) => new Promise((resolve) => {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) fail('터미널에서 직접 실행해 주세요.');
  stdin.setRawMode(true);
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

// 오류에 토큰이 든 주소가 섞여 나오지 않도록 원래 오류는 보여주지 않는다
const telegram = async (token, method, params = {}) => {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(40_000),
    });
    return await res.json();
  } catch {
    return { ok: false, offline: true };
  }
};

const wrangler = (args, { input, env } = {}) => new Promise((resolve, reject) => {
  const child = spawn('npx', ['-y', 'wrangler@4', ...args], {
    cwd: workerDir,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', ...env },
    stdio: [input === undefined ? 'inherit' : 'pipe', 'inherit', 'inherit'],
  });
  child.on('error', reject);
  child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`wrangler ${args[0]} 실패`))));
  if (input !== undefined) child.stdin.end(input);
});

console.log('\n[1/4] 텔레그램 봇 연결');
let token;
let bot;
while (!bot) {
  // 앞뒤에 공백이나 다른 글자가 함께 붙어도 토큰만 골라낸다
  token = (await askHidden('BotFather가 준 봇 토큰을 붙여넣고 Enter (화면에 보이지 않음): ')).match(/\d+:[\w-]+/)?.[0];
  if (!token) { console.log('토큰 모양이 아닙니다. 123456:ABC... 형식 전체를 복사해 주세요.\n'); continue; }
  const me = await telegram(token, 'getMe');
  if (me.ok) bot = me.result;
  else console.log(me.offline ? '텔레그램에 연결하지 못했습니다. 인터넷을 확인해 주세요.\n' : '텔레그램이 이 토큰을 거부했습니다. 다시 확인해 주세요.\n');
}

// 일회용 코드가 붙은 주소로 시작한 대화만 내 대화로 인정한다
const code = randomBytes(8).toString('hex');
console.log(`\n[2/4] 아래 주소를 열고 텔레그램에서 "시작"을 눌러 주세요.\n  https://t.me/${bot.username}?start=${code}\n기다리는 중입니다...`);
let chatId;
let offset;
const deadline = Date.now() + 10 * 60_000;
while (!chatId) {
  if (Date.now() > deadline) fail('10분 동안 응답이 없어 멈췄습니다. 다시 실행해 주세요.');
  const updates = await telegram(token, 'getUpdates', { offset, timeout: 25, allowed_updates: ['message'] });
  if (!updates.ok) { await wait(3000); continue; }
  for (const update of updates.result) {
    offset = update.update_id + 1;
    if (update.message?.text === `/start ${code}`) chatId = String(update.message.chat.id);
  }
}
console.log('연결할 대화를 찾았습니다.');

console.log('\n[3/4] Cloudflare에 중계 서버 올리기 (로그인 창이 열리면 승인해 주세요)');
const temp = await mkdtemp(path.join(tmpdir(), 'contact-setup-'));
let endpoint;
try {
  const output = path.join(temp, 'deploy.ndjson');
  const isLoggedIn = await wrangler(['whoami', '--json']).then(() => true, () => false);
  if (!isLoggedIn) await wrangler(['login']);
  await wrangler(['deploy'], { env: { WRANGLER_OUTPUT_FILE_PATH: output } });
  const entries = (await readFile(output, 'utf8')).trim().split('\n').map((line) => JSON.parse(line));
  endpoint = entries.find((entry) => entry.type === 'deploy')?.targets?.find((target) => /^https:\/\/[\w.-]+\.workers\.dev$/.test(target));
  if (!endpoint) throw new Error('배포된 주소를 찾지 못했습니다.');
  await wrangler(['secret', 'bulk'], { input: JSON.stringify({ TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId }) });
} catch (error) {
  fail(`중계 서버 설정을 마치지 못했습니다: ${error.message}`);
} finally {
  await rm(temp, { recursive: true, force: true });
}

const source = await readFile(configFile, 'utf8');
await writeFile(configFile, source.replace(/CONTACT_ENDPOINT = '.*'/, `CONTACT_ENDPOINT = '${endpoint}'`));

// 새 주소가 열리기까지 잠깐 걸릴 수 있어 몇 번 다시 시도한다(1분 3회 제한에 걸리지 않는 간격)
console.log('\n[4/4] 시험 문의 보내기');
let delivered = false;
for (let i = 0; i < 4 && !delivered; i += 1) {
  if (i) await wait(25_000);
  delivered = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://hanvit310v-star.github.io' },
    body: JSON.stringify({ name: '시험 문의', email: 'test@example.com', page: '설정 확인', message: '이 메시지가 보이면 연결이 끝난 것입니다.' }),
    signal: AbortSignal.timeout(20_000),
  }).then((res) => res.ok, () => false);
  if (!delivered) console.log('아직 응답이 없어 잠시 뒤 다시 보냅니다...');
}
console.log(delivered
  ? '\n완료했습니다. 텔레그램에 시험 문의가 왔는지 확인해 주세요.'
  : '\n배포는 됐지만 시험 문의가 전달되지 않았습니다. Claude에게 이 화면을 보여주세요.');
process.exit(delivered ? 0 : 1);
