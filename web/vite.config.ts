import {defineConfig} from 'vite';
import {version} from './package.json';

export default defineConfig({
  plugins: [{
    name: 'market-version',
    transformIndexHtml: html => html.replaceAll('__MARKET_VERSION__', version),
  }],
});
