// Sincronização com o Google Sheets, nos dois sentidos
const campos = ['tipo', 'categoria', 'subcategoria', 'natureza', 'data', 'descricao', 'valor'];
const resumir = m => m && JSON.stringify(campos.map(c => m[c] || ''));
const estado = document.getElementById('estado-sheets');
const ligacao = document.getElementById('sheets-url');
const segredo = document.getElementById('sheets-chave');
ligacao.value = localStorage.getItem('sheets-url') || '';
segredo.value = localStorage.getItem('sheets-chave') || '';

async function pedir(corpo) {
  const r = await fetch(ligacao.value.trim(), { method: 'POST', body: JSON.stringify({ chave: segredo.value, ...corpo }) });
  const dados = await r.json();
  if (dados.erro) throw new Error(dados.erro);
  return dados;
}

async function sincronizar() {
  if (!ligacao.value || !segredo.value) return;
  estado.textContent = 'A sincronizar…';
  const remoto = await pedir({ acao: 'ler' });
  // "base" é o que os dois lados tinham na última sincronização
  const base = JSON.parse(localStorage.getItem('sheets-base') || '{"movimentos":{},"valores":{}}');
  if (!remoto.movimentos.length && Object.keys(base.movimentos).length > 1)
    throw new Error('A folha está vazia. Por segurança, não apaguei nada.');
  const locais = new Map((await lerMovimentos()).map(m => [String(m.id), m]));
  const daFolha = new Map(remoto.movimentos.map(m => [m.id, m]));
  const finais = [];
  for (const id of new Set([...locais.keys(), ...daFolha.keys()])) {
    const l = locais.get(id), r = daFolha.get(id), b = base.movimentos[id];
    const [a, f] = [resumir(l), resumir(r)];
    // Se a folha não mudou, ganha a app; se mudou, ganha a folha
    if (a === f || f === b) { if (l) finais.push(l); continue; }
    if (!r) { await apagarMovimento(l.id); continue; }
    const novo = { ...l, ...r, id: l ? l.id : /^\d+$/.test(id) ? Number(id) : id };
    await guardarMovimento(novo);
    finais.push(novo);
  }
  const meus = (await lerValores()) || {};
  const juntos = { ...meus };
  for (const k in remoto.valores)
    if (remoto.valores[k] !== (base.valores[k] || 0)) juntos[k] = remoto.valores[k];
  await guardarValores(juntos);
  await pedir({ acao: 'gravar', movimentos: finais, valores: juntos });
  localStorage.setItem('sheets-base', JSON.stringify({
    movimentos: Object.fromEntries(finais.map(m => [m.id, resumir(m)])), valores: juntos }));
  valores = juntos;
  mostrarValores();
  await atualizar();
  estado.textContent = 'Sincronizado às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
}

let emCurso = Promise.resolve();
let espera;
function agendar() {
  clearTimeout(espera);
  espera = setTimeout(() => {
    emCurso = emCurso.then(sincronizar).catch(e => estado.textContent = 'Por sincronizar: ' + e.message);
  }, 1000);
}
document.getElementById('sincronizar').onclick = () => {
  if (localStorage.getItem('sheets-url') !== ligacao.value) localStorage.removeItem('sheets-base');
  localStorage.setItem('sheets-url', ligacao.value);
  localStorage.setItem('sheets-chave', segredo.value);
  agendar();
};
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', agendar));
document.addEventListener('visibilitychange', () => { if (!document.hidden) agendar(); });
addEventListener('online', agendar);
agendar();
