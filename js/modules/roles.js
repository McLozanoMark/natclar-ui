(() => {
  const PERMISSION_ROWS = [
    { module: 'Principal', menu: 'Dashboard', functionality: '---' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Información General' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Portada' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Preguntas' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Bloqueo de preguntas' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Plantilla de respuestas' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Factores' },
    { module: 'Principal', menu: 'Pruebas Psicológicas', functionality: 'Fichas asociadas' },
    { module: 'Principal', menu: 'Episodios', functionality: 'General' },
    { module: 'Principal', menu: 'Episodios', functionality: 'Grupos Ocupacionales' },
    { module: 'Principal', menu: 'Episodios', functionality: 'Recuperación de Datos' },
    { module: 'Principal', menu: 'Resultados', functionality: 'General' },
    { module: 'Principal', menu: 'Resultados', functionality: 'Reevaluación' },
    { module: 'Principal', menu: 'Resultados', functionality: 'Apertura de episodios' },
    { module: 'Principal', menu: 'Reportes', functionality: '---' },
    { module: 'Mantenimiento', menu: 'Centros Médicos', functionality: '---' },
    { module: 'Mantenimiento', menu: 'Grado de Instrucción', functionality: '---' },
    { module: 'Mantenimiento', menu: 'Ocupaciones', functionality: '---' },
    { module: 'Mantenimiento', menu: 'Grupos Ocupacionales', functionality: '---' },
    { module: 'Mantenimiento', menu: 'Prestaciones', functionality: 'Datos generales' },
    { module: 'Mantenimiento', menu: 'Prestaciones', functionality: 'Fichas asociadas' },
    { module: 'Mantenimiento', menu: 'Fichas', functionality: 'Datos generales' },
    { module: 'Mantenimiento', menu: 'Fichas', functionality: 'Códigos Dato' },
    { module: 'Configuración', menu: 'Roles', functionality: '---' },
    { module: 'Configuración', menu: 'Usuarios', functionality: '---' },
    { module: 'Configuración', menu: 'Parámetros', functionality: '---' },
    { module: 'Configuración', menu: 'Orden de prestaciones', functionality: '---' },
  ];

  const DEFAULT_PERMISSIONS = () => PERMISSION_ROWS.map((row, idx) => ({
    id: idx + 1,
    module: row.module,
    menu: row.menu,
    functionality: row.functionality,
    view: true,
    create: !['Dashboard', 'Reportes'].includes(row.menu),
    edit: !['Dashboard', 'Reportes'].includes(row.menu),
    delete: !['Dashboard', 'Reportes'].includes(row.menu),
  }));

  const state = {
    bootstrap: {},
    editingId: null,
    roles: [
      { id: 1, code: 'ROL-001', description: 'Administrador', status: 'Activo', permissions: DEFAULT_PERMISSIONS() },
      { id: 2, code: 'ROL-002', description: 'Psicólogo evaluador', status: 'Activo', permissions: DEFAULT_PERMISSIONS().map(p => ({...p, delete:false, create:p.menu !== 'Dashboard'})) },
      { id: 3, code: 'ROL-003', description: 'Consulta', status: 'Inactivo', permissions: DEFAULT_PERMISSIONS().map(p => ({...p, create:false, edit:false, delete:false})) },
    ],
    filtered: [],
  };

  document.addEventListener('DOMContentLoaded', () => {
    initBootstrap();
    initSidebar();
    bindEvents();
    renderTable(state.roles);
  });

  function initBootstrap() {
    state.bootstrap.toast = new bootstrap.Toast(document.getElementById('rl_toast'), { delay: 2400 });
    state.bootstrap.modal = new bootstrap.Modal(document.getElementById('rl_modalRol'));
  }

  function initSidebar() {
    const sidebar = document.getElementById('rl_sidebar');
    const main = document.getElementById('rl_mainContent');
    const toggle = () => {
      sidebar.classList.toggle('collapsed');
      main.classList.toggle('expanded');
    };
    document.getElementById('rl_sidebarToggle').addEventListener('click', toggle);
    document.getElementById('rl_sidebarBrandBtn').addEventListener('click', toggle);
  }

  function bindEvents() {
    document.getElementById('rl_btnCrear').addEventListener('click', () => openModal());
    document.getElementById('rl_btnGuardar').addEventListener('click', saveRole);
    document.getElementById('rl_filtroBusqueda').addEventListener('input', applyFilters);
    document.getElementById('rl_filtroBusqueda').addEventListener('keydown', (event) => {
      if (event.key === 'Escape') clearFilters();
    });
    document.getElementById('rl_listaRoles').addEventListener('click', onTableClick);
  }

  function renderTable(rows) {
    state.filtered = rows;
    const container = document.getElementById('rl_listaRoles');
    container.innerHTML = rows.map(role => {
      const isActive = role.status === 'Activo';
      return `
        <div class="card-item" data-role-id="${role.id}">
          <div class="icon-box" style="background: ${isActive ? '#e0f2fe' : '#f1f5f9'}; color: ${isActive ? 'var(--primary)' : '#64748b'}">
            <i class="fas fa-user-shield"></i>
          </div>
          <div class="flex-grow-1">
            <div class="d-flex align-items-center gap-2 mb-1 flex-wrap">
              <strong style="color: ${isActive ? 'var(--primary)' : 'var(--text-muted)'}">${escapeHtml(role.code)}</strong><span class="muted-dot">•</span>
              <span class="fw-semibold">${escapeHtml(role.description)}</span>
              <span class="${isActive ? 'b-activo' : 'b-cesado'}">${escapeHtml(role.status)}</span>
              <span class="tag" style="background: #f1f5f9; color: #0f172a"><i class="fas fa-key me-1 text-primary"></i>Permisos configurados</span>
            </div>
            <small class="text-muted"><i class="fas fa-layer-group me-1"></i>Matriz por módulo, menú y funcionalidad</small>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn-action btn-edit" data-action="edit" data-id="${role.id}" title="Editar" aria-label="Editar rol"><i class="fas fa-pen"></i></button>
            <button type="button" class="btn-action btn-del" data-action="delete" data-id="${role.id}" title="Eliminar" aria-label="Eliminar rol"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      `;
    }).join('') || `
      <div class="card-item">
        <div class="icon-box" style="background: #f1f5f9; color: #64748b"><i class="fas fa-search"></i></div>
        <div class="flex-grow-1">
          <div class="fw-semibold">No se encontraron roles</div>
          <small class="text-muted">Prueba con otro código, descripción o estado.</small>
        </div>
      </div>`;
    document.getElementById('rl_totalRoles').textContent = `${rows.length} rol${rows.length === 1 ? '' : 'es'}`;
  }

  function applyFilters() {
    const query = document.getElementById('rl_filtroBusqueda').value.trim().toLowerCase();
    const rows = state.roles.filter(role => {
      if (!query) return true;
      return [role.code, role.description, role.status]
        .some(value => String(value).toLowerCase().includes(query));
    });
    renderTable(rows);
  }

  function clearFilters() {
    document.getElementById('rl_filtroBusqueda').value = '';
    renderTable(state.roles);
  }

  function openModal(roleId = null) {
    state.editingId = roleId;
    const role = roleId ? state.roles.find(r => r.id === roleId) : null;
    document.getElementById('rl_modalTitle').textContent = role ? 'Editar rol' : 'Crear rol';
    document.getElementById('rl_inputCodigo').value = role ? role.code : nextCode();
    document.getElementById('rl_inputDescripcion').value = role ? role.description : '';
    document.getElementById('rl_inputEstado').value = role ? role.status : 'Activo';
    renderPermissionRows(role ? structuredClone(normalizePermissions(role.permissions)) : DEFAULT_PERMISSIONS());
    state.bootstrap.modal.show();
  }

  function normalizePermissions(permissions) {
    return permissions.map((row, idx) => ({
      id: row.id || idx + 1,
      module: row.module || row.menu || '---',
      menu: row.functionality ? row.menu : row.submenu || row.menu || '---',
      functionality: row.functionality || '---',
      view: !!row.view,
      create: !!row.create,
      edit: !!row.edit,
      delete: !!row.delete,
    }));
  }

  function renderPermissionRows(rows) {
    const tbody = document.getElementById('rl_permissionsBody');
    tbody.innerHTML = rows.map((row, idx) => `
      <tr data-row-index="${idx}">
        <td class="rl-permissions-module">${escapeHtml(row.module)}</td>
        <td class="rl-permissions-menu">${escapeHtml(row.menu)}</td>
        <td class="rl-permissions-functionality">${escapeHtml(row.functionality)}</td>
        ${switchCell('view', row.view)}
        ${switchCell('create', row.create)}
        ${switchCell('edit', row.edit)}
        ${switchCell('delete', row.delete)}
      </tr>
    `).join('');
  }

  function switchCell(name, checked) {
    return `<td class="rl-switch-cell"><label class="rl-switch"><input type="checkbox" data-perm="${name}" ${checked ? 'checked' : ''}><span class="rl-switch-slider" aria-hidden="true"></span></label></td>`;
  }

  function collectPermissions() {
    return Array.from(document.querySelectorAll('#rl_permissionsBody tr')).map(tr => ({
      module: tr.children[0].textContent.trim(),
      menu: tr.children[1].textContent.trim(),
      functionality: tr.children[2].textContent.trim(),
      view: tr.querySelector('[data-perm="view"]').checked,
      create: tr.querySelector('[data-perm="create"]').checked,
      edit: tr.querySelector('[data-perm="edit"]').checked,
      delete: tr.querySelector('[data-perm="delete"]').checked,
    }));
  }

  function saveRole() {
    const code = document.getElementById('rl_inputCodigo').value.trim();
    const description = document.getElementById('rl_inputDescripcion').value.trim();
    const status = document.getElementById('rl_inputEstado').value;
    if (!code || !description) {
      showToast('Complete el código y la descripción del rol.', true);
      return;
    }
    const permissions = collectPermissions();
    if (state.editingId) {
      const role = state.roles.find(r => r.id === state.editingId);
      role.code = code;
      role.description = description;
      role.status = status;
      role.permissions = permissions;
      showToast('Rol actualizado exitosamente.');
    } else {
      state.roles.unshift({ id: Date.now(), code, description, status, permissions });
      showToast('Rol creado exitosamente.');
    }
    state.bootstrap.modal.hide();
    applyFilters();
  }

  function onTableClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const id = Number(button.dataset.id);
    if (button.dataset.action === 'edit') {
      openModal(id);
      return;
    }
    const role = state.roles.find(r => r.id === id);
    if (!role) return;
    if (!confirm(`¿Desea eliminar el rol ${role.code}?`)) return;
    state.roles = state.roles.filter(r => r.id !== id);
    applyFilters();
    showToast('Rol eliminado exitosamente.');
  }

  function nextCode() {
    const num = state.roles.length + 1;
    return `ROL-${String(num).padStart(3, '0')}`;
  }

  function showToast(message, isError = false) {
    const toastEl = document.getElementById('rl_toast');
    const body = document.getElementById('rl_toastBody');
    body.textContent = message;
    toastEl.classList.toggle('text-bg-danger', isError);
    toastEl.classList.toggle('text-bg-dark', !isError);
    state.bootstrap.toast.show();
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
})();
