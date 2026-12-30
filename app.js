// Mostra o ecrã indicado no endereço (ex.: #despesas)
const ecras = document.querySelectorAll('section');
function mostrarEcra() {
  const id = location.hash.slice(1);
  const atual = [...ecras].some(e => e.id === id) ? id : 'resumo';
  ecras.forEach(e => e.hidden = e.id !== atual);
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + atual) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.querySelector('.mes').hidden = !['resumo', 'despesas', 'receitas'].includes(atual);
  scrollTo(0, 0);
}
addEventListener('hashchange', mostrarEcra);
mostrarEcra();

// Seletor de mês
const hoje = new Date();
let mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
function mostrarMes() {
  document.getElementById('mes').textContent =
    mes.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
}
function mudarMes(passo) {
  mes = new Date(mes.getFullYear(), mes.getMonth() + passo, 1);
  mostrarMes();
  mostrarListas();
}
document.getElementById('anterior').onclick = () => mudarMes(-1);
document.getElementById('seguinte').onclick = () => mudarMes(1);
mostrarMes();

// Movimentos: listar, adicionar, editar e apagar
const janela = document.getElementById('janela');
const form = document.getElementById('formulario');
const apagar = document.getElementById('apagar');
const erro = document.getElementById('erro');
const subcategorias = {
  'Alimentação': ['Supermercado', 'Restauração', 'Café'],
  'Transportes': ['Gasolina', 'Via verde', 'Estacionamento', 'Oficina', 'Seguros', 'Impostos', 'Multas', 'Lavagem'],
  'Saúde': ['Suplementos', 'Mensalidades', 'Remédios', 'Consultas'],
  'Casa': ['Crédito', 'Seguros', 'Água', 'Eletricidade', 'Telecomunicações', 'Gás', 'Manutenções', 'Hera', 'Plantas', 'Bricolage'],
  'Subscrições': ['Spotify', 'Amnistia', 'Apple'],
  'Poupanças': ['Fundo emergência', 'Investimentos', 'Poupanças'],
  'Educação': ['Tudo'],
  'Supérfluos': ['Atividades', 'Festa', 'Compras', 'Presentes', 'Férias']
};
// Mostra as subcategorias da categoria escolhida (obrigatório quando existem)
function mostrarSubcategorias(escolhida) {
  const lista = emEdicao.tipo === 'despesa' && subcategorias[form.categoria.value] || [];
  form.subcategoria.replaceChildren(new Option('Escolhe…', ''), ...lista.map(c => new Option(c)));
  form.subcategoria.value = lista.includes(escolhida) ? escolhida : '';
  form.subcategoria.required = lista.length > 0;
  document.getElementById('campo-sub').hidden = !lista.length;
}
let movimentos = [];
let regras = [];
const repeticao = document.getElementById('repeticao');
const terminar = document.getElementById('terminar');
let emEdicao = null;
const categorias = {
  despesa: [...form.categoria.options].slice(1).map(o => o.value),
  receita: ['STAT', 'Aulas/Pts', 'Eventos', 'Bónus', 'FPS', 'Outros']
};
const euros = c => (c / 100).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });
const doisDigitos = n => String(n).padStart(2, '0');
const chaveMes = d => d.getFullYear() + '-' + doisDigitos(d.getMonth() + 1);

function mostrarListas() {
  mostrarResumo();
  mostrarMedias();
  document.querySelectorAll('[data-lista]').forEach(lista => {
    const [tipo, grupo] = lista.dataset.lista.split('-');
    const doGrupo = m => grupo === 'outras'
      ? !categorias[tipo].includes(m.categoria) : m.categoria === grupo;
    const itens = movimentos
      .filter(m => m.tipo === tipo && doGrupo(m) && m.data.startsWith(chaveMes(mes)))
      .sort((a, b) => b.data.localeCompare(a.data));
    const linha = m => {
      const li = document.createElement('li');
      const botao = document.createElement('button');
      const nome = document.createElement('span');
      const valor = document.createElement('b');
      const dia = m.data.split('-').reverse().join('/');
      nome.textContent = m.descricao + ' (' + [!subcategorias[grupo] && m.subcategoria, m.natureza === 'fixa' && 'fixa', dia].filter(Boolean).join(', ') + ')';
      valor.textContent = euros(m.valor);
      botao.append(nome, valor);
      botao.onclick = () => abrir(m.tipo, m);
      li.append(botao);
      return li;
    };
    const nomes = tipo === 'despesa' && subcategorias[grupo];
    if (!nomes) lista.replaceChildren(...itens.map(linha));
    else {
      // Um bloco por subcategoria com registos, mantendo abertos os que já estavam
      const abertos = [...lista.querySelectorAll('details[open]')].map(d => d.dataset.sub);
      const blocos = [...nomes, 'Sem subcategoria'].map(nome => {
        const doBloco = itens.filter(m => nome === 'Sem subcategoria'
          ? !nomes.includes(m.subcategoria) : m.subcategoria === nome);
        if (!doBloco.length) return null;
        const li = document.createElement('li');
        const bloco = document.createElement('details');
        const titulo = document.createElement('summary');
        const total = document.createElement('b');
        const registos = document.createElement('ul');
        bloco.dataset.sub = nome;
        bloco.open = abertos.includes(nome);
        total.textContent = euros(doBloco.reduce((soma, m) => soma + m.valor, 0));
        titulo.append(nome, total);
        registos.append(...doBloco.map(linha));
        bloco.append(titulo, registos);
        li.append(bloco);
        return li;
      });
      lista.replaceChildren(...blocos.filter(Boolean));
    }
    if (grupo === 'outras') {
      lista.hidden = !itens.length;
      // nas despesas esconde o cartão inteiro, nas receitas o título
      (lista.closest('details') || lista.previousElementSibling).hidden = !itens.length;
    }
    // Total da categoria no mês escolhido
    const total = lista.closest('details')?.querySelector('summary b');
    if (total) total.textContent = euros(itens.reduce((soma, m) => soma + m.valor, 0));
    if (!itens.length) lista.innerHTML = '<li class="vazio">Sem registos neste mês.</li>';
  });
}

const somar = (lista, tipo, natureza) => lista
  .filter(m => m.tipo === tipo && (!natureza || m.natureza === natureza))
  .reduce((soma, m) => soma + m.valor, 0);
const doMes = chave => movimentos.filter(m => m.data.startsWith(chave));

function mostrarResumo() {
  const lista = doMes(chaveMes(mes));
  const receitas = somar(lista, 'receita');
  const despesas = somar(lista, 'despesa');
  const saldo = document.getElementById('saldo');
  saldo.textContent = euros(receitas - despesas);
  saldo.className = receitas > despesas ? 'positivo' : receitas < despesas ? 'negativo' : '';
  document.getElementById('total-receita').textContent = euros(receitas);
  document.getElementById('total-despesa').textContent = euros(despesas);

  // Gráfico: os 6 meses que terminam no mês escolhido
  const meses = [5, 4, 3, 2, 1, 0].map(n => new Date(mes.getFullYear(), mes.getMonth() - n, 1));
  const valores = meses.map(d => ['receita', 'despesa'].map(t => somar(doMes(chaveMes(d)), t)));
  const maximo = Math.max(1, ...valores.flat());
  document.getElementById('grafico').replaceChildren(...meses.map((d, i) => {
    const coluna = document.createElement('div');
    const barras = document.createElement('div');
    const nome = document.createElement('small');
    nome.textContent = d.toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '');
    coluna.setAttribute('role', 'img');
    coluna.setAttribute('aria-label', `${nome.textContent}: receitas ${euros(valores[i][0])}, despesas ${euros(valores[i][1])}`);
    ['receita', 'despesa'].forEach((t, j) => {
      const barra = document.createElement('i');
      barra.className = t;
      barra.style.height = (valores[i][j] / maximo * 100) + '%';
      barras.append(barra);
    });
    coluna.append(barras, nome);
    return coluna;
  }));
}

// Médias dos meses já terminados que têm registos
function mostrarMedias() {
  const agora = chaveMes(new Date());
  const passados = movimentos.filter(m => m.data.slice(0, 7) < agora);
  const n = new Set(passados.map(m => m.data.slice(0, 7))).size;
  document.getElementById('nota-medias').textContent = n
    ? `Média mensal de ${n} ${n === 1 ? 'mês completo' : 'meses completos'} com registos.`
    : 'As médias aparecem quando houver pelo menos um mês completo com registos.';
  document.getElementById('tabela-medias').innerHTML = !n ? '' :
    [['receita', 'Receitas'], ['despesa', 'Despesas']].map(([tipo, titulo]) =>
      `<h2>${titulo}</h2><dl>` +
      [['', 'Total'], ['fixa', 'Fixas'], ['variavel', 'Variáveis']].map(([nat, rotulo]) =>
        `<div><dt>${rotulo}</dt><dd>${euros(Math.round(somar(passados, tipo, nat) / n))}</dd></div>`).join('') +
      '</dl>').join('');
}

function abrir(tipo, m) {
  emEdicao = m || { tipo };
  form.reset();
  erro.textContent = '';
  document.getElementById('titulo').textContent = (m ? 'Editar ' : 'Adicionar ') + tipo;
  apagar.hidden = !m;
  form.categoria.replaceChildren(new Option('Escolhe…', ''), ...categorias[tipo].map(c => new Option(c)));
  const regra = m && regras.find(r => r.id === m.regraId);
  repeticao.hidden = !regra;
  form.natureza.disabled = Boolean(regra);
  terminar.hidden = Boolean(regra && regra.fim);
  terminar.textContent = 'Terminar repetição';
  apagar.textContent = 'Apagar';
  const dia = chaveMes(mes) === chaveMes(hoje) ? hoje.getDate() : 1;
  form.data.value = chaveMes(mes) + '-' + doisDigitos(dia);
  if (m) {
    for (const campo of ['descricao', 'data', 'natureza']) form[campo].value = m[campo];
    form.categoria.value = categorias[tipo].includes(m.categoria) ? m.categoria : '';
    form.valor.value = (m.valor / 100).toFixed(2).replace('.', ',');
  }
  mostrarSubcategorias(m && m.subcategoria);
  janela.showModal();
}

// Aceita "12", "12,50", "12.50" e "1.234,56"
function lerValor(texto) {
  let t = texto.replace(/[\s€]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : 0;
}

// Data de uma regra num mês (o dia 31 passa para o último dia do mês)
function dataNoMes(chave, dia) {
  const [ano, m] = chave.split('-').map(Number);
  return chave + '-' + doisDigitos(Math.min(dia, new Date(ano, m, 0).getDate()));
}
function mesSeguinte(chave) {
  const [ano, m] = chave.split('-').map(Number);
  return chaveMes(new Date(ano, m, 1));
}

// Cria os movimentos em falta até ao mês atual. O id evita duplicados e
// "ultimo" impede que um mês apagado volte a aparecer.
async function gerarFixos() {
  const agora = chaveMes(new Date());
  for (const r of await lerRegras()) {
    const limite = r.fim && r.fim < agora ? r.fim : agora;
    if (r.ultimo >= limite) continue;
    for (let k = mesSeguinte(r.ultimo); k <= limite; k = mesSeguinte(k)) {
      await guardarMovimento({ id: r.id + '-' + k, regraId: r.id, tipo: r.tipo, natureza: 'fixa',
        valor: r.valor, descricao: r.descricao, categoria: r.categoria, subcategoria: r.subcategoria, data: dataNoMes(k, r.dia) });
      r.ultimo = k;
    }
    await guardarRegra(r);
  }
}

let fila = Promise.resolve();
function atualizar() {
  fila = fila.catch(() => {}).then(carregar);
  return fila;
}
async function carregar() {
  // A categoria "Carro" passou a chamar-se "Transportes"
  for (const r of await lerRegras())
    if (r.categoria === 'Carro') await guardarRegra({ ...r, categoria: 'Transportes' });
  for (const m of await lerMovimentos())
    if (m.categoria === 'Carro') await guardarMovimento({ ...m, categoria: 'Transportes' });
  await gerarFixos();
  regras = await lerRegras();
  movimentos = await lerMovimentos();
  mostrarListas();
}

form.categoria.onchange = () => mostrarSubcategorias();

form.onsubmit = async e => {
  e.preventDefault();
  const valor = lerValor(form.valor.value);
  if (!valor) { erro.textContent = 'Escreve um valor maior que zero, por exemplo 12,50.'; return; }
  const m = { ...emEdicao, valor, descricao: form.descricao.value.trim(),
    categoria: form.categoria.value, subcategoria: form.subcategoria.value, data: form.data.value, natureza: form.natureza.value };
  const regra = regras.find(r => r.id === m.regraId);
  const chave = m.data.slice(0, 7);
  if (regra && chave !== emEdicao.data.slice(0, 7)) {
    erro.textContent = 'Num movimento fixo podes mudar o dia, mas não o mês.';
    return;
  }
  const comum = { valor, descricao: m.descricao, categoria: m.categoria, subcategoria: m.subcategoria };
  const dia = Number(m.data.slice(8));
  try {
    const id = await guardarMovimento(m);
    if (!regra && m.natureza === 'fixa') {
      // Novo movimento fixo: cria a regra e liga-a a este movimento
      const regraId = await guardarRegra({ ...comum, tipo: m.tipo, dia, inicio: chave, ultimo: chave });
      await guardarMovimento({ ...m, id, regraId });
    } else if (regra && form.alcance.value === 'seguintes') {
      await guardarRegra({ ...regra, ...comum, dia });
      for (const x of movimentos)
        if (x.regraId === regra.id && x.id !== id && x.data.slice(0, 7) > chave)
          await guardarMovimento({ ...x, ...comum, data: dataNoMes(x.data.slice(0, 7), dia) });
    }
    janela.close();
    mes = new Date(Number(m.data.slice(0, 4)), Number(m.data.slice(5, 7)) - 1, 1);
    mostrarMes();
    await atualizar();
  } catch { erro.textContent = 'Não foi possível guardar. Tenta outra vez.'; }
};

// Apagar pede um segundo toque, para evitar enganos
apagar.onclick = async () => {
  if (apagar.textContent === 'Apagar') { apagar.textContent = 'Toca outra vez para apagar'; return; }
  try {
    await apagarMovimento(emEdicao.id);
    janela.close();
    await atualizar();
  } catch { erro.textContent = 'Não foi possível apagar. Tenta outra vez.'; }
};
// Termina depois do mês deste movimento; o histórico fica igual
terminar.onclick = async () => {
  if (terminar.textContent === 'Terminar repetição') { terminar.textContent = 'Toca outra vez para terminar'; return; }
  const fim = emEdicao.data.slice(0, 7);
  try {
    await guardarRegra({ ...regras.find(r => r.id === emEdicao.regraId), fim });
    for (const x of movimentos)
      if (x.regraId === emEdicao.regraId && x.data.slice(0, 7) > fim) await apagarMovimento(x.id);
    janela.close();
    await atualizar();
  } catch { erro.textContent = 'Não foi possível terminar. Tenta outra vez.'; }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar(); });
document.getElementById('cancelar').onclick = () => janela.close();
document.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => abrir(b.dataset.tipo));
atualizar().catch(() => document.querySelectorAll('[data-lista]').forEach(l => l.textContent = 'Não foi possível ler os dados.'));
