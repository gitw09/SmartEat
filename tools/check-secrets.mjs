// 公开仓库前的敏感信息自查：扫描源码目录（跳过依赖与构建产物）
// 用法: node tools/check-secrets.mjs
import fs from 'node:fs';
import path from 'node:path';

const patterns = [
  ['GitHub token', /gh[pousr]_[A-Za-z0-9]{20,}/g],
  ['OpenAI/Anthropic key', /sk-[A-Za-z0-9_-]{20,}/g],
  ['Slack token', /xox[baprs]-[A-Za-z0-9-]{10,}/g],
  ['私钥', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ['AWS Key', /AKIA[0-9A-Z]{16}/g],
  ['疑似硬编码密钥', /(?:API_KEY|SECRET_KEY|ACCESS_TOKEN)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/g]
];

const SKIP_DIRS = new Set(['.git', 'node_modules', 'unpackage', 'uni_modules', 'preview', 'static']);
const SKIP_EXT = /\.(png|jpg|jpeg|gif|ico|zip|ttf|woff2?|example)$/i;

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.env.example') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full);
    } else if (!SKIP_EXT.test(entry.name)) {
      files.push(full);
    }
  }
})(process.cwd());

let hitCount = 0;
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  for (const [name, re] of patterns) {
    const matches = text.match(re);
    if (matches) {
      hitCount += matches.length;
      console.log(`✗ ${path.relative(process.cwd(), file)}  [${name}] ${matches.length} 处`);
    }
  }
}

console.log(hitCount ? `\n发现 ${hitCount} 处疑似敏感信息，请处理后再公开` : '✓ 源码目录未发现敏感信息');
process.exit(hitCount ? 1 : 0);
