import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; connect-src 'self' data: blob: https://txlqcasoytjcczckmcps.supabase.co https://www.googleapis.com https://airlabs.co; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://control.resi.io/webplayer/; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; worker-src 'self' blob:";
const securityPolicy = {name:'newspaper-security-policy',apply:'build',transformIndexHtml(){return [{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:csp},injectTo:'head-prepend'}]}};
export default defineConfig({plugins:[react(),securityPolicy],base:process.env.GITHUB_REPOSITORY?`/${process.env.GITHUB_REPOSITORY.split('/')[1]}/`:'./'});
