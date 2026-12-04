const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = __dirname;
const options = { absWorkingDir: root, bundle: true, target: 'es2020', legalComments: 'inline' };
const read = filename => fs.readFileSync(path.join(root, filename), 'utf8');
const write = (filename, contents) => fs.writeFileSync(path.join(root, filename), contents);

esbuild.buildSync({ ...options, entryPoints: ['src/game/core.ts'], format: 'cjs', platform: 'node', outfile: '.build/core.cjs' });
const core = esbuild.buildSync({
  ...options, entryPoints: ['src/game/core.ts'], format: 'iife', globalName: 'CatGuard', write: false,
}).outputFiles[0].text;
const html = read('src/template.html').replace('/*CORE*/', () => core).replace('/*UI*/', () => read('src/ui.js'));
write('index.html', html);
console.log('Built index.html and .build/core.cjs');

const output = path.join(root, 'dist/douyin-qa');
esbuild.buildSync({ ...options, entryPoints: ['platform/douyin/main.ts'], format: 'iife', outfile: 'dist/douyin-qa/game.js' });
for (const name of ['game.json', 'project.config.json']) {
  fs.copyFileSync(path.join(root, 'platform/douyin', name), path.join(output, name));
}
require('./platform/audio')(path.join(output, 'audio'));
esbuild.buildSync({ ...options, entryPoints: ['src/client/session.ts', 'src/platform/rewards.ts', 'src/client/view.ts'],
  outExtension: { '.js': '.cjs' }, format: 'cjs', platform: 'node', outdir: '.build' });
console.log('Built dist/douyin-qa (native Canvas QA, mock ads)');
