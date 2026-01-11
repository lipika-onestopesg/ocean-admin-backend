const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const outDir = path.join(__dirname, 'dist');
const outFile = path.join(outDir, 'bundle.js');
const htmlFile = path.join(outDir, 'index.html');

// Check if build already exists
if (fs.existsSync(outFile) && fs.existsSync(htmlFile) && !process.argv.includes('--force')) {
  console.log('Build artifacts already exist. Skipping build. Use --force to rebuild.');
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

esbuild.build({
  entryPoints: [path.join(__dirname, 'client-entry.jsx')],
  bundle: true,
  outfile: outFile,
  platform: 'browser',
  target: ['es2017'],
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.js': 'jsx', '.jsx': 'jsx' },
  minify: false,
}).then(() => {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Dashboard</title>
</head>
<body style="margin:0">
  <div id="root"></div>
  <!-- bundle.js is created by esbuild -->
  <script src="./bundle.js"></script>
</body>
</html>`;
  fs.writeFileSync(htmlFile, html, 'utf8');
  console.log('Build finished — bundle and index.html written to:', outDir);
}).catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});