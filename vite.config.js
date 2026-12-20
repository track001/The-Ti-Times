import {readFileSync} from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data: blob:; img-src 'self' https: data: blob:; connect-src 'self' data: blob: https://txlqcasoytjcczckmcps.supabase.co https://www.googleapis.com https://airlabs.co https://api.datamuse.com https://boards-api.greenhouse.io https://www.ebi.ac.uk https://live.france24.com https://dwamdstream102.akamaized.net https://dwamdstream103.akamaized.net https://dwamdstream104.akamaized.net https://masterpl.hls.nhkworld.jp https://media-tyo.hls.nhkworld.jp https://media-osa.hls.nhkworld.jp https://live-hls-apps-aje-fa.getaj.net; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://control.resi.io/webplayer/; media-src 'self' blob: https://live.france24.com https://dwamdstream102.akamaized.net https://dwamdstream103.akamaized.net https://dwamdstream104.akamaized.net https://masterpl.hls.nhkworld.jp https://media-tyo.hls.nhkworld.jp https://media-osa.hls.nhkworld.jp https://live-hls-apps-aje-fa.getaj.net; object-src 'none'; base-uri 'none'; form-action 'self' https://www.overleaf.com; worker-src 'self' blob:";
const securityPolicy = {name:'newspaper-security-policy',apply:'build',transformIndexHtml(){return [{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:csp},injectTo:'head-prepend'}]}};
// Serve pinned, locally bundled OCR assets, never a third-party model CDN.
const ocrFiles = {
 'worker.min.js':'node_modules/tesseract.js/dist/worker.min.js',
 'tesseract-core-lstm.wasm.js':'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
 'eng.traineddata.gz':'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'
};
const localOCR={name:'toolbelt-local-ocr',generateBundle(){for(const [name,path] of Object.entries(ocrFiles))this.emitFile({type:'asset',fileName:'toolbelt-ocr/'+name,source:readFileSync(path)})},configureServer(server){server.middlewares.use((req,res,next)=>{const name=req.url?.split('?')[0].split('/toolbelt-ocr/')[1];if(!name||!Object.hasOwn(ocrFiles,name))return next();res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':'application/octet-stream');res.end(readFileSync(ocrFiles[name]))})}};
export default defineConfig({plugins:[react(),securityPolicy,localOCR],base:process.env.GITHUB_REPOSITORY?`/${process.env.GITHUB_REPOSITORY.split('/')[1]}/`:'./'});
