// Every example as a phone long image × the themes under test (--themes a,b | all). One Chrome per example, side by side.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { EXAMPLES, OUT, SKILL, check, finish } from './lib.mjs';

const at = process.argv.indexOf('--themes');
const themes = at > 0 ? process.argv[at + 1] : 'editorial';
const warn = [];
await Promise.all(EXAMPLES.map((ex) => new Promise((done) => {
  const name = path.basename(ex, '.json');
  const p = spawn(process.execPath, [path.join(SKILL, 'scripts', 'render.mjs'), ex, '--theme', themes, '--out', path.join(OUT, name)]);
  let out = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; });
  p.on('close', (code) => {
    const m = out.match(/版面检查：(\d+) 个错误，(\d+) 个提示/);
    check(`${name} × ${themes}：${m?.[1] ?? '?'} 错误，${m?.[2] ?? '?'} 提示`, code === 0 && m?.[1] === '0', out);
    warn.push(...out.split('\n').filter((l) => /^\s+⚠/.test(l)).map((l) => `  [${name}] ${l.trim()}`));
    done();
  });
})));
if (warn.length) console.log(`提示（不算失败）：\n${[...new Set(warn)].slice(0, 20).join('\n')}`);
finish();
