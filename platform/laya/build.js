const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const writeSounds = require('../audio');

const root = path.resolve(__dirname, '..', '..');
const engineArgument = process.env.CATGUARD_LAYA_DIR || process.argv[2];
if (!engineArgument) throw Error('Set CATGUARD_LAYA_DIR to the extracted official LayaAir 3.3.13 release with libs/ and LICENSE.');
const engine = path.resolve(engineArgument);
const output = path.join(root, 'dist/laya-douyin');
const libraries = ['laya.core.js', 'laya.webgl_2D.js', 'laya.adapter-bytedance.js'];
for (const file of [...libraries.map(name => 'libs/' + name), 'LICENSE']) fs.accessSync(path.join(engine, file), fs.constants.R_OK);
fs.mkdirSync(path.join(output, 'libs'), { recursive: true });
for (const filename of libraries) {
  const source = fs.readFileSync(path.join(engine, 'libs', filename), 'utf8');
  fs.writeFileSync(path.join(output, 'libs', filename), source.replace(/^\/\/# sourceMappingURL=.*$/m, ''));
}
fs.copyFileSync(path.join(engine, 'LICENSE'), path.join(output, 'LAYAAIR_LICENSE.txt'));
for (const filename of ['game.json', 'project.config.json']) {
  fs.copyFileSync(path.join(__dirname, '../douyin', filename), path.join(output, filename));
}
fs.copyFileSync(path.join(__dirname, 'game.js'), path.join(output, 'game.js'));
const options = { absWorkingDir: root, entryPoints: ['platform/laya/src/runtime.ts'], bundle: true, target: 'es2020' };
esbuild.buildSync({ ...options, format: 'cjs', outfile: path.join(output, 'catguard.js') });
writeSounds(path.join(output, 'audio'));

const preview = path.join(root, 'dist/laya-preview');
fs.mkdirSync(path.join(preview, 'libs'), { recursive: true });
for (const filename of libraries.slice(0, 2)) {
  fs.copyFileSync(path.join(output, 'libs', filename), path.join(preview, 'libs', filename));
}
fs.copyFileSync(path.join(engine, 'LICENSE'), path.join(preview, 'LAYAAIR_LICENSE.txt'));
fs.copyFileSync(path.join(__dirname, 'preview.html'), path.join(preview, 'index.html'));
esbuild.buildSync({ ...options, format: 'iife', globalName: 'CatGuardLaya', outfile: path.join(preview, 'catguard-web.js') });
console.log('Built dist/laya-douyin and dist/laya-preview with the supplied LayaAir engine.');
