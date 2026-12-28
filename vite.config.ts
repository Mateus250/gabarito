import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Depois do build, grava no sw.js a lista de arquivos que o app guarda para abrir sem internet. */
function usoOffline(): Plugin {
  return {
    name: 'uso-offline',
    apply: 'build',
    closeBundle() {
      const pasta = 'dist';
      const arquivos = readdirSync(pasta, { recursive: true, withFileTypes: true })
        .filter((a) => a.isFile() && a.name !== 'sw.js' && a.name !== 'index.html')
        .map((a) => './' + join(a.parentPath, a.name).slice(pasta.length + 1).replaceAll('\\', '/'))
        .sort();
      const versao = createHash('sha256')
        .update(readFileSync(join(pasta, 'index.html')))
        .update(arquivos.join())
        .digest('hex')
        .slice(0, 10);
      const caminho = join(pasta, 'sw.js');
      const sw = readFileSync(caminho, 'utf8')
        .replace("'__VERSAO__'", JSON.stringify(versao))
        .replace('[/* __ARQUIVOS__ */]', JSON.stringify(['./', ...arquivos]));
      writeFileSync(caminho, sw);
    },
  };
}

export default defineConfig({
  // Caminho relativo: funciona em usuario.github.io/qualquer-nome-de-repositorio
  // sem precisar editar nada aqui.
  base: './',
  plugins: [react(), usoOffline()],
});
