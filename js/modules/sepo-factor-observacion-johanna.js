(function () {
  'use strict';

  function byId(id) { return document.getElementById(id); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (s) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s];
    });
  }
  function toast(msg) { if (typeof window.showToast === 'function') window.showToast(msg); }
  function seedDemoFactorsIfEmpty() {
    window.sepoFactorsData = Array.isArray(window.sepoFactorsData) ? window.sepoFactorsData : [];
    if (window.sepoFactorsData.length) return;
    window.sepoFactorsData.push(
      {
        code: 'FAC-ANS-S',
        groupCode: 'FAC-ANS-S',
        desc: 'Ansiedad somática',
        groupLabel: 'Ansiedad somática',
        formula: 'RP1 + RP4 + RP5 + RP6',
        total: 18,
        assignments: 4,
        expectedMin: 0,
        expectedMax: 14,
        detail: ['Tensión muscular', 'Sudoración', 'Palpitaciones', 'Inquietud física']
      },
      {
        code: 'FAC-ANS-C',
        groupCode: 'FAC-ANS-C',
        desc: 'Ansiedad cognitiva',
        groupLabel: 'Ansiedad cognitiva',
        formula: 'RP2 + RP3 + RP7',
        total: 12,
        assignments: 3,
        expectedMin: 0,
        expectedMax: 10,
        detail: ['Preocupación persistente', 'Dificultad para concentrarse', 'Pensamientos anticipatorios']
      },
      {
        code: 'FAC-EST-P',
        groupCode: 'FAC-EST-P',
        desc: 'Estrés percibido',
        groupLabel: 'Estrés percibido',
        formula: 'RP8 + RP9 + RP10',
        total: 9,
        assignments: 3,
        expectedMin: 0,
        expectedMax: 12,
        detail: ['Sobrecarga percibida', 'Presión laboral', 'Fatiga emocional']
      }
    );
  }

  function factors() {
    seedDemoFactorsIfEmpty();
    return window.sepoFactorsData;
  }

  window.sepoFactorBaremoRows = window.sepoFactorBaremoRows || [
    { min: '0', max: '5', nivel: 'Bajo', interpretacion: 'Resultado dentro del rango bajo esperado.' },
    { min: '6', max: '10', nivel: 'Medio', interpretacion: 'Resultado en rango medio, requiere revisión contextual.' }
  ];

  function cleanText(node) { return String((node && node.textContent) || '').replace(/\s+/g, ' ').trim(); }

  function removeFactorSummaryDuplicates() {
    const host = byId('step-5') || document;
    qa('.soft-panel, .card, .panel, .box', host).forEach(function (panel) {
      const title = q('h1,h2,h3,h4,h5,h6,.fw-bold,.card-title', panel);
      if (title && /^Resumen de Factores$/i.test(cleanText(title).replace(/^.*?Resumen de Factores$/i, 'Resumen de Factores'))) {
        panel.remove();
        return;
      }
      const text = cleanText(panel);
      if (/^Resumen de Factores\b/i.test(text) || /Resumen de Factores Vista previa del acumulado/i.test(text)) {
        panel.remove();
      }
    });
    const dynamic = byId('sepoFactorSummaryBox');
    if (dynamic) dynamic.remove();
  }

  function openEditor(mode) {
    const editor = byId('sepoFactorEditor');
    if (!editor) return;
    editor.classList.remove('d-none');
    const title = byId('sepoFactorEditorTitle');
    if (title) {
      title.innerHTML = mode === 'edit'
        ? '<i class="fas fa-pen-to-square me-2"></i>Editar factor'
        : '<i class="fas fa-pen-to-square me-2"></i>Nuevo factor';
    }
    setTimeout(function () { editor.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
  }

  function closeEditor() {
    const editor = byId('sepoFactorEditor');
    if (editor) editor.classList.add('d-none');
    window.sepoFactorEditingIndex = null;
    const desc = byId('facDesc');
    const formula = byId('facFormula');
    const ord = byId('facOrd');
    const dec = byId('facDec');
    if (desc) desc.value = '';
    if (formula) formula.value = '';
    if (ord) ord.value = String(factors().length + 1);
    if (dec) dec.value = '2';
    if (typeof window.syncFormula === 'function') window.syncFormula('');
    document.querySelectorAll('input[name="facDependencia"]').forEach(function (i) { i.checked = false; });
    refreshBaremoVisibility();
  }



  function ensureInboxPanel() {
    const step = byId('step-5');
    if (!step) return null;
    let panel = q('.sepo-factor-inbox-panel', step);
    if (!panel) {
      const title = q('h6', step);
      const wrapper = document.createElement('div');
      wrapper.className = 'soft-panel mb-3 p-4 sepo-factor-inbox-panel';
      wrapper.innerHTML =
        '<div class="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">' +
          '<div>' +
            '<div class="fw-bold" style="color: var(--primary-hover)">' +
              '<i class="fas fa-list-check me-2"></i>Lista de factores' +
            '</div>' +
            '<div class="text-muted small">Busque, añada, edite, duplique, elimine o simule el cálculo de cada factor.</div>' +
          '</div>' +
          '<button class="btn-prim sepo-factor-open-editor" type="button" id="btnAbrirNuevoFactor">' +
            '<i class="fas fa-plus me-2"></i>Añadir factor' +
          '</button>' +
        '</div>' +
        '<div class="sepo-factor-toolbar mb-3">' +
          '<div class="search-wrap sepo-factor-search">' +
            '<i class="fas fa-search"></i>' +
            '<input class="form-control bg-white" id="factorSearchInput" placeholder="Buscar factor por descripción..." type="text" />' +
          '</div>' +
        '</div>' +
        '<div class="sepo-factor-list" id="boxFac"></div>';
      if (title && title.parentNode) title.insertAdjacentElement('afterend', wrapper);
      else step.insertAdjacentElement('afterbegin', wrapper);
      panel = wrapper;
      byId('btnAbrirNuevoFactor')?.addEventListener('click', function () { closeEditor(); openEditor('new'); });
      byId('factorSearchInput')?.addEventListener('input', renderFactorInbox);
    }
    panel.classList.remove('d-none');
    panel.hidden = false;
    panel.style.display = '';
    return panel;
  }

  function factorCode(factor, index) {
    return factor.code || factor.groupCode || ('FAC-' + String(index + 1).padStart(3, '0'));
  }

  function factorName(factor) {
    return factor.groupLabel || factor.desc || 'Factor sin descripción';
  }

  function renderFactorInbox() {
    ensureInboxPanel();
    const box = byId('boxFac');
    if (!box) return;
    removeFactorSummaryDuplicates();
    const search = String((byId('factorSearchInput') || {}).value || '').trim().toLowerCase();
    const data = factors();
    const filtered = data
      .map(function (factor, index) { return { factor: factor || {}, index: index }; })
      .filter(function (item) {
        const text = [item.factor.desc, item.factor.groupLabel, item.factor.code, item.factor.groupCode].join(' ').toLowerCase();
        return !search || text.indexOf(search) !== -1;
      });
    if (!filtered.length) {
      box.innerHTML = '<div class="sepo-factor-empty"><i class="fas fa-layer-group"></i><strong>Sin factores encontrados</strong><span>Añada un factor o ajuste la búsqueda.</span></div>';
      return;
    }
    box.innerHTML =
      '<div class="sepo-factor-inbox-header" role="row">' +
        '<div>Código de factor</div>' +
        '<div>Nombre de factor</div>' +
        '<div class="text-end">Acciones</div>' +
      '</div>' +
      filtered.map(function (item) {
        const factor = item.factor;
        const idx = item.index;
        return '<div class="sepo-factor-inbox-row card-item" data-index="' + idx + '">' +
          '<div class="sepo-factor-code-cell"><span class="sepo-factor-code-chip">' + esc(factorCode(factor, idx)) + '</span></div>' +
          '<div class="sepo-factor-name-cell"><strong>' + esc(factorName(factor)) + '</strong></div>' +
          '<div class="sepo-factor-inbox-actions">' +
            '<button class="btn-action btn-edit" type="button" title="Editar" data-factor-action="edit" data-index="' + idx + '"><i class="fas fa-pen"></i></button>' +
            '<button class="btn-action" type="button" title="Duplicar" data-factor-action="copy" data-index="' + idx + '"><i class="fas fa-copy"></i></button>' +
            '<button class="btn-action btn-del" type="button" title="Eliminar" data-factor-action="delete" data-index="' + idx + '"><i class="fas fa-trash"></i></button>' +
            '<button class="btn-action btn-sim" type="button" title="Simular cálculo" data-factor-action="simulate" data-index="' + idx + '"><i class="fas fa-gears"></i></button>' +
          '</div>' +
        '</div>';
      }).join('');
  }

  function uniqueCopyCode(baseCode) {
    const existing = new Set(factors().map(function (f) { return String(f.code || f.groupCode || '').toUpperCase(); }));
    const clean = String(baseCode || 'FAC').replace(/\s+/g, '_').toUpperCase();
    let candidate = clean + '_COPY';
    let n = 2;
    while (existing.has(candidate)) candidate = clean + '_COPY_' + n++;
    return candidate;
  }

  function duplicateFactorDirect(index) {
    const original = factors()[index];
    if (!original) return;
    const copyCode = uniqueCopyCode(factorCode(original, index));
    const copy = Object.assign({}, original, {
      code: copyCode,
      groupCode: original.groupCode ? copyCode : (original.groupCode || ''),
      desc: factorName(original) + ' (Copia)',
      groupLabel: original.groupLabel ? original.groupLabel + ' (Copia)' : original.groupLabel,
      assignments: 0,
      total: original.total || 0,
      detail: Array.isArray(original.detail) ? original.detail.slice() : []
    });
    factors().push(copy);
    renderFactorInbox();
    window.renderSepoFichasAsociadasDemo?.();
    toast('✅ Factor duplicado.');
  }

  function deleteFactorDirect(index) {
    if (!factors()[index]) return;
    if (!confirm('¿Eliminar este factor del prototipo?')) return;
    factors().splice(index, 1);
    renderFactorInbox();
    window.renderSepoFichasAsociadasDemo?.();
    toast('✅ Factor eliminado.');
  }

  function ensureSimulationModal() {
    if (byId('sepoFactorSimModal')) return;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal fade" id="sepoFactorSimModal" tabindex="-1" aria-labelledby="sepoFactorSimModalLabel" aria-hidden="true">' +
        '<div class="modal-dialog modal-dialog-centered">' +
          '<div class="modal-content">' +
            '<div class="modal-header">' +
              '<h5 class="modal-title fw-bold" id="sepoFactorSimModalLabel"><i class="fas fa-gears me-2 text-primary"></i>Simular cálculo del factor</h5>' +
              '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>' +
            '</div>' +
            '<div class="modal-body" id="sepoFactorSimModalBody"></div>' +
            '<div class="modal-footer"><button type="button" class="btn btn-primary" data-bs-dismiss="modal">Entendido</button></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function simulateFactor(index) {
    const factor = factors()[index];
    if (!factor) return;
    ensureSimulationModal();
    const formula = factor.formula || 'RP1 + RP2 + RP3';
    const score = Number(factor.total || factor.assignments || 18) || 18;
    const level = score >= 15 ? 'Alto' : (score >= 8 ? 'Moderado' : 'Bajo');
    const status = score >= 15 ? 'Fuera del valor esperado' : 'Correcto';
    const body = byId('sepoFactorSimModalBody');
    if (body) {
      body.innerHTML =
        '<div class="sepo-factor-sim-card">' +
          '<div><span class="text-muted small d-block">Código de factor</span><strong>' + esc(factorCode(factor, index)) + '</strong></div>' +
          '<div><span class="text-muted small d-block">Nombre de factor</span><strong>' + esc(factorName(factor)) + '</strong></div>' +
          '<div><span class="text-muted small d-block">Fórmula usada</span><code>' + esc(formula) + '</code></div>' +
          '<div class="sepo-factor-sim-result">' +
            '<span>Puntaje simulado: <strong>' + score + '</strong></span>' +
            '<span>Nivel: <strong>' + level + '</strong></span>' +
            '<span>Estado: <strong>' + status + '</strong></span>' +
          '</div>' +
        '</div>';
    }
    if (window.bootstrap && window.bootstrap.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(byId('sepoFactorSimModal')).show();
    } else {
      alert('Simulación: ' + factorName(factor) + ' | Puntaje: ' + score + ' | ' + status);
    }
  }

  function renderBaremos() {
    const body = byId('facBaremoBody');
    if (!body) return;
    const rows = window.sepoFactorBaremoRows || [];
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="text-muted small">Aún no hay baremos registrados.</td></tr>';
      return;
    }
    body.innerHTML = rows.map(function (row, idx) {
      return '<tr>' +
        '<td>' + esc(row.min) + '</td>' +
        '<td>' + esc(row.max) + '</td>' +
        '<td><strong>' + esc(row.nivel) + '</strong></td>' +
        '<td>' + esc(row.interpretacion) + '</td>' +
        '<td class="text-end">' +
          '<button class="btn-action btn-edit" type="button" data-baremo-action="edit" data-index="' + idx + '" title="Editar"><i class="fas fa-pen"></i></button>' +
          '<button class="btn-action btn-del" type="button" data-baremo-action="delete" data-index="' + idx + '" title="Eliminar"><i class="fas fa-trash"></i></button>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  function addBaremo() {
    const min = (byId('facBaremoMin') || {}).value || '';
    const max = (byId('facBaremoMax') || {}).value || '';
    const nivel = (byId('facBaremoNivel') || {}).value || '';
    const interpretacion = (byId('facBaremoInterpretacion') || {}).value || '';
    if (!min || !max || !nivel || !interpretacion) {
      alert('Completa valor mínimo, valor máximo, nivel e interpretación.');
      return;
    }
    window.sepoFactorBaremoRows.push({ min: min, max: max, nivel: nivel, interpretacion: interpretacion });
    ['facBaremoMin', 'facBaremoMax', 'facBaremoNivel', 'facBaremoInterpretacion'].forEach(function (id) {
      const el = byId(id); if (el) el.value = '';
    });
    renderBaremos();
    toast('✅ Baremo agregado.');
  }

  function refreshBaremoVisibility() {
    const enabled = !!(byId('facDepNivel') && byId('facDepNivel').checked);
    const workspace = byId('facBaremoWorkspace');
    const note = byId('facBaremosDisabledNote');
    if (workspace) workspace.hidden = !enabled;
    if (note) note.hidden = enabled;
  }

  function bind() {
    ensureInboxPanel();
    byId('btnAbrirNuevoFactor')?.addEventListener('click', function () { closeEditor(); openEditor('new'); });
    byId('btnCerrarEditorFactor')?.addEventListener('click', closeEditor);
    byId('btnCancelarFactorEditor')?.addEventListener('click', closeEditor);
    byId('factorSearchInput')?.addEventListener('input', renderFactorInbox);
    byId('btnAgregarBaremoFactor')?.addEventListener('click', addBaremo);
    byId('facDepNivel')?.addEventListener('change', refreshBaremoVisibility);

    const oldAdd = window.addFactor;
    if (typeof oldAdd === 'function' && !oldAdd.__sepoJohannaWrapped) {
      const wrapped = function () {
        const before = factors().length;
        const wasEditing = window.sepoFactorEditingIndex !== null && window.sepoFactorEditingIndex !== undefined;
        const desc = String((byId('facDesc') || {}).value || '').trim();
        const expectedOn = !!(byId('facExpectedSwitch') && byId('facExpectedSwitch').checked);
        const expectedOk = !expectedOn || (!!(byId('facExpectedMin') || {}).value && !!(byId('facExpectedMax') || {}).value);
        const outputOk = Array.prototype.some.call(document.querySelectorAll('input[name="facOutputType"]'), function (i) { return i.checked; });
        const canCloseAfter = !!desc && expectedOk && outputOk;
        const result = oldAdd.apply(this, arguments);
        setTimeout(function () {
          renderFactorInbox();
          removeFactorSummaryDuplicates();
          if (canCloseAfter && (wasEditing || factors().length > before)) closeEditor();
        }, 30);
        return result;
      };
      wrapped.__sepoJohannaWrapped = true;
      window.addFactor = wrapped;
    }

    const oldEdit = window.editarFactorRowByIndex;
    if (typeof oldEdit === 'function' && !oldEdit.__sepoJohannaWrapped) {
      const wrappedEdit = function (index) {
        const result = oldEdit.apply(this, arguments);
        openEditor('edit');
        refreshBaremoVisibility();
        return result;
      };
      wrappedEdit.__sepoJohannaWrapped = true;
      window.editarFactorRowByIndex = wrappedEdit;
    }

    window.duplicarFactorByIndex = duplicateFactorDirect;
    window.eliminarFactorByIndex = deleteFactorDirect;
    window.simularFactorByIndex = simulateFactor;
    window.renderFactorSummary = function () { removeFactorSummaryDuplicates(); };
    window.renderFactorAccumulator = function () { removeFactorSummaryDuplicates(); };

    document.addEventListener('click', function (e) {
      const factorBtn = e.target.closest ? e.target.closest('[data-factor-action]') : null;
      if (factorBtn) {
        e.preventDefault();
        e.stopPropagation();
        const idx = Number(factorBtn.getAttribute('data-index'));
        const action = factorBtn.getAttribute('data-factor-action');
        if (action === 'edit') window.editarFactorRowByIndex?.(idx);
        if (action === 'copy') duplicateFactorDirect(idx);
        if (action === 'delete') deleteFactorDirect(idx);
        if (action === 'simulate') simulateFactor(idx);
        return;
      }
      const baremoBtn = e.target.closest ? e.target.closest('[data-baremo-action]') : null;
      if (baremoBtn) {
        e.preventDefault();
        const idx = Number(baremoBtn.getAttribute('data-index'));
        const action = baremoBtn.getAttribute('data-baremo-action');
        if (action === 'delete') {
          window.sepoFactorBaremoRows.splice(idx, 1);
          renderBaremos();
          toast('✅ Baremo eliminado.');
        }
        if (action === 'edit') {
          const row = window.sepoFactorBaremoRows[idx];
          if (!row) return;
          byId('facBaremoMin').value = row.min;
          byId('facBaremoMax').value = row.max;
          byId('facBaremoNivel').value = row.nivel;
          byId('facBaremoInterpretacion').value = row.interpretacion;
          window.sepoFactorBaremoRows.splice(idx, 1);
          renderBaremos();
        }
      }
    });

    const host = byId('step-5');
    if (host && window.MutationObserver) {
      const observer = new MutationObserver(function () { removeFactorSummaryDuplicates(); });
      observer.observe(host, { childList: true, subtree: true });
    }



    if (typeof window.goStep === 'function' && !window.goStep.__sepoFactorInboxWrapped) {
      const originalGoStep = window.goStep;
      const wrappedGoStep = function (n) {
        const result = originalGoStep.apply(this, arguments);
        if (Number(n) === 5) {
          setTimeout(function () {
            ensureInboxPanel();
            renderFactorInbox();
            removeFactorSummaryDuplicates();
          }, 40);
        }
        return result;
      };
      wrappedGoStep.__sepoFactorInboxWrapped = true;
      window.goStep = wrappedGoStep;
    }

    setTimeout(function () {
      ensureInboxPanel();
      renderFactorInbox();
      renderBaremos();
      refreshBaremoVisibility();
      closeEditor();
      removeFactorSummaryDuplicates();
    }, 120);
  }

  document.addEventListener('DOMContentLoaded', bind);
})();
