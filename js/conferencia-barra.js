// ============================================================
// Faixa "Conferência do caixa" (OS, venda de balcão e serviço externo)
// ============================================================
// No Caixa do dia, "Conferir uma por uma" guarda a fila de OS/vendas que
// faltam conferir (sessionStorage) e abre a primeira na tela dela, com
// ?conferir=1. Esta faixa aparece no alto: quantas faltam, os avisos que o
// sistema notou e os botões OK e próxima / Pular / Anterior / Voltar ao caixa.
// O OK é do gerente (POST /api/caixa/conferencia/ok).
(function () {
  const CHAVE = 'oficina.conferenciaFila';
  const params = new URLSearchParams(location.search);
  if (!params.has('conferir')) return;
  let estado = null;
  try { estado = JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); } catch (e) { estado = null; }
  if (!estado || !Array.isArray(estado.fila) || !estado.fila.length) return;
  const item = estado.fila[estado.pos];
  // A fila guarda o endereço de cada documento (OS de venda paga abre na tela da venda).
  if (!item || item.url !== location.pathname + '?id=' + params.get('id')) return;

  function esc(t) {
    return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }
  function salvar() {
    try { sessionStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) { /* ok */ }
  }
  function urlDe(x) { return x.url + '&conferir=1'; }
  function irPara(pos) {
    estado.pos = pos;
    salvar();
    location.href = urlDe(estado.fila[pos]);
  }
  function terminar() {
    try { sessionStorage.removeItem(CHAVE); } catch (e) { /* ok */ }
    location.href = '/caixa.html?conferido=1';
  }
  // Próxima que ainda não tem OK, depois desta (dando a volta).
  function proxima() {
    const n = estado.fila.length;
    for (let passo = 1; passo <= n; passo++) {
      const i = (estado.pos + passo) % n;
      if (!estado.fila[i].ok) { irPara(i); return; }
    }
    terminar();
  }
  function diaBr(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }

  function montar() {
    const faltam = estado.fila.filter((x) => !x.ok).length;
    const quando = item.dias_sem > 0
      ? 'de ' + diaBr(item.dia) + ' · sem conferência há ' + item.dias_sem + (item.dias_sem === 1 ? ' dia' : ' dias')
      : 'de hoje';
    const barra = document.createElement('div');
    barra.className = 'cf-barra';
    barra.innerHTML =
      '<div class="cf-barra-info">' +
        '<div><strong>Conferência do caixa</strong> · ' + (estado.pos + 1) + ' de ' + estado.fila.length +
        ' · faltam ' + faltam + '</div>' +
        '<div class="cf-barra-doc">' + esc(item.codigo) + ' <span>' + esc(quando) + '</span>' +
          (item.ok ? ' <span class="cf-barra-ok">✓ conferida</span>' : '') + '</div>' +
        (item.avisos && item.avisos.length
          ? '<div class="cf-barra-avisos">' + item.avisos.map((a) => '<span>⚠ ' + esc(a) + '</span>').join('') + '</div>'
          : '') +
      '</div>' +
      '<div class="cf-barra-botoes">' +
        '<button type="button" class="secundario" id="cfbAnterior"' + (estado.pos === 0 ? ' disabled' : '') + '>← Anterior</button>' +
        '<button type="button" class="secundario" id="cfbPular">Pular</button>' +
        '<button type="button" class="sucesso" id="cfbOk">' + (item.ok ? 'Próxima →' : '✓ OK e próxima') + '</button>' +
        '<a class="cf-barra-voltar" href="/caixa.html">Voltar ao caixa</a>' +
      '</div>';
    const main = document.querySelector('main');
    document.body.insertBefore(barra, main || document.body.firstChild);

    document.getElementById('cfbAnterior').addEventListener('click', () => { if (estado.pos > 0) irPara(estado.pos - 1); });
    document.getElementById('cfbPular').addEventListener('click', () => {
      if (estado.pos < estado.fila.length - 1) irPara(estado.pos + 1); else proxima();
    });
    document.getElementById('cfbOk').addEventListener('click', async (ev) => {
      if (item.ok) { proxima(); return; }
      const botao = ev.currentTarget;
      botao.disabled = true;
      const enviar = () => fetch('/api/caixa/conferencia/ok', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: item.dia, tipo: item.tipo, id: item.id }),
      });
      try {
        let r = await enviar();
        if (r.status === 403 && window.Gerente && (await Gerente.pedir())) r = await enviar();
        if (!r.ok) {
          const d = await r.json().catch(() => ({}));
          alert(d.erro || 'Não deu para dar OK.');
          botao.disabled = false;
          return;
        }
        item.ok = true;
        salvar();
        proxima();
      } catch (e) {
        alert('Não deu para dar OK. Confira a conexão.');
        botao.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
