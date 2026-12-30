// Carteira e Património: valores introduzidos à mão
let valores = {};
const escrever = (chave, texto) => document.querySelector(`[data-v="${chave}"]`).textContent = texto;

function mostrarValores() {
  const v = chave => valores[chave] || 0;
  let investimentos = 0;
  for (const k of ['cripto', 'etf', 'acoes']) {
    const investido = v(k + '-investido');
    const atual = v(k + '-atual');
    const ganho = atual - investido;
    investimentos += atual;
    escrever(k + '-investido', euros(investido));
    escrever(k + '-atual', euros(atual));
    const percentagem = investido ? ` (${(ganho / investido * 100).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} %)` : '';
    escrever(k + '-ganho', euros(ganho) + percentagem);
    document.querySelector(`[data-v="${k}-ganho"]`).className = ganho > 0 ? 'positivo' : ganho < 0 ? 'negativo' : '';
  }
  for (const k of ['dinheiro', 'casa', 'outros']) escrever(k, euros(v(k)));
  escrever('investimentos', euros(investimentos));
  escrever('inv-cripto', euros(v('cripto-atual')));
  escrever('inv-etf', euros(v('etf-atual') + v('acoes-atual')));
  escrever('total', euros(investimentos + v('dinheiro') + v('casa') + v('outros')));
}

document.querySelectorAll('[data-editar]').forEach(botao => {
  const caixa = document.getElementById('j-' + botao.dataset.editar);
  const formulario = caixa.querySelector('form');
  const aviso = caixa.querySelector('[role="alert"]');
  const campos = [...formulario.querySelectorAll('input')];
  botao.onclick = () => {
    aviso.textContent = '';
    campos.forEach(c => c.value = valores[c.name] ? (valores[c.name] / 100).toFixed(2).replace('.', ',') : '');
    caixa.showModal();
  };
  caixa.querySelector('.fechar').onclick = () => caixa.close();
  formulario.onsubmit = async e => {
    e.preventDefault();
    const novos = { ...valores };
    for (const c of campos) {
      const texto = c.value.trim();
      novos[c.name] = lerValor(texto);
      // lerValor devolve 0 quando não percebe o número
      if (texto && !novos[c.name] && !/^0([.,]0{1,2})?$/.test(texto)) {
        aviso.textContent = 'Há um valor inválido. Escreve, por exemplo, 1250,00.';
        return;
      }
    }
    try {
      await guardarValores(novos);
      valores = novos;
      mostrarValores();
      caixa.close();
    } catch { aviso.textContent = 'Não foi possível guardar. Tenta outra vez.'; }
  };
});

lerValores().then(v => { valores = v || {}; mostrarValores(); })
  .catch(() => escrever('total', 'Erro ao ler os dados'));
