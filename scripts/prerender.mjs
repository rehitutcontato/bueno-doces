import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const ssrEntry = pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href;

const { render } = await import(ssrEntry);
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const appHtml = render();
const finalHtml = template.replace('<!--app-html-->', appHtml);

fs.writeFileSync(path.join(distDir, 'index.html'), finalHtml, 'utf8');
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
console.log('Prerendered dist/index.html successfully.');
