// Cópia de segurança e modo offline
const aviso = document.getElementById('aviso-copia');
const confirmar = document.getElementById('confirmar');
let porImportar = null;

document.getElementById('exportar').onclick = async () => {
  const copia = {};
  for (const nome of lojas) copia[nome] = await operacao('readonly', s => s.getAll(), nome);
  const nome = `financas-${new Date().toISOString().slice(0, 10)}.json`;
  const ficheiro = new File([JSON.stringify(copia)], nome, { type: 'application/json' });
  try {
    // No iPhone abre o menu de partilha (escolhe "Guardar em Ficheiros")
    if (navigator.canShare?.({ files: [ficheiro] })) await navigator.share({ files: [ficheiro] });
    else {
      const ligacao = document.createElement('a');
      ligacao.href = URL.createObjectURL(ficheiro);
      ligacao.download = nome;
      ligacao.click();
    }
  } catch (e) {
    if (e.name !== 'AbortError') aviso.textContent = 'Não foi possível exportar.';
  }
};

document.getElementById('importar').onchange = async e => {
  porImportar = null;
  try {
    const copia = JSON.parse(await e.target.files[0].text());
    if (!lojas.every(n => Array.isArray(copia[n]))) throw new Error();
    porImportar = copia;
    aviso.textContent = `A cópia tem ${copia.movimentos.length} movimentos.`;
  } catch { aviso.textContent = 'Este ficheiro não é uma cópia válida.'; }
  confirmar.hidden = !porImportar;
};

confirmar.onclick = async () => {
  try {
    await substituirTudo(porImportar);
    localStorage.removeItem('sheets-base');
    location.reload();
  } catch { aviso.textContent = 'Não foi possível importar. Os dados não mudaram.'; }
};

navigator.serviceWorker?.register('sw.js').catch(() => {});
