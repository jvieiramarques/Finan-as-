// Guarda os movimentos no telemóvel (IndexedDB)
const base = new Promise((ok, falha) => {
  const pedido = indexedDB.open('financas', 3);
  pedido.onupgradeneeded = () => {
    for (const nome of ['movimentos', 'regras', 'valores'])
      if (!pedido.result.objectStoreNames.contains(nome))
        pedido.result.createObjectStore(nome, { keyPath: 'id', autoIncrement: true });
  };
  pedido.onsuccess = () => ok(pedido.result);
  pedido.onerror = () => falha(pedido.error);
});

async function operacao(modo, acao, loja = 'movimentos') {
  const bd = await base;
  return new Promise((ok, falha) => {
    const t = bd.transaction(loja, modo);
    const pedido = acao(t.objectStore(loja));
    t.oncomplete = () => ok(pedido.result);
    t.onerror = t.onabort = () => falha(t.error);
  });
}
const lerMovimentos = () => operacao('readonly', s => s.getAll());
const guardarMovimento = m => operacao('readwrite', s => s.put(m));
const apagarMovimento = id => operacao('readwrite', s => s.delete(id));
const lerRegras = () => operacao('readonly', s => s.getAll(), 'regras');
const guardarRegra = r => operacao('readwrite', s => s.put(r), 'regras');
const lerValores = () => operacao('readonly', s => s.get('atual'), 'valores');
const guardarValores = v => operacao('readwrite', s => s.put({ ...v, id: 'atual' }), 'valores');

const lojas = ['movimentos', 'regras', 'valores'];
// Substitui tudo numa só operação: se algo falhar, os dados antigos ficam
async function substituirTudo(copia) {
  const bd = await base;
  return new Promise((ok, falha) => {
    const t = bd.transaction(lojas, 'readwrite');
    for (const nome of lojas) {
      const loja = t.objectStore(nome);
      loja.clear();
      copia[nome].forEach(item => loja.put(item));
    }
    t.oncomplete = ok;
    t.onerror = t.onabort = () => falha(t.error);
  });
}
