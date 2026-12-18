import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dirs = ['src', 'test', 'scripts'];
const problems = [];
const LOOSE_EQ = new RegExp('[^=!<>]==[^=]');

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

function report(file, line, message) {
  problems.push(`${path.relative(root, file)}:${line}: ${message}`);
}

const files = [
  ...dirs.flatMap((d) => (fs.existsSync(path.join(root, d)) ? walk(path.join(root, d)) : [])),
  path.join(root, 'index.html'),
].filter((f) => /\.(js|css|html)$/.test(f));

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split('\n');
  const isJs = file.endsWith('.js');
  const inSrc = file.startsWith(path.join(root, 'src'));

  if (!text.endsWith('\n')) report(file, lines.length, 'нет перевода строки в конце файла');

  lines.forEach((line, i) => {
    const n = i + 1;
    if (/\t/.test(line)) report(file, n, 'табуляция вместо пробелов');
    if (/[ \t]+$/.test(line)) report(file, n, 'пробелы в конце строки');
    if (line.length > 120) report(file, n, 'строка длиннее 120 символов');
    if (isJs && /\bvar\s/.test(line)) report(file, n, 'используйте const/let вместо var');
    if (isJs && inSrc && /console\.log\(/.test(line)) report(file, n, 'console.log в коде приложения');
    if (isJs && LOOSE_EQ.test(line.replace(/(['"`]).*?\1/g, ''))) {
      report(file, n, 'используйте === вместо ==');
    }
  });

  if (isJs) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) report(file, 1, `синтаксическая ошибка: ${result.stderr.trim()}`);
  }
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join('\n')}\n\nНайдено проблем: ${problems.length}\n`);
  process.exit(1);
}
process.stdout.write(`Проверено файлов: ${files.length}, проблем нет\n`);
