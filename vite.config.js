import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'font-and-library-licenses',
      apply: 'build',
      transformIndexHtml(html) {
        const licenses = [
          './src/assets/OFL-sans.txt',
          './src/assets/OFL-serif.txt',
          './node_modules/three/LICENSE',
        ].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'));
        return html.replace('</head>', `<script type="text/plain" id="licenses">
${licenses.join('\n\n')}
</script>
</head>`);
      },
    },
  ],
});
