import fs from 'node:fs';
import path from 'node:path';

interface PerfBudgetConfig {
  entryJsMaxKb: number;
  largestLazyChunkMaxKb: number;
  totalCssMaxKb: number;
}

const rootDir = process.cwd();
const configPath = path.join(rootDir, 'scripts', 'perf-budget.config.json');
const assetsDir = path.join(rootDir, 'dist', 'assets');

const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as PerfBudgetConfig;

if (!fs.existsSync(assetsDir)) {
  console.error('Missing dist/assets/. Run `npm run build` first.');
  process.exit(1);
}

const files = fs.readdirSync(assetsDir).map((name) => {
  const stats = fs.statSync(path.join(assetsDir, name));
  return { name, kb: Math.round((stats.size / 1024) * 10) / 10 };
});

const jsFiles = files.filter((f) => f.name.endsWith('.js')).sort((a, b) => b.kb - a.kb);
const cssFiles = files.filter((f) => f.name.endsWith('.css'));

const entryJs = jsFiles.find((f) => f.name.startsWith('index-')) ?? jsFiles[0];
const lazyJs = jsFiles.filter((f) => f.name !== entryJs?.name);
const largestLazy = lazyJs[0];
const totalCssKb = Math.round(cssFiles.reduce((sum, f) => sum + f.kb, 0) * 10) / 10;

console.log('Performance Budget Report (dist/assets/):');
console.log(`- Entry JS (${entryJs?.name ?? 'n/a'}): ${entryJs?.kb ?? 0} KB (limit: ${config.entryJsMaxKb} KB)`);
console.log(`- Largest lazy JS (${largestLazy?.name ?? 'n/a'}): ${largestLazy?.kb ?? 0} KB (limit: ${config.largestLazyChunkMaxKb} KB)`);
console.log(`- Total CSS (${cssFiles.length} file(s)): ${totalCssKb} KB (limit: ${config.totalCssMaxKb} KB)`);

const failures: string[] = [];
if (entryJs && entryJs.kb > config.entryJsMaxKb) {
  failures.push(`Entry JS ${entryJs.kb} KB exceeds ${config.entryJsMaxKb} KB`);
}
if (largestLazy && largestLazy.kb > config.largestLazyChunkMaxKb) {
  failures.push(`Largest lazy chunk ${largestLazy.kb} KB exceeds ${config.largestLazyChunkMaxKb} KB`);
}
if (totalCssKb > config.totalCssMaxKb) {
  failures.push(`Total CSS ${totalCssKb} KB exceeds ${config.totalCssMaxKb} KB`);
}

if (failures.length > 0) {
  console.error('Budget check FAILED:\n- ' + failures.join('\n- '));
  process.exit(1);
}

console.log('Budget check PASSED.');
