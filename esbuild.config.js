const esbuild = require('esbuild');
const path = require('path');

const isWatch = process.argv.includes('--watch');

const sharedConfig = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  external: [],
};

async function build() {
  // CommonJS build
  const cjsContext = await esbuild.context({
    ...sharedConfig,
    outfile: 'dist/index.js',
    format: 'cjs',
  });

  // ESM build
  const esmContext = await esbuild.context({
    ...sharedConfig,
    outfile: 'dist/index.mjs',
    format: 'esm',
  });

  if (isWatch) {
    console.log('Watching for changes...');
    await Promise.all([
      cjsContext.watch(),
      esmContext.watch(),
    ]);
  } else {
    await Promise.all([
      cjsContext.rebuild(),
      esmContext.rebuild(),
    ]);
    await cjsContext.dispose();
    await esmContext.dispose();
    console.log('Build complete!');
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
