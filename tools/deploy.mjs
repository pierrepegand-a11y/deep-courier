// 更新线上网页：npm run deploy -- "改了什么"
// 依次：全部测试（含隐私检查）→ 生成 docs/ → 提交 → 推送。任何一步失败就停下，不会推送
// 隐私：git 会把提交者的时区和邮箱写进公开历史，所以这里固定用 UTC，并且只允许 GitHub 的匿名邮箱
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), env = { ...process.env, TZ: 'UTC' }, msg = process.argv.slice(2).join(' ').trim(), stop = (s) => { console.error(s); process.exit(1); };
const git = (...a) => execFileSync('git', a, { cwd: root, env, encoding: 'utf8' }).trim(), node = (...a) => { try { execFileSync(process.execPath, a, { cwd: root, env, stdio: 'inherit' }); } catch { stop('没有通过，已停止，什么都没有推送'); } };
if (!msg) stop('请写上改了什么，例如：npm run deploy -- "调低了菌王的血量"');
let mail = ''; try { mail = git('config', 'user.email'); } catch { /* 没设置 */ } if (!mail.endsWith('@users.noreply.github.com')) stop('提交邮箱会公开显示。请先换成 GitHub 的匿名邮箱：\n  git config user.email "你的编号+用户名@users.noreply.github.com"\n（在 GitHub 的 Settings → Emails 里可以看到）');
node('tools/test.mjs'); node('tools/site.mjs'); git('add', '-A'); if (git('status', '--porcelain')) git('commit', '-m', msg);
const out = git('log', '@{u}..HEAD', '--date=format:%z', '--format=%h|%ad|%cd|%ae|%ce').split('\n').filter(Boolean).map((l) => l.split('|')); if (!out.length) stop('没有需要更新的内容');
const leak = out.filter(([, a, c, ae, ce]) => a !== '+0000' || c !== '+0000' || ![ae, ce].every((e) => e.endsWith('@users.noreply.github.com'))); if (leak.length) stop('这些提交带着你的时区或真实邮箱，没有推送：' + leak.map((l) => l[0]).join('、'));
git('push'); console.log(`\n✓ 已推送 ${git('log', '-1', '--format=%h %s')}，网页大约一分钟后更新`);
