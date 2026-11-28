// ============================================================
// OS concluída: alterar só no Modo Gerenciador e com motivo (2026-11-28)
// ============================================================
// O servidor recusa mudança de peça/serviço numa OS concluída sem gerente e
// sem motivo (cabeçalho X-Motivo-Alteracao). Esta parte da tela pede os dois
// quando alguém clica em "Modificar" e manda o motivo junto em cada mudança.
// O motivo vai para o registro de alterações e aparece na Conferência do dia.
//
// Uso (os.html e externa.html):
//   if (!(await OsFechada.liberar(os.codigo))) return;   // no "Modificar"
//   fetch(url, { headers: OsFechada.cabecalhos(osAtual, {...}) })
(function () {
  let motivo = '';

  async function liberar(codigo) {
    if (!window.Gerente) return false;
    if (!Gerente.ativo()) {
      const entrou = await Gerente.pedir();
      if (!entrou) return false;
    }
    const m = window.prompt('Por que a OS nº ' + codigo + ' (já concluída) vai ser alterada?\n' +
      'O motivo fica registrado e aparece na conferência do caixa.');
    if (m === null) return false;
    if (m.trim().length < 3) {
      window.alert('Escreva o motivo da alteração (pelo menos 3 letras).');
      return false;
    }
    motivo = m.trim().slice(0, 500);
    return true;
  }

  function cabecalhos(os, base) {
    const h = Object.assign({}, base || {});
    if (os && os.status === 'concluida' && motivo) h['X-Motivo-Alteracao'] = encodeURIComponent(motivo);
    return h;
  }

  window.OsFechada = { liberar, cabecalhos };
})();
