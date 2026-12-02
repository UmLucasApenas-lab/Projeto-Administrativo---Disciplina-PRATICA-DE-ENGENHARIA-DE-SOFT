document.addEventListener('DOMContentLoaded', () => {
    const authToken = localStorage.getItem('AUTH_TOKEN');
    const path = window.location.pathname.toLowerCase();
    const isAuthPage = path.endsWith('/login.html') || 
                       path.endsWith('/register.html') || 
                       path.endsWith('/login') || 
                       path.endsWith('/register');

    if (!authToken && !isAuthPage) {
        window.location.replace('/login.html');
        return;
    }

    const authUser = JSON.parse(localStorage.getItem('AUTH_USER') || '{}');
    const sidebarUserName = document.getElementById('sidebarUserName');
    if (sidebarUserName && authUser.name) {
        sidebarUserName.textContent = authUser.name;
    }

    const userAvatarSpan = document.querySelector('.user-avatar-circle span');
    if (userAvatarSpan && authUser.name) {
        const parts = authUser.name.trim().split(/\s+/);
        const initials = parts.length > 1 
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : parts[0].slice(0, 2).toUpperCase();
        userAvatarSpan.textContent = initials;
    }

    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? ''
        : 'https://fineasy.onrender.com';

    const appSidebar = document.getElementById('appSidebar');
    const btnToggleSidebar = document.getElementById('btnToggleSidebar');
    const sidebarToggleIcon = document.getElementById('sidebarToggleIcon');

    if (localStorage.getItem('SIDEBAR_COLLAPSED') === 'true' && appSidebar) {
        appSidebar.classList.add('collapsed');
        if (sidebarToggleIcon) {
            sidebarToggleIcon.className = 'fa-solid fa-chevron-right';
        }
    }

    if (btnToggleSidebar && appSidebar) {
        btnToggleSidebar.addEventListener('click', () => {
            appSidebar.classList.toggle('collapsed');
            const isCollapsed = appSidebar.classList.contains('collapsed');
            localStorage.setItem('SIDEBAR_COLLAPSED', isCollapsed ? 'true' : 'false');
            if (sidebarToggleIcon) {
                sidebarToggleIcon.className = isCollapsed ? 'fa-solid fa-chevron-right' : 'fa-solid fa-chevron-left';
            }
        });
    }

    const navItems = document.querySelectorAll('.nav-item');
    const spaViews = document.querySelectorAll('.spa-view');

    function switchView(targetViewId) {
        navItems.forEach(item => {
            if (item.dataset.view === targetViewId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        spaViews.forEach(view => {
            if (view.id === targetViewId) {
                view.classList.add('active');
            } else {
                view.classList.remove('active');
            }
        });

        if (targetViewId === 'viewDashboard') {
            carregarDashboard();
        } else if (targetViewId === 'viewRag') {
            carregarStatusRag();
        }
    }

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetView = item.dataset.view;
            if (targetView) {
                switchView(targetView);
            }
        });
    });

    const dashTotalPagar = document.getElementById('dashTotalPagar');
    const dashQtdPagar = document.getElementById('dashQtdPagar');
    const dashTotalReceber = document.getElementById('dashTotalReceber');
    const dashQtdReceber = document.getElementById('dashQtdReceber');
    const dashSaldoProjetado = document.getElementById('dashSaldoProjetado');
    const dashSaldoBadge = document.getElementById('dashSaldoBadge');
    const dashTotalCadastros = document.getElementById('dashTotalCadastros');
    const dashSubtextCadastros = document.getElementById('dashSubtextCadastros');
    const dashCostBreakdown = document.getElementById('dashCostBreakdown');
    const dashRecentList = document.getElementById('dashRecentList');

    const btnDashProcessarNf = document.getElementById('btnDashProcessarNf');
    const btnQuickNovoLancamento = document.getElementById('btnQuickNovoLancamento');
    const tileUploadNf = document.getElementById('tileUploadNf');
    const tileNovaPessoa = document.getElementById('tileNovaPessoa');
    const tileNovoProduto = document.getElementById('tileNovoProduto');
    const tileNovaConta = document.getElementById('tileNovaConta');
    const tileVerContas = document.getElementById('tileVerContas');
    const linkVerTodasContas = document.getElementById('linkVerTodasContas');

    async function carregarDashboard() {
        try {
            const resp = await fetch(`${API_BASE_URL}/api/dashboard`);
            if (!resp.ok) return;
            const data = await resp.json();

            if (dashTotalPagar) {
                dashTotalPagar.textContent = parseFloat(data.total_pagar || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            }
            if (dashQtdPagar) {
                dashQtdPagar.textContent = `${data.qtd_pagar || 0} lançamento(s) pendente(s)`;
            }
            if (dashTotalReceber) {
                dashTotalReceber.textContent = parseFloat(data.total_receber || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            }
            if (dashQtdReceber) {
                dashQtdReceber.textContent = `${data.qtd_receber || 0} título(s) a receber`;
            }

            if (dashSaldoProjetado) {
                const saldo = parseFloat(data.saldo_projetado || 0);
                dashSaldoProjetado.textContent = saldo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                if (dashSaldoBadge) {
                    if (saldo > 0) {
                        dashSaldoBadge.innerHTML = '<span class="badge-status-ativo"><i class="fa-solid fa-arrow-trend-up"></i> Superávit Operacional</span>';
                    } else if (saldo < 0) {
                        dashSaldoBadge.innerHTML = '<span class="badge-status-inativo"><i class="fa-solid fa-arrow-trend-down"></i> Déficit Previsto</span>';
                    } else {
                        dashSaldoBadge.innerHTML = '<span class="badge-status-ativo">Equilibrado</span>';
                    }
                }
            }

            if (dashTotalCadastros) {
                const totalCad = (data.total_pessoas || 0) + (data.total_classificacoes || 0) + (data.total_produtos || 0);
                dashTotalCadastros.textContent = totalCad;
            }
            if (dashSubtextCadastros) {
                dashSubtextCadastros.textContent = `${data.total_pessoas || 0} pessoas · ${data.total_classificacoes || 0} categorias · ${data.total_produtos || 0} produtos`;
            }

            const totalPagar = parseFloat(data.total_pagar || 0);
            const totalReceber = parseFloat(data.total_receber || 0);
            const somaTotal = totalPagar + totalReceber;

            let pctReceber = 50;
            let pctPagar = 50;
            if (somaTotal > 0) {
                pctReceber = Math.round((totalReceber / somaTotal) * 100);
                pctPagar = 100 - pctReceber;
            }

            const ratioBarReceber = document.getElementById('ratioBarReceber');
            const ratioBarPagar = document.getElementById('ratioBarPagar');
            const ratioValReceber = document.getElementById('ratioValReceber');
            const ratioValPagar = document.getElementById('ratioValPagar');
            const ratioPctReceber = document.getElementById('ratioPctReceber');
            const ratioPctPagar = document.getElementById('ratioPctPagar');
            const ratioBadgeText = document.getElementById('ratioBadgeText');

            if (ratioBarReceber) ratioBarReceber.style.width = `${pctReceber}%`;
            if (ratioBarPagar) ratioBarPagar.style.width = `${pctPagar}%`;
            if (ratioValReceber) ratioValReceber.textContent = totalReceber.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            if (ratioValPagar) ratioValPagar.textContent = totalPagar.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            if (ratioPctReceber) ratioPctReceber.textContent = `${pctReceber}%`;
            if (ratioPctPagar) ratioPctPagar.textContent = `${pctPagar}%`;

            if (ratioBadgeText) {
                if (totalReceber > totalPagar) {
                    ratioBadgeText.className = 'badge-status-ativo';
                    ratioBadgeText.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Superávit Operacional';
                } else if (totalPagar > totalReceber) {
                    ratioBadgeText.className = 'badge-status-inativo';
                    ratioBadgeText.innerHTML = '<i class="fa-solid fa-arrow-trend-down"></i> Déficit Previsto';
                } else {
                    ratioBadgeText.className = 'badge-status-ativo';
                    ratioBadgeText.textContent = 'Equilibrado';
                }
            }

            if (dashCostBreakdown) {
                if (data.despesas_categorias && data.despesas_categorias.length > 0) {
                    const maxVal = Math.max(...data.despesas_categorias.map(c => c.valor_total || 0), 1);
                    dashCostBreakdown.innerHTML = data.despesas_categorias.map(cat => {
                        const val = parseFloat(cat.valor_total || 0);
                        const pct = Math.min(100, Math.round((val / maxVal) * 100));
                        const valFmt = val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                        return `
                            <div class="cost-cat-item">
                                <div class="cost-cat-header">
                                    <strong>${cat.descricao}</strong>
                                    <span>${valFmt}</span>
                                </div>
                                <div class="cost-bar-container">
                                    <div class="cost-bar-fill" style="width: ${pct}%;"></div>
                                </div>
                            </div>
                        `;
                    }).join('');
                } else {
                    dashCostBreakdown.innerHTML = `
                        <div class="empty-recent-state">
                            <i class="fa-solid fa-chart-simple"></i>
                            <p>Nenhuma despesa apurada até o momento.</p>
                        </div>
                    `;
                }
            }

            if (dashRecentList) {
                if (data.ultimos_movimentos && data.ultimos_movimentos.length > 0) {
                    dashRecentList.innerHTML = data.ultimos_movimentos.map(m => {
                        const isPagar = m.tipo === 'APAGAR';
                        const iconClass = isPagar ? 'fa-arrow-trend-down' : 'fa-arrow-trend-up';
                        const iconColor = isPagar ? 'style="color: var(--danger-color);"' : 'style="color: var(--success-color);"';
                        const tipoBadge = isPagar ? '<span class="tag-badge">A PAGAR</span>' : '<span class="tag-badge">A RECEBER</span>';
                        const valorFmt = parseFloat(m.valor_total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                        const pessoa = m.fornecedor_nome || m.faturado_nome || 'Não vinculado';
                        const doc = m.numero_documento ? `NF #${m.numero_documento}` : 'Doc S/N';
                        const statusBadge = m.status === 'ATIVO' ? '<span class="badge-status-ativo">ATIVO</span>' : '<span class="badge-status-inativo">INATIVO</span>';

                        return `
                            <div class="recent-item">
                                <div class="recent-icon" ${iconColor}><i class="fa-solid ${iconClass}"></i></div>
                                <div class="recent-info">
                                    <div class="recent-title"><strong>${doc}</strong> &bull; ${pessoa}</div>
                                    <small class="text-muted">${m.data_emissao || 'Data não inf.'} &bull; ${tipoBadge}</small>
                                </div>
                                <div class="recent-value">
                                    <strong>${valorFmt}</strong>
                                    ${statusBadge}
                                </div>
                            </div>
                        `;
                    }).join('');
                } else {
                    dashRecentList.innerHTML = `
                        <div class="empty-recent-state">
                            <i class="fa-solid fa-inbox"></i>
                            <p>Nenhum lançamento recente registrado.</p>
                        </div>
                    `;
                }
            }
        } catch (e) {
            console.warn('Erro ao carregar dashboard:', e);
        }
    }

    if (btnDashProcessarNf) btnDashProcessarNf.addEventListener('click', () => switchView('viewExtractor'));
    if (btnQuickNovoLancamento) {
        btnQuickNovoLancamento.addEventListener('click', () => {
            switchView('viewContas');
            abrirModalConta();
        });
    }
    if (tileUploadNf) tileUploadNf.addEventListener('click', () => switchView('viewExtractor'));
    if (tileNovaPessoa) tileNovaPessoa.addEventListener('click', () => {
        switchView('viewPessoas');
        abrirModalPessoa();
    });
    if (tileNovoProduto) tileNovoProduto.addEventListener('click', () => {
        switchView('viewProdutos');
        abrirModalProduto();
    });
    if (tileNovaConta) tileNovaConta.addEventListener('click', () => {
        switchView('viewContas');
        abrirModalConta();
    });
    if (tileVerContas) tileVerContas.addEventListener('click', () => {
        switchView('viewContas');
        carregarContas('', true);
    });
    if (linkVerTodasContas) linkVerTodasContas.addEventListener('click', () => {
        switchView('viewContas');
        carregarContas('', true);
    });

    const clickableKpis = document.querySelectorAll('.clickable-kpi');
    clickableKpis.forEach(card => {
        card.addEventListener('click', () => {
            const targetNav = card.dataset.nav;
            const filter = card.dataset.filter;
            if (targetNav) {
                switchView(targetNav);
                if (targetNav === 'viewContas') {
                    const fTipo = document.getElementById('filtroTipoContas');
                    const bBusca = document.getElementById('buscaContasInput');
                    if (fTipo && filter) fTipo.value = filter;
                    if (bBusca) bBusca.value = '';
                    if (typeof carregarContas === 'function') carregarContas('', true);
                } else if (targetNav === 'viewPessoas') {
                    if (typeof carregarPessoas === 'function') carregarPessoas('', true);
                }
            }
        });
    });

    const dashTabs = document.querySelectorAll('.dash-tab');
    const dashRefreshIcon = document.getElementById('dashRefreshIcon');
    const btnRefreshDashboard = document.getElementById('btnRefreshDashboard');

    dashTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            dashTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            if (dashRefreshIcon) dashRefreshIcon.classList.add('fa-spin');
            carregarDashboard().finally(() => {
                if (dashRefreshIcon) dashRefreshIcon.classList.remove('fa-spin');
            });
        });
    });

    if (btnRefreshDashboard) {
        btnRefreshDashboard.addEventListener('click', () => {
            if (dashRefreshIcon) dashRefreshIcon.classList.add('fa-spin');
            btnRefreshDashboard.classList.add('spinning');
            carregarDashboard().finally(() => {
                setTimeout(() => {
                    if (dashRefreshIcon) dashRefreshIcon.classList.remove('fa-spin');
                    btnRefreshDashboard.classList.remove('spinning');
                }, 400);
            });
        });
    }

    carregarDashboard();

    const dropZone = document.getElementById('dropZone');
    const pdfInput = document.getElementById('pdfInput');
    const btnBrowse = document.getElementById('btnBrowse');
    const fileInfoCard = document.getElementById('fileInfoCard');
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    const fileSizeDisplay = document.getElementById('fileSizeDisplay');
    const btnRemoveFile = document.getElementById('btnRemoveFile');
    const btnExtract = document.getElementById('btnExtract');
    const btnSpinner = document.getElementById('btnSpinner');

    const btnSampleManutencao = document.getElementById('btnSampleManutencao');
    const btnSampleInsumos = document.getElementById('btnSampleInsumos');

    const resultsSection = document.getElementById('resultsSection');
    const extractionSourceBadge = document.getElementById('extractionSourceBadge');
    const tabFormattedBtn = document.getElementById('tabFormattedBtn');
    const tabJsonBtn = document.getElementById('tabJsonBtn');
    const tabFormatted = document.getElementById('tabFormatted');
    const tabJson = document.getElementById('tabJson');

    const formattedCategoria = document.getElementById('formattedCategoria');
    const formattedTermos = document.getElementById('formattedTermos');
    const formattedEmitente = document.getElementById('formattedEmitente');
    const formattedFantasia = document.getElementById('formattedFantasia');
    const formattedCnpjEmitente = document.getElementById('formattedCnpjEmitente');
    const formattedDestinatario = document.getElementById('formattedDestinatario');
    const formattedCpfDestinatario = document.getElementById('formattedCpfDestinatario');
    const formattedNumeroNf = document.getElementById('formattedNumeroNf');
    const formattedDataEmissao = document.getElementById('formattedDataEmissao');
    const formattedDataVencimento = document.getElementById('formattedDataVencimento');
    const formattedValorTotal = document.getElementById('formattedValorTotal');
    const formattedParcelas = document.getElementById('formattedParcelas');
    const formattedDescricaoProdutos = document.getElementById('formattedDescricaoProdutos');

    const jsonCodeDisplay = document.getElementById('jsonCodeDisplay');
    const btnCopyJson = document.getElementById('btnCopyJson');
    const btnDownloadJson = document.getElementById('btnDownloadJson');

    const analiseFornecedorNome = document.getElementById('analiseFornecedorNome');
    const analiseFornecedorCnpj = document.getElementById('analiseFornecedorCnpj');
    const badgeFornecedor = document.getElementById('badgeFornecedor');

    const analiseFaturadoNome = document.getElementById('analiseFaturadoNome');
    const analiseFaturadoCpf = document.getElementById('analiseFaturadoCpf');
    const badgeFaturado = document.getElementById('badgeFaturado');

    const analiseDespesaNome = document.getElementById('analiseDespesaNome');
    const badgeDespesa = document.getElementById('badgeDespesa');

    const btnLancarSistema = document.getElementById('btnLancarSistema');
    const launchFeedback = document.getElementById('launchFeedback');
    const launchFeedbackText = document.getElementById('launchFeedbackText');

    let currentSelectedFile = null;
    let latestExtractedJson = null;

    const btnConfigModal = document.getElementById('btnConfigModal');
    const apiModal = document.getElementById('apiModal');
    const btnCloseModal = document.getElementById('btnCloseModal');
    const btnCancelKey = document.getElementById('btnCancelKey');
    const btnSaveKey = document.getElementById('btnSaveKey');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const btnToggleKey = document.getElementById('btnToggleKey');
    const apiStatusText = document.getElementById('apiStatusText');
    const apiStatusDot = document.getElementById('apiStatusDot');

    async function checkApiStatus() {
        const savedKey = localStorage.getItem('GEMINI_USER_API_KEY');
        if (savedKey) {
            if (apiKeyInput) apiKeyInput.value = savedKey;
            if (apiStatusDot) apiStatusDot.classList.add('active');
            if (apiStatusText) apiStatusText.textContent = 'API Gemini: Conectada';
            return;
        }

        try {
            const resp = await fetch(`${API_BASE_URL}/api/status`);
            const data = await resp.json();
            if (data.has_gemini_key) {
                if (apiStatusDot) apiStatusDot.classList.add('active');
                if (apiStatusText) apiStatusText.textContent = 'API Gemini: Ativa (.env)';
            } else {
                if (apiStatusDot) apiStatusDot.classList.remove('active');
                if (apiStatusText) apiStatusText.textContent = 'API Gemini (Local / Demo)';
            }
        } catch (e) {
            console.warn('Não foi possível verificar status da API:', e);
        }
    }
    checkApiStatus();

    function handleFile(file) {
        if (!file) return;
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
            showToast('Por favor, selecione um arquivo no formato PDF.', 'error');
            return;
        }

        currentSelectedFile = file;
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
        fileNameDisplay.textContent = file.name;
        fileSizeDisplay.textContent = `${sizeMb} MB`;
        fileInfoCard.classList.remove('hidden');
        btnExtract.disabled = false;
        showToast(`Arquivo "${file.name}" carregado.`, 'info');
    }

    if (btnBrowse) {
        btnBrowse.addEventListener('click', (e) => {
            e.stopPropagation();
            pdfInput.click();
        });
    }

    if (dropZone) {
        dropZone.addEventListener('click', () => pdfInput.click());
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-over');
        });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleFile(e.dataTransfer.files[0]);
            }
        });
    }

    if (pdfInput) {
        pdfInput.addEventListener('change', () => {
            if (pdfInput.files && pdfInput.files.length > 0) {
                handleFile(pdfInput.files[0]);
            }
        });
    }

    if (btnRemoveFile) {
        btnRemoveFile.addEventListener('click', () => {
            currentSelectedFile = null;
            pdfInput.value = '';
            fileInfoCard.classList.add('hidden');
            btnExtract.disabled = true;
            showToast('Arquivo removido.', 'info');
        });
    }

    async function loadSamplePdf(samplePath, filename) {
        try {
            showToast(`Carregando exemplo "${filename}"...`, 'info');
            btnExtract.disabled = true;
            btnSpinner.classList.remove('hidden');

            const resp = await fetch(`${API_BASE_URL}${samplePath}`);
            if (!resp.ok) throw new Error(`Falha ao obter ${filename}`);
            const blob = await resp.blob();
            const file = new File([blob], filename, { type: 'application/pdf' });
            handleFile(file);
        } catch (e) {
            console.error(e);
            showToast(`Erro ao carregar arquivo de teste: ${e.message}`, 'error');
        } finally {
            btnSpinner.classList.add('hidden');
        }
    }

    if (btnSampleManutencao) {
        btnSampleManutencao.addEventListener('click', () => {
            loadSamplePdf('/sample_notas/DANFE_084682.pdf', 'DANFE_084682.pdf');
        });
    }

    if (btnSampleInsumos) {
        btnSampleInsumos.addEventListener('click', () => {
            loadSamplePdf('/sample_notas/DANFE_054121.pdf', 'DANFE_054121.pdf');
        });
    }

    if (btnExtract) {
        btnExtract.addEventListener('click', async () => {
            if (!currentSelectedFile) return;

            btnExtract.disabled = true;
            btnExtract.querySelector('.btn-text').classList.add('hidden');
            btnSpinner.classList.remove('hidden');
            launchFeedback.classList.add('hidden');

            const formData = new FormData();
            formData.append('pdf_file', currentSelectedFile);

            const customKey = localStorage.getItem('GEMINI_USER_API_KEY');
            const headers = { 'Authorization': `Bearer ${authToken}` };
            if (customKey) headers['X-Gemini-Key'] = customKey;

            try {
                const response = await fetch(`${API_BASE_URL}/api/extract`, {
                    method: 'POST',
                    headers: headers,
                    body: formData
                });

                if (!response.ok) {
                    if (response.status === 401) {
                        localStorage.removeItem('AUTH_TOKEN');
                        showToast('Sessão expirada. Faça login novamente.', 'error');
                        setTimeout(() => window.location.replace('/login.html'), 1200);
                        return;
                    }
                    let errorMsg = `Erro ${response.status}`;
                    try {
                        const errData = await response.json();
                        errorMsg = errData.error || errorMsg;
                    } catch (_) {}
                    throw new Error(errorMsg);
                }

                const data = await response.json();
                latestExtractedJson = data;

                renderResults(data);
                await executarAnaliseBanco(data);

                showToast('Nota fiscal extraída e analisada com sucesso!', 'success');
                resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

            } catch (error) {
                console.error('Erro na extração:', error);
                showToast(`Erro: ${error.message}`, 'error');
            } finally {
                btnExtract.disabled = false;
                btnExtract.querySelector('.btn-text').classList.remove('hidden');
                btnSpinner.classList.add('hidden');
            }
        });
    }

    function renderResults(data) {
        resultsSection.classList.remove('hidden');

        if (data._metadados && data._metadados.origem) {
            extractionSourceBadge.innerHTML = `<i class="fa-solid fa-microchip"></i> ${data._metadados.origem}`;
        }

        const classif = data['CLASSIFICAÇÃO'] || data['classificacao'] || {};
        const categoria = classif.categoria || 'Não Classificado';
        const termos = classif.termos_detectados || [];

        formattedCategoria.textContent = categoria;
        formattedTermos.innerHTML = '';
        if (termos.length > 0) {
            termos.forEach(t => {
                const badge = document.createElement('span');
                badge.className = 'tag-badge';
                badge.textContent = t;
                formattedTermos.appendChild(badge);
            });
        } else {
            formattedTermos.innerHTML = '<span class="tag-badge">Nenhum termo específico detectado</span>';
        }

        const fornecedor = data['Fornecedor'] || {};
        const emitente = data['Nome do Emitente'] || fornecedor['Razão Social'] || '-';
        const fantasia = data['Nome Fantasia do Emitente'] || fornecedor['Fantasia'] || emitente;
        const cnpjEmit = data['CNPJ do Emitente'] || fornecedor['CNPJ'] || '-';

        formattedEmitente.textContent = emitente;
        formattedFantasia.textContent = fantasia;
        formattedCnpjEmitente.textContent = cnpjEmit;

        const faturado = data['Faturado'] || {};
        const destNome = data['Nome do Destinatário'] || faturado['Nome Completo'] || '-';
        const destDoc = data['CPF/CNPJ do Destinatário'] || data['CNPJ do Destinatário'] || faturado['CPF'] || '-';

        formattedDestinatario.textContent = destNome;
        formattedCpfDestinatario.textContent = destDoc;

        formattedNumeroNf.textContent = data['Número da Nota Fiscal'] || '-';
        formattedDataEmissao.textContent = data['Data de Emissão'] || '-';
        formattedDataVencimento.textContent = data['Data de Vencimento'] || '-';
        formattedValorTotal.textContent = `R$ ${data['Valor Total'] || '0,00'}`;

        const qtdParc = data['Quantidade de Parcelas'] || (data['Parcelas'] && data['Parcelas']['Quantidade']) || 1;
        formattedParcelas.textContent = `${qtdParc} parcela(s)`;

        formattedDescricaoProdutos.textContent = data['Descrição dos Produtos'] || 'Nenhum item listado.';
        jsonCodeDisplay.textContent = JSON.stringify(data, null, 2);
    }

    async function executarAnaliseBanco(dadosNf) {
        try {
            badgeFornecedor.className = 'status-chip chip-loading';
            badgeFornecedor.textContent = 'CONSULTANDO...';
            badgeFaturado.className = 'status-chip chip-loading';
            badgeFaturado.textContent = 'CONSULTANDO...';
            badgeDespesa.className = 'status-chip chip-loading';
            badgeDespesa.textContent = 'CONSULTANDO...';

            const resp = await fetch(`${API_BASE_URL}/api/analise`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dadosNf)
            });

            if (!resp.ok) throw new Error('Falha ao consultar banco');
            const analise = await resp.json();

            analiseFornecedorNome.textContent = analise.fornecedor.razao_social;
            analiseFornecedorCnpj.textContent = analise.fornecedor.cnpj ? `CNPJ: ${analise.fornecedor.cnpj}` : 'CNPJ não informado';
            if (analise.fornecedor.existe) {
                badgeFornecedor.className = 'status-chip chip-found';
                badgeFornecedor.textContent = `EXISTE – ID: ${analise.fornecedor.id}`;
            } else {
                badgeFornecedor.className = 'status-chip chip-not-found';
                badgeFornecedor.textContent = 'NÃO EXISTE';
            }

            analiseFaturadoNome.textContent = analise.faturado.nome;
            analiseFaturadoCpf.textContent = analise.faturado.cpf ? `CPF: ${analise.faturado.cpf}` : 'Documento não informado';
            if (analise.faturado.existe) {
                badgeFaturado.className = 'status-chip chip-found';
                badgeFaturado.textContent = `EXISTE – ID: ${analise.faturado.id}`;
            } else {
                badgeFaturado.className = 'status-chip chip-not-found';
                badgeFaturado.textContent = 'NÃO EXISTE';
            }

            analiseDespesaNome.textContent = analise.despesa.descricao;
            if (analise.despesa.existe) {
                badgeDespesa.className = 'status-chip chip-found';
                badgeDespesa.textContent = `EXISTE – ID: ${analise.despesa.id}`;
            } else {
                badgeDespesa.className = 'status-chip chip-not-found';
                badgeDespesa.textContent = 'NÃO EXISTE';
            }

            const badgeProduto = document.getElementById('badgeProduto');
            const analiseProdutoNome = document.getElementById('analiseProdutoNome');
            const analiseProdutoCategoria = document.getElementById('analiseProdutoCategoria');
            if (badgeProduto && analise.produto) {
                if (analiseProdutoNome) analiseProdutoNome.textContent = analise.produto.descricao;
                if (analiseProdutoCategoria) analiseProdutoCategoria.textContent = `Categoria: ${analise.despesa.descricao || 'Insumo'}`;
                if (analise.produto.existe) {
                    badgeProduto.className = 'status-chip chip-found';
                    badgeProduto.textContent = `EXISTE – ID: ${analise.produto.id}`;
                } else {
                    badgeProduto.className = 'status-chip chip-not-found';
                    badgeProduto.textContent = 'NÃO EXISTE';
                }
            }

        } catch (e) {
            console.error('Erro na análise de banco:', e);
            showToast('Erro ao consultar banco de dados.', 'error');
        }
    }

    if (btnLancarSistema) {
        btnLancarSistema.addEventListener('click', async () => {
            if (!latestExtractedJson) {
                showToast('Nenhum dado de nota fiscal disponível para lançamento.', 'error');
                return;
            }

            btnLancarSistema.disabled = true;
            btnLancarSistema.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Lançando no banco...';

            try {
                const resp = await fetch(`${API_BASE_URL}/api/movimentos/lancar-automatico`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(latestExtractedJson)
                });

                if (!resp.ok) {
                    const err = await resp.json();
                    throw new Error(err.error || 'Falha ao lançar registro');
                }

                const result = await resp.json();

                launchFeedbackText.textContent = result.message || 'REGISTRO FOI LANÇADO COM SUCESSO.';
                launchFeedback.classList.remove('hidden');
                showToast(result.message || 'REGISTRO FOI LANÇADO COM SUCESSO.', 'success');

                await executarAnaliseBanco(latestExtractedJson);

            } catch (err) {
                console.error(err);
                showToast(`Erro ao lançar: ${err.message}`, 'error');
            } finally {
                btnLancarSistema.disabled = false;
                btnLancarSistema.innerHTML = '<i class="fa-solid fa-file-circle-check"></i> LANÇAR NO SISTEMA FINANCEIRO';
            }
        });
    }

    if (tabFormattedBtn && tabJsonBtn) {
        tabFormattedBtn.addEventListener('click', () => {
            tabFormattedBtn.classList.add('active');
            tabJsonBtn.classList.remove('active');
            tabFormatted.classList.add('active');
            tabJson.classList.remove('active');
        });

        tabJsonBtn.addEventListener('click', () => {
            tabJsonBtn.classList.add('active');
            tabFormattedBtn.classList.remove('active');
            tabJson.classList.add('active');
            tabFormatted.classList.remove('active');
        });
    }

    if (btnCopyJson) {
        btnCopyJson.addEventListener('click', async () => {
            if (!latestExtractedJson) return;
            try {
                await navigator.clipboard.writeText(JSON.stringify(latestExtractedJson, null, 2));
                showToast('JSON copiado para a área de transferência!', 'success');
            } catch (err) {
                showToast('Erro ao copiar JSON.', 'error');
            }
        });
    }

    if (btnDownloadJson) {
        btnDownloadJson.addEventListener('click', () => {
            if (!latestExtractedJson) return;
            const rawText = JSON.stringify(latestExtractedJson, null, 2);
            const blob = new Blob([rawText], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const nfNum = (latestExtractedJson['Número da Nota Fiscal'] || 'nota_fiscal').replace(/\./g, '');
            a.download = `extracao_nf_${nfNum}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('Download do JSON iniciado.', 'info');
        });
    }

    const buscaPessoasInput = document.getElementById('buscaPessoasInput');
    const filtroTipoPessoas = document.getElementById('filtroTipoPessoas');
    const filtroStatusPessoas = document.getElementById('filtroStatusPessoas');
    const btnBuscarPessoas = document.getElementById('btnBuscarPessoas');
    const btnTodosPessoas = document.getElementById('btnTodosPessoas');
    const tabelaPessoasBody = document.getElementById('tabelaPessoasBody');

    const btnNovoPessoa = document.getElementById('btnNovoPessoa');
    const modalPessoa = document.getElementById('modalPessoa');
    const btnCloseModalPessoa = document.getElementById('btnCloseModalPessoa');
    const btnCancelPessoa = document.getElementById('btnCancelPessoa');
    const formPessoa = document.getElementById('formPessoa');
    const modalPessoaTitle = document.getElementById('modalPessoaTitle');
    const pessoaIdInput = document.getElementById('pessoaIdInput');
    const pessoaTipoInput = document.getElementById('pessoaTipoInput');
    const pessoaDocInput = document.getElementById('pessoaDocInput');
    const pessoaNomeInput = document.getElementById('pessoaNomeInput');
    const pessoaFantasiaInput = document.getElementById('pessoaFantasiaInput');
    const pessoaEmailInput = document.getElementById('pessoaEmailInput');
    const pessoaTelefoneInput = document.getElementById('pessoaTelefoneInput');

    let pessoasCache = [];
    let pessoasSortAsc = true;

    async function carregarPessoas(query = '', todos = false) {
        const tipo = filtroTipoPessoas.value;
        const status = filtroStatusPessoas.value;
        const params = new URLSearchParams();

        if (todos) params.append('todos', '1');
        if (query) params.append('q', query);
        if (tipo && tipo !== 'TODOS') params.append('tipo', tipo);
        if (status) params.append('status', status);

        try {
            tabelaPessoasBody.innerHTML = `<tr><td colspan="7" class="table-empty-notice"><i class="fa-solid fa-spinner fa-spin"></i><p>Carregando registros...</p></td></tr>`;
            const resp = await fetch(`${API_BASE_URL}/api/pessoas?${params.toString()}`);
            if (!resp.ok) throw new Error('Falha ao buscar pessoas');
            const data = await resp.json();
            pessoasCache = data;
            renderTabelaPessoas(data);
        } catch (e) {
            console.error(e);
            showToast('Erro ao carregar dados de pessoas.', 'error');
        }
    }

    function renderTabelaPessoas(lista) {
        if (!lista || lista.length === 0) {
            tabelaPessoasBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-empty-notice">
                        <i class="fa-solid fa-inbox"></i>
                        <p>Nenhum registro encontrado.</p>
                        <span>Tente buscar por outro termo ou clique em <strong>TODOS</strong>.</span>
                    </td>
                </tr>
            `;
            return;
        }

        tabelaPessoasBody.innerHTML = lista.map(p => {
            const isAtivo = p.status === 'ATIVO';
            const badgeClass = isAtivo ? 'badge-status-ativo' : 'badge-status-inativo';
            const actionBtn = isAtivo
                ? `<button type="button" class="btn-action-delete" onclick="window.excluirPessoa(${p.id})" title="Inativar Cadastro"><i class="fa-solid fa-ban"></i> Excluir</button>`
                : `<button type="button" class="btn-action-reactivate" onclick="window.reativarPessoa(${p.id})" title="Reativar Cadastro"><i class="fa-solid fa-rotate-left"></i> Reativar</button>`;

            return `
                <tr>
                    <td><strong>#${p.id}</strong></td>
                    <td><span class="tag-badge">${p.tipo}</span></td>
                    <td>
                        <strong>${p.razao_social_nome}</strong>
                        ${p.fantasia ? `<br><small class="text-muted">${p.fantasia}</small>` : ''}
                    </td>
                    <td><code>${p.cnpj_cpf || '-'}</code></td>
                    <td>
                        ${p.telefone ? `<i class="fa-solid fa-phone"></i> ${p.telefone}<br>` : ''}
                        ${p.email ? `<i class="fa-solid fa-envelope"></i> ${p.email}` : ''}
                    </td>
                    <td><span class="${badgeClass}">${p.status}</span></td>
                    <td class="action-buttons-cell">
                        <button type="button" class="btn-action-edit" onclick="window.editarPessoa(${p.id})" title="Editar"><i class="fa-solid fa-pen"></i> Editar</button>
                        ${actionBtn}
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (btnBuscarPessoas) {
        btnBuscarPessoas.addEventListener('click', () => carregarPessoas(buscaPessoasInput.value.trim(), false));
    }
    if (buscaPessoasInput) {
        buscaPessoasInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') carregarPessoas(buscaPessoasInput.value.trim(), false);
        });
    }
    if (btnTodosPessoas) {
        btnTodosPessoas.addEventListener('click', () => {
            buscaPessoasInput.value = '';
            carregarPessoas('', true);
        });
    }

    function abrirModalPessoa(pessoa = null) {
        formPessoa.reset();
        if (pessoa) {
            modalPessoaTitle.innerHTML = '<i class="fa-solid fa-user-pen"></i> Editar Pessoa';
            pessoaIdInput.value = pessoa.id;
            pessoaTipoInput.value = pessoa.tipo;
            pessoaNomeInput.value = pessoa.razao_social_nome;
            pessoaFantasiaInput.value = pessoa.fantasia || '';
            pessoaDocInput.value = pessoa.cnpj_cpf || '';
            pessoaEmailInput.value = pessoa.email || '';
            pessoaTelefoneInput.value = pessoa.telefone || '';
        } else {
            modalPessoaTitle.innerHTML = '<i class="fa-solid fa-user-plus"></i> Inserir Nova Pessoa';
            pessoaIdInput.value = '';
        }
        modalPessoa.classList.remove('hidden');
    }

    if (btnNovoPessoa) btnNovoPessoa.addEventListener('click', () => abrirModalPessoa());
    if (btnCloseModalPessoa) btnCloseModalPessoa.addEventListener('click', () => modalPessoa.classList.add('hidden'));
    if (btnCancelPessoa) btnCancelPessoa.addEventListener('click', () => modalPessoa.classList.add('hidden'));

    if (formPessoa) {
        formPessoa.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = pessoaIdInput.value;
            const payload = {
                tipo: pessoaTipoInput.value,
                razao_social_nome: pessoaNomeInput.value.trim(),
                fantasia: pessoaFantasiaInput.value.trim(),
                cnpj_cpf: pessoaDocInput.value.trim(),
                email: pessoaEmailInput.value.trim(),
                telefone: pessoaTelefoneInput.value.trim()
            };

            const url = id ? `${API_BASE_URL}/api/pessoas/${id}` : `${API_BASE_URL}/api/pessoas`;
            const method = id ? 'PUT' : 'POST';

            try {
                const resp = await fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!resp.ok) throw new Error('Falha ao salvar pessoa');
                showToast(id ? 'Pessoa atualizada com sucesso!' : 'Pessoa cadastrada com sucesso!', 'success');
                modalPessoa.classList.add('hidden');
                carregarPessoas('', true);
            } catch (err) {
                showToast(`Erro: ${err.message}`, 'error');
            }
        });
    }

    window.editarPessoa = (id) => {
        const pessoa = pessoasCache.find(p => p.id === id);
        if (pessoa) abrirModalPessoa(pessoa);
    };

    window.excluirPessoa = async (id) => {
        if (!confirm('Deseja realmente inativar este cadastro?')) return;
        try {
            const resp = await fetch(`${API_BASE_URL}/api/pessoas/${id}`, { method: 'DELETE' });
            if (!resp.ok) throw new Error('Falha ao inativar');
            showToast('Cadastro inativado com sucesso!', 'success');
            carregarPessoas(buscaPessoasInput.value.trim(), true);
        } catch (e) {
            showToast(e.message, 'error');
        }
    };

    window.reativarPessoa = async (id) => {
        try {
            const resp = await fetch(`${API_BASE_URL}/api/pessoas/${id}/reativar`, { method: 'PATCH' });
            if (!resp.ok) throw new Error('Falha ao reativar');
            showToast('Cadastro reativado com sucesso!', 'success');
            carregarPessoas(buscaPessoasInput.value.trim(), true);
        } catch (e) {
            showToast(e.message, 'error');
        }
    };

    const buscaClassifInput = document.getElementById('buscaClassifInput');
    const filtroTipoClassif = document.getElementById('filtroTipoClassif');
    const filtroStatusClassif = document.getElementById('filtroStatusClassif');
    const btnBuscarClassif = document.getElementById('btnBuscarClassif');
    const btnTodosClassif = document.getElementById('btnTodosClassif');
    const tabelaClassifBody = document.getElementById('tabelaClassifBody');

    const btnNovoClassificacao = document.getElementById('btnNovoClassificacao');
    const modalClassif = document.getElementById('modalClassif');
    const btnCloseModalClassif = document.getElementById('btnCloseModalClassif');
    const btnCancelClassif = document.getElementById('btnCancelClassif');
    const formClassif = document.getElementById('formClassif');
    const modalClassifTitle = document.getElementById('modalClassifTitle');
    const classifIdInput = document.getElementById('classifIdInput');
    const classifTipoInput = document.getElementById('classifTipoInput');
    const classifDescInput = document.getElementById('classifDescInput');

    let classifCache = [];

    async function carregarClassificacoes(query = '', todos = false) {
        const tipo = filtroTipoClassif.value;
        const status = filtroStatusClassif.value;
        const params = new URLSearchParams();

        if (todos) params.append('todos', '1');
        if (query) params.append('q', query);
        if (tipo && tipo !== 'TODOS') params.append('tipo', tipo);
        if (status) params.append('status', status);

        try {
            tabelaClassifBody.innerHTML = `<tr><td colspan="5" class="table-empty-notice"><i class="fa-solid fa-spinner fa-spin"></i><p>Carregando...</p></td></tr>`;
            const resp = await fetch(`${API_BASE_URL}/api/classificacoes?${params.toString()}`);
            if (!resp.ok) throw new Error('Falha ao buscar classificações');
            const data = await resp.json();
            classifCache = data;
            renderTabelaClassif(data);
        } catch (e) {
            console.error(e);
            showToast('Erro ao carregar classificações.', 'error');
        }
    }

    function renderTabelaClassif(lista) {
        if (!lista || lista.length === 0) {
            tabelaClassifBody.innerHTML = `
                <tr>
                    <td colspan="5" class="table-empty-notice">
                        <i class="fa-solid fa-inbox"></i>
                        <p>Nenhuma classificação encontrada.</p>
                        <span>Clique em <strong>TODOS</strong> para listar.</span>
                    </td>
                </tr>
            `;
            return;
        }

        tabelaClassifBody.innerHTML = lista.map(c => {
            const isAtivo = c.status === 'ATIVO';
            const badgeClass = isAtivo ? 'badge-status-ativo' : 'badge-status-inativo';
            const actionBtn = isAtivo
                ? `<button type="button" class="btn-action-delete" onclick="window.excluirClassif(${c.id})"><i class="fa-solid fa-ban"></i> Excluir</button>`
                : `<button type="button" class="btn-action-reactivate" onclick="window.reativarClassif(${c.id})"><i class="fa-solid fa-rotate-left"></i> Reativar</button>`;

            return `
                <tr>
                    <td><strong>#${c.id}</strong></td>
                    <td><span class="tag-badge">${c.tipo}</span></td>
                    <td><strong>${c.descricao}</strong></td>
                    <td><span class="${badgeClass}">${c.status}</span></td>
                    <td class="action-buttons-cell">
                        <button type="button" class="btn-action-edit" onclick="window.editarClassif(${c.id})"><i class="fa-solid fa-pen"></i> Editar</button>
                        ${actionBtn}
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (btnBuscarClassif) btnBuscarClassif.addEventListener('click', () => carregarClassificacoes(buscaClassifInput.value.trim(), false));
    if (btnTodosClassif) btnTodosClassif.addEventListener('click', () => {
        buscaClassifInput.value = '';
        carregarClassificacoes('', true);
    });

    function abrirModalClassif(classif = null) {
        formClassif.reset();
        if (classif) {
            modalClassifTitle.innerHTML = '<i class="fa-solid fa-tag"></i> Editar Classificação';
            classifIdInput.value = classif.id;
            classifTipoInput.value = classif.tipo;
            classifDescInput.value = classif.descricao;
        } else {
            modalClassifTitle.innerHTML = '<i class="fa-solid fa-tag"></i> Inserir Nova Classificação';
            classifIdInput.value = '';
        }
        modalClassif.classList.remove('hidden');
    }

    if (btnNovoClassificacao) btnNovoClassificacao.addEventListener('click', () => abrirModalClassif());
    if (btnCloseModalClassif) btnCloseModalClassif.addEventListener('click', () => modalClassif.classList.add('hidden'));
    if (btnCancelClassif) btnCancelClassif.addEventListener('click', () => modalClassif.classList.add('hidden'));

    if (formClassif) {
        formClassif.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = classifIdInput.value;
            const payload = {
                tipo: classifTipoInput.value,
                descricao: classifDescInput.value.trim()
            };

            const url = id ? `${API_BASE_URL}/api/classificacoes/${id}` : `${API_BASE_URL}/api/classificacoes`;
            const method = id ? 'PUT' : 'POST';

            try {
                const resp = await fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!resp.ok) throw new Error('Falha ao salvar classificação');
                showToast('Classificação salva com sucesso!', 'success');
                modalClassif.classList.add('hidden');
                carregarClassificacoes('', true);
            } catch (err) {
                showToast(`Erro: ${err.message}`, 'error');
            }
        });
    }

    window.editarClassif = (id) => {
        const item = classifCache.find(c => c.id === id);
        if (item) abrirModalClassif(item);
    };

    window.excluirClassif = async (id) => {
        if (!confirm('Deseja inativar esta classificação?')) return;
        try {
            await fetch(`${API_BASE_URL}/api/classificacoes/${id}`, { method: 'DELETE' });
            showToast('Classificação inativada!', 'success');
            carregarClassificacoes(buscaClassifInput.value.trim(), true);
        } catch (e) {
            showToast('Erro ao inativar', 'error');
        }
    };

    window.reativarClassif = async (id) => {
        try {
            await fetch(`${API_BASE_URL}/api/classificacoes/${id}/reativar`, { method: 'PATCH' });
            showToast('Classificação reativada!', 'success');
            carregarClassificacoes(buscaClassifInput.value.trim(), true);
        } catch (e) {
            showToast('Erro ao reativar', 'error');
        }
    };

    const buscaProdutosInput = document.getElementById('buscaProdutosInput');
    const filtroStatusProdutos = document.getElementById('filtroStatusProdutos');
    const btnBuscarProdutos = document.getElementById('btnBuscarProdutos');
    const btnTodosProdutos = document.getElementById('btnTodosProdutos');
    const tabelaProdutosBody = document.getElementById('tabelaProdutosBody');

    const btnNovoProduto = document.getElementById('btnNovoProduto');
    const modalProduto = document.getElementById('modalProduto');
    const btnCloseModalProduto = document.getElementById('btnCloseModalProduto');
    const btnCancelProduto = document.getElementById('btnCancelProduto');
    const formProduto = document.getElementById('formProduto');
    const modalProdutoTitle = document.getElementById('modalProdutoTitle');
    const produtoIdInput = document.getElementById('produtoIdInput');
    const produtoDescInput = document.getElementById('produtoDescInput');
    const produtoCatInput = document.getElementById('produtoCatInput');
    const produtoUnidadeInput = document.getElementById('produtoUnidadeInput');
    const produtoValorInput = document.getElementById('produtoValorInput');

    let produtosCache = [];

    async function carregarProdutos(query = '', todos = false) {
        const status = filtroStatusProdutos ? filtroStatusProdutos.value : 'ATIVO';
        const params = new URLSearchParams();

        if (todos) params.append('todos', '1');
        if (query) params.append('q', query);
        if (status) params.append('status', status);

        try {
            tabelaProdutosBody.innerHTML = `<tr><td colspan="7" class="table-empty-notice"><i class="fa-solid fa-spinner fa-spin"></i><p>Carregando produtos...</p></td></tr>`;
            const resp = await fetch(`${API_BASE_URL}/api/produtos?${params.toString()}`);
            if (!resp.ok) throw new Error('Falha ao buscar produtos');
            const data = await resp.json();
            produtosCache = data;
            renderTabelaProdutos(data);
        } catch (e) {
            console.error(e);
            showToast('Erro ao carregar produtos.', 'error');
        }
    }

    function renderTabelaProdutos(lista) {
        if (!lista || lista.length === 0) {
            tabelaProdutosBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-empty-notice">
                        <i class="fa-solid fa-boxes-stacked"></i>
                        <p>Nenhum produto ou insumo encontrado.</p>
                        <span>Clique em <strong>TODOS</strong> ou pesquise acima.</span>
                    </td>
                </tr>
            `;
            return;
        }

        tabelaProdutosBody.innerHTML = lista.map(p => {
            const isAtivo = p.status === 'ATIVO';
            const badgeClass = isAtivo ? 'badge-status-ativo' : 'badge-status-inativo';
            const actionBtn = isAtivo
                ? `<button type="button" class="btn-action-delete" onclick="window.excluirProduto(${p.id})"><i class="fa-solid fa-ban"></i> Excluir</button>`
                : `<button type="button" class="btn-action-reactivate" onclick="window.reativarProduto(${p.id})"><i class="fa-solid fa-rotate-left"></i> Reativar</button>`;
            const valFmt = parseFloat(p.valor_unitario || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

            return `
                <tr>
                    <td><strong>#${p.id}</strong></td>
                    <td><strong>${p.descricao}</strong></td>
                    <td><span class="tag-badge">${p.categoria || 'Geral'}</span></td>
                    <td><code>${p.unidade || 'UN'}</code></td>
                    <td><strong class="valor-total">${valFmt}</strong></td>
                    <td><span class="${badgeClass}">${p.status}</span></td>
                    <td class="action-buttons-cell">
                        <button type="button" class="btn-action-edit" onclick="window.editarProduto(${p.id})"><i class="fa-solid fa-pen"></i> Editar</button>
                        ${actionBtn}
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (btnBuscarProdutos) btnBuscarProdutos.addEventListener('click', () => carregarProdutos(buscaProdutosInput.value.trim(), false));
    if (buscaProdutosInput) {
        buscaProdutosInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') carregarProdutos(buscaProdutosInput.value.trim(), false);
        });
    }
    if (btnTodosProdutos) {
        btnTodosProdutos.addEventListener('click', () => {
            buscaProdutosInput.value = '';
            carregarProdutos('', true);
        });
    }

    function abrirModalProduto(produto = null) {
        formProduto.reset();
        if (produto) {
            modalProdutoTitle.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Produto / Insumo';
            produtoIdInput.value = produto.id;
            produtoDescInput.value = produto.descricao;
            produtoCatInput.value = produto.categoria || '';
            produtoUnidadeInput.value = produto.unidade || 'UN';
            produtoValorInput.value = produto.valor_unitario || '0.00';
        } else {
            modalProdutoTitle.innerHTML = '<i class="fa-solid fa-plus"></i> Inserir Novo Produto / Insumo';
            produtoIdInput.value = '';
            produtoUnidadeInput.value = 'UN';
            produtoValorInput.value = '0.00';
        }
        modalProduto.classList.remove('hidden');
    }

    if (btnNovoProduto) btnNovoProduto.addEventListener('click', () => abrirModalProduto());
    if (btnCloseModalProduto) btnCloseModalProduto.addEventListener('click', () => modalProduto.classList.add('hidden'));
    if (btnCancelProduto) btnCancelProduto.addEventListener('click', () => modalProduto.classList.add('hidden'));

    if (formProduto) {
        formProduto.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = produtoIdInput.value;
            const payload = {
                descricao: produtoDescInput.value.trim(),
                categoria: produtoCatInput.value.trim(),
                unidade: produtoUnidadeInput.value.trim(),
                valor_unitario: parseFloat(produtoValorInput.value || 0)
            };

            const url = id ? `${API_BASE_URL}/api/produtos/${id}` : `${API_BASE_URL}/api/produtos`;
            const method = id ? 'PUT' : 'POST';

            try {
                const resp = await fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!resp.ok) throw new Error('Falha ao salvar produto');
                showToast(id ? 'Produto atualizado!' : 'Produto cadastrado!', 'success');
                modalProduto.classList.add('hidden');
                carregarProdutos('', true);
            } catch (err) {
                showToast(`Erro: ${err.message}`, 'error');
            }
        });
    }

    window.editarProduto = (id) => {
        const prod = produtosCache.find(p => p.id === id);
        if (prod) abrirModalProduto(prod);
    };

    window.excluirProduto = async (id) => {
        if (!confirm('Deseja inativar este produto?')) return;
        try {
            await fetch(`${API_BASE_URL}/api/produtos/${id}`, { method: 'DELETE' });
            showToast('Produto inativado com sucesso!', 'success');
            carregarProdutos(buscaProdutosInput.value.trim(), true);
        } catch (e) {
            showToast('Erro ao inativar', 'error');
        }
    };

    window.reativarProduto = async (id) => {
        try {
            await fetch(`${API_BASE_URL}/api/produtos/${id}/reativar`, { method: 'PATCH' });
            showToast('Produto reativado com sucesso!', 'success');
            carregarProdutos(buscaProdutosInput.value.trim(), true);
        } catch (e) {
            showToast('Erro ao reativar', 'error');
        }
    };

    const buscaContasInput = document.getElementById('buscaContasInput');
    const filtroTipoContas = document.getElementById('filtroTipoContas');
    const filtroStatusContas = document.getElementById('filtroStatusContas');
    const btnBuscarContas = document.getElementById('btnBuscarContas');
    const btnTodosContas = document.getElementById('btnTodosContas');
    const tabelaContasBody = document.getElementById('tabelaContasBody');

    const btnNovoConta = document.getElementById('btnNovoConta');
    const modalConta = document.getElementById('modalConta');
    const btnCloseModalConta = document.getElementById('btnCloseModalConta');
    const btnCancelConta = document.getElementById('btnCancelConta');
    const formConta = document.getElementById('formConta');
    const contaTipoInput = document.getElementById('contaTipoInput');
    const contaNumDocInput = document.getElementById('contaNumDocInput');
    const contaPessoaSelect = document.getElementById('contaPessoaSelect');
    const contaClassifSelect = document.getElementById('contaClassifSelect');
    const contaValorInput = document.getElementById('contaValorInput');
    const contaDataEmissaoInput = document.getElementById('contaDataEmissaoInput');
    const contaQtdParcelasSelect = document.getElementById('contaQtdParcelasSelect');
    const contaDescInput = document.getElementById('contaDescInput');

    const modalDetalhesConta = document.getElementById('modalDetalhesConta');
    const btnCloseModalDetalhes = document.getElementById('btnCloseModalDetalhes');
    const btnFecharDetalhes = document.getElementById('btnFecharDetalhes');
    const detalhesContaBody = document.getElementById('detalhesContaBody');

    async function carregarContas(query = '', todos = false) {
        const tipo = filtroTipoContas.value;
        const status = filtroStatusContas.value;
        const params = new URLSearchParams();

        if (todos) params.append('todos', '1');
        if (query) params.append('q', query);
        if (tipo && tipo !== 'TODOS') params.append('tipo', tipo);
        if (status) params.append('status', status);

        try {
            tabelaContasBody.innerHTML = `<tr><td colspan="9" class="table-empty-notice"><i class="fa-solid fa-spinner fa-spin"></i><p>Carregando contas...</p></td></tr>`;
            const resp = await fetch(`${API_BASE_URL}/api/contas?${params.toString()}`);
            if (!resp.ok) throw new Error('Falha ao buscar contas');
            const data = await resp.json();
            renderTabelaContas(data);
        } catch (e) {
            console.error(e);
            showToast('Erro ao carregar contas.', 'error');
        }
    }

    function renderTabelaContas(lista) {
        if (!lista || lista.length === 0) {
            tabelaContasBody.innerHTML = `
                <tr>
                    <td colspan="9" class="table-empty-notice">
                        <i class="fa-solid fa-inbox"></i>
                        <p>Nenhuma conta financeira carregada.</p>
                        <span>Utilize a busca acima ou clique em <strong>TODOS</strong> para consultar.</span>
                    </td>
                </tr>
            `;
            return;
        }

        tabelaContasBody.innerHTML = lista.map(c => {
            const isAtivo = c.status === 'ATIVO';
            const badgeClass = isAtivo ? 'badge-status-ativo' : 'badge-status-inativo';
            const valorFmt = parseFloat(c.valor_total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const pessoaNome = c.fornecedor_nome || c.faturado_nome || 'Não vinculado';

            const actionBtn = isAtivo
                ? `<button type="button" class="btn-action-delete" onclick="window.excluirConta(${c.id})"><i class="fa-solid fa-ban"></i> Excluir</button>`
                : `<button type="button" class="btn-action-reactivate" onclick="window.reativarConta(${c.id})"><i class="fa-solid fa-rotate-left"></i> Reativar</button>`;

            return `
                <tr>
                    <td><strong>#${c.id}</strong></td>
                    <td><span class="tag-badge">${c.tipo === 'APAGAR' ? 'A PAGAR' : 'A RECEBER'}</span></td>
                    <td><strong>${c.numero_documento || 'S/N'}</strong></td>
                    <td>${pessoaNome}</td>
                    <td><strong class="valor-total">${valorFmt}</strong></td>
                    <td><span class="tag-badge">${c.qtd_parcelas || 1} parc.</span></td>
                    <td>${c.proximo_vencimento || '-'}</td>
                    <td><span class="${badgeClass}">${c.status}</span></td>
                    <td class="action-buttons-cell">
                        <button type="button" class="btn-action-view" onclick="window.verDetalhesConta(${c.id})"><i class="fa-solid fa-eye"></i> Detalhes</button>
                        ${actionBtn}
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (btnBuscarContas) btnBuscarContas.addEventListener('click', () => carregarContas(buscaContasInput.value.trim(), false));
    if (btnTodosContas) btnTodosContas.addEventListener('click', () => {
        buscaContasInput.value = '';
        carregarContas('', true);
    });

    async function abrirModalConta() {
        formConta.reset();
        const hoje = new Date().toISOString().split('T')[0];
        contaDataEmissaoInput.value = hoje;

        contaPessoaSelect.innerHTML = '<option value="">Carregando pessoas...</option>';
        contaClassifSelect.innerHTML = '<option value="">Carregando categorias...</option>';

        modalConta.classList.remove('hidden');

        try {
            const [respPessoas, respClassif] = await Promise.all([
                fetch(`${API_BASE_URL}/api/pessoas?todos=1&status=ATIVO`),
                fetch(`${API_BASE_URL}/api/classificacoes?todos=1&status=ATIVO`)
            ]);

            const pessoas = await respPessoas.json();
            const classifs = await respClassif.json();

            contaPessoaSelect.innerHTML = pessoas.length
                ? pessoas.map(p => `<option value="${p.id}">${p.razao_social_nome} (${p.tipo})</option>`).join('')
                : '<option value="">Nenhuma pessoa cadastrada</option>';

            contaClassifSelect.innerHTML = classifs.length
                ? classifs.map(c => `<option value="${c.id}">${c.descricao} (${c.tipo})</option>`).join('')
                : '<option value="">Nenhuma classificação cadastrada</option>';
        } catch (e) {
            console.error(e);
            showToast('Erro ao carregar listas para formulário de conta.', 'error');
        }
    }

    if (btnNovoConta) btnNovoConta.addEventListener('click', abrirModalConta);
    if (btnCloseModalConta) btnCloseModalConta.addEventListener('click', () => modalConta.classList.add('hidden'));
    if (btnCancelConta) btnCancelConta.addEventListener('click', () => modalConta.classList.add('hidden'));

    if (formConta) {
        formConta.addEventListener('submit', async (e) => {
            e.preventDefault();
            const tipo = contaTipoInput.value;
            const valorTotal = parseFloat(contaValorInput.value);
            const qtdParcelas = parseInt(contaQtdParcelasSelect.value, 10);
            const dataEmissao = contaDataEmissaoInput.value;
            const pessoaId = parseInt(contaPessoaSelect.value, 10);
            const classifId = parseInt(contaClassifSelect.value, 10);

            const parcelas = [];
            const valorParcela = valorTotal / qtdParcelas;
            const emissaoDate = dataEmissao ? new Date(dataEmissao + 'T00:00:00') : new Date();

            for (let i = 1; i <= qtdParcelas; i++) {
                const vencDate = new Date(emissaoDate);
                vencDate.setMonth(vencDate.getMonth() + i);
                const vencStr = vencDate.toLocaleDateString('pt-BR');
                parcelas.push({
                    numero_parcela: i,
                    data_vencimento: vencStr,
                    valor: valorParcela
                });
            }

            const payload = {
                tipo: tipo,
                numero_documento: contaNumDocInput.value.trim(),
                descricao: contaDescInput.value.trim() || `Lançamento ${tipo}`,
                data_emissao: dataEmissao ? new Date(dataEmissao + 'T00:00:00').toLocaleDateString('pt-BR') : '',
                valor_total: valorTotal,
                pessoa_fornecedor_id: tipo === 'APAGAR' ? pessoaId : null,
                pessoa_faturado_id: tipo === 'ARECEBER' ? pessoaId : null,
                classificacoes: [{ classificacao_id: classifId, valor: valorTotal }],
                parcelas: parcelas
            };

            try {
                const resp = await fetch(`${API_BASE_URL}/api/contas`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!resp.ok) throw new Error('Falha ao registrar conta');
                showToast('Conta registrada com sucesso!', 'success');
                modalConta.classList.add('hidden');
                carregarContas('', true);
            } catch (err) {
                showToast(`Erro: ${err.message}`, 'error');
            }
        });
    }

    window.verDetalhesConta = async (id) => {
        try {
            detalhesContaBody.innerHTML = '<p><i class="fa-solid fa-spinner fa-spin"></i> Carregando detalhes...</p>';
            modalDetalhesConta.classList.remove('hidden');

            const resp = await fetch(`${API_BASE_URL}/api/contas/${id}`);
            if (!resp.ok) throw new Error('Falha ao obter detalhes');
            const conta = await resp.json();

            const valorFmt = parseFloat(conta.valor_total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const parcelasHtml = (conta.parcelas || []).map(p => `
                <tr>
                    <td><strong>${p.identificacao}</strong></td>
                    <td>${p.data_vencimento}</td>
                    <td><strong>${parseFloat(p.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></td>
                    <td><span class="tag-badge">${p.status_pagamento}</span></td>
                </tr>
            `).join('');

            const classifsHtml = (conta.classificacoes || []).map(c => `
                <span class="tag-badge"><i class="fa-solid fa-tag"></i> ${c.descricao} (${c.classificacao_tipo})</span>
            `).join(' ');

            detalhesContaBody.innerHTML = `
                <div style="margin-bottom: 1.5rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                        <h4 style="font-size: 1.2rem; color: var(--text-primary); font-weight: 700;">
                            ${conta.tipo === 'APAGAR' ? 'Conta a Pagar' : 'Conta a Receber'} - Doc: ${conta.numero_documento}
                        </h4>
                        <span class="tag-badge" style="font-size: 0.9rem;">${valorFmt}</span>
                    </div>
                    <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">
                        <strong>Pessoa:</strong> ${conta.fornecedor_nome || conta.faturado_nome || 'N/A'}
                    </p>
                    <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">
                        <strong>Histórico:</strong> ${conta.descricao || 'Sem descrição'}
                    </p>
                    <div style="margin-top: 0.75rem;">
                        <strong>Classificações:</strong> ${classifsHtml || 'Nenhuma'}
                    </div>
                </div>

                <h5 style="margin-bottom: 0.75rem; color: var(--text-primary); font-weight: 700;">
                    <i class="fa-solid fa-calendar-days"></i> Parcelas do Movimento (${(conta.parcelas || []).length})
                </h5>
                <table class="data-table" style="font-size: 0.85rem;">
                    <thead>
                        <tr>
                            <th>Parcela</th>
                            <th>Vencimento</th>
                            <th>Valor</th>
                            <th>Status Pagamento</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${parcelasHtml}
                    </tbody>
                </table>
            `;
        } catch (e) {
            detalhesContaBody.innerHTML = `<p style="color: red;">Erro ao carregar detalhes: ${e.message}</p>`;
        }
    };

    if (btnCloseModalDetalhes) btnCloseModalDetalhes.addEventListener('click', () => modalDetalhesConta.classList.add('hidden'));
    if (btnFecharDetalhes) btnFecharDetalhes.addEventListener('click', () => modalDetalhesConta.classList.add('hidden'));

    window.excluirConta = async (id) => {
        if (!confirm('Deseja realmente inativar esta conta e suas parcelas?')) return;
        try {
            await fetch(`${API_BASE_URL}/api/contas/${id}`, { method: 'DELETE' });
            showToast('Conta inativada com sucesso!', 'success');
            carregarContas(buscaContasInput.value.trim(), true);
        } catch (e) {
            showToast('Erro ao inativar conta', 'error');
        }
    };

    window.reativarConta = async (id) => {
        try {
            await fetch(`${API_BASE_URL}/api/contas/${id}/reativar`, { method: 'PATCH' });
            showToast('Conta reativada com sucesso!', 'success');
            carregarContas(buscaContasInput.value.trim(), true);
        } catch (e) {
            showToast('Erro ao reativar conta', 'error');
        }
    };

    document.querySelectorAll('.data-table th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const table = th.closest('table');
            const tbody = table.querySelector('tbody');
            const rows = Array.from(tbody.querySelectorAll('tr')).filter(r => !r.querySelector('.table-empty-notice'));
            if (rows.length === 0) return;

            const colIndex = Array.from(th.parentNode.children).indexOf(th);
            const isAsc = !th.classList.contains('asc');

            table.querySelectorAll('th').forEach(header => {
                header.classList.remove('asc', 'desc');
                const icon = header.querySelector('i');
                if (icon) icon.className = 'fa-solid fa-sort';
            });

            th.classList.add(isAsc ? 'asc' : 'desc');
            const thIcon = th.querySelector('i');
            if (thIcon) thIcon.className = isAsc ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down';

            rows.sort((rowA, rowB) => {
                const cellA = rowA.children[colIndex].textContent.trim();
                const cellB = rowB.children[colIndex].textContent.trim();
                return isAsc ? cellA.localeCompare(cellB, undefined, { numeric: true }) : cellB.localeCompare(cellA, undefined, { numeric: true });
            });

            rows.forEach(r => tbody.appendChild(r));
        });
    });

    if (btnConfigModal) btnConfigModal.addEventListener('click', () => apiModal.classList.remove('hidden'));
    function fecharModalApi() { apiModal.classList.add('hidden'); }
    if (btnCloseModal) btnCloseModal.addEventListener('click', fecharModalApi);
    if (btnCancelKey) btnCancelKey.addEventListener('click', fecharModalApi);

    if (apiModal) {
        apiModal.addEventListener('click', (e) => {
            if (e.target === apiModal) fecharModalApi();
        });
    }

    if (btnToggleKey) {
        btnToggleKey.addEventListener('click', () => {
            if (apiKeyInput.type === 'password') {
                apiKeyInput.type = 'text';
                btnToggleKey.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
            } else {
                apiKeyInput.type = 'password';
                btnToggleKey.innerHTML = '<i class="fa-regular fa-eye"></i>';
            }
        });
    }

    if (btnSaveKey) {
        btnSaveKey.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (key) {
                localStorage.setItem('GEMINI_USER_API_KEY', key);
                apiStatusDot.classList.add('active');
                apiStatusText.textContent = 'API Gemini: Conectada';
                showToast('Chave de API salva com sucesso!', 'success');
            } else {
                localStorage.removeItem('GEMINI_USER_API_KEY');
                checkApiStatus();
                showToast('Chave removida. Usando modo padrão.', 'info');
            }
            fecharModalApi();
        });
    }

    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        let icon = 'fa-circle-info';
        if (type === 'success') icon = 'fa-circle-check';
        if (type === 'error') icon = 'fa-circle-exclamation';

        toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    let ragModoAtual = 'simples';
    let ragUltimaRespostaTexto = '';
    let ragUltimasNotas = [];
    const ragHistoricoSessao = [];

    const btnModoSimples = document.getElementById('btnModoSimples');
    const btnModoSemantico = document.getElementById('btnModoSemantico');
    const btnModoComparar = document.getElementById('btnModoComparar');
    const ragModeHint = document.getElementById('ragModeHint');
    const formRagConsulta = document.getElementById('formRagConsulta');
    const ragPerguntaInput = document.getElementById('ragPerguntaInput');
    const btnRagLimpar = document.getElementById('btnRagLimpar');
    const btnRagBuscar = document.getElementById('btnRagBuscar');
    const ragSubmitIcon = document.getElementById('ragSubmitIcon');
    const ragSubmitText = document.getElementById('ragSubmitText');
    const ragLoadingCard = document.getElementById('ragLoadingCard');
    const ragResultCard = document.getElementById('ragResultCard');
    const ragCompareCard = document.getElementById('ragCompareCard');
    const ragResultModeBadge = document.getElementById('ragResultModeBadge');
    const ragResultCountBadge = document.getElementById('ragResultCountBadge');
    const ragMetricCount = document.getElementById('ragMetricCount');
    const ragMetricTotal = document.getElementById('ragMetricTotal');
    const ragMetricSpeed = document.getElementById('ragMetricSpeed');
    const ragResponseMeta = document.getElementById('ragResponseMeta');
    const ragResponseBody = document.getElementById('ragResponseBody');
    const ragAuditTokens = document.getElementById('ragAuditTokens');
    const ragAuditThreshold = document.getElementById('ragAuditThreshold');
    const ragAuditEmbeddings = document.getElementById('ragAuditEmbeddings');
    const btnRagCopiar = document.getElementById('btnRagCopiar');
    const btnRagExportCsv = document.getElementById('btnRagExportCsv');
    const ragEmptyState = document.getElementById('ragEmptyState');
    const ragTableShell = document.getElementById('ragTableShell');
    const btnRagAlternarModo = document.getElementById('btnRagAlternarModo');
    const btnRagTestarExemplo = document.getElementById('btnRagTestarExemplo');
    const ragResultsTbody = document.getElementById('ragResultsTbody');
    const ragColSimHeader = document.getElementById('ragColSimHeader');
    const ragBaseStatusText = document.getElementById('ragBaseStatusText');
    const btnRagReindexar = document.getElementById('btnRagReindexar');
    const ragReindexIcon = document.getElementById('ragReindexIcon');
    const ragHistoryList = document.getElementById('ragHistoryList');

    function escapeHtmlRag(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatRagAnswerHtml(text) {
        const escaped = escapeHtmlRag(text);
        return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    }

    function formatBrlRag(value) {
        return parseFloat(value || 0).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });
    }

    function atualizarBotaoLimparRag() {
        if (!btnRagLimpar || !ragPerguntaInput) return;
        btnRagLimpar.classList.toggle('hidden', !ragPerguntaInput.value.trim());
    }

    if (ragPerguntaInput) {
        ragPerguntaInput.addEventListener('input', atualizarBotaoLimparRag);
    }

    if (btnRagLimpar && ragPerguntaInput) {
        btnRagLimpar.addEventListener('click', () => {
            ragPerguntaInput.value = '';
            atualizarBotaoLimparRag();
            ragPerguntaInput.focus();
        });
    }

    function atualizarModoRag(novoModo) {
        if (novoModo !== 'simples' && novoModo !== 'semantico' && novoModo !== 'comparar') {
            novoModo = 'simples';
        }
        ragModoAtual = novoModo;
        const isSim = ragModoAtual === 'simples';
        const isSem = ragModoAtual === 'semantico';
        const isCmp = ragModoAtual === 'comparar';

        if (btnModoSimples) {
            btnModoSimples.classList.toggle('active', isSim);
            btnModoSimples.setAttribute('aria-selected', String(isSim));
        }
        if (btnModoSemantico) {
            btnModoSemantico.classList.toggle('active', isSem);
            btnModoSemantico.setAttribute('aria-selected', String(isSem));
        }
        if (btnModoComparar) {
            btnModoComparar.classList.toggle('active', isCmp);
            btnModoComparar.setAttribute('aria-selected', String(isCmp));
        }
        if (ragModeHint) {
            if (isCmp) {
                ragModeHint.innerHTML = '<i class="fa-solid fa-code-compare"></i><span>Executa RAG Simples e RAG Semântico lado a lado para auditoria</span>';
            } else if (isSem) {
                ragModeHint.innerHTML = '<i class="fa-solid fa-sparkles"></i><span>Embeddings vetoriais + similaridade de cosseno (com filtro anti-ruído)</span>';
            } else {
                ragModeHint.innerHTML = '<i class="fa-solid fa-circle-info"></i><span>Palavras-chave, filtros de ano e rankings diretos no banco</span>';
            }
        }
        if (ragPerguntaInput) {
            ragPerguntaInput.classList.toggle('mode-semantico', isSem);
        }
        if (btnRagBuscar) {
            btnRagBuscar.classList.toggle('mode-simples', isSim);
            btnRagBuscar.classList.toggle('mode-semantico', isSem);
            btnRagBuscar.classList.toggle('mode-comparar', isCmp);
        }
        if (ragSubmitIcon) {
            ragSubmitIcon.className = isCmp
                ? 'fa-solid fa-code-compare'
                : (isSem ? 'fa-solid fa-brain' : 'fa-solid fa-magnifying-glass');
        }
        if (ragSubmitText) {
            ragSubmitText.textContent = isCmp
                ? 'Comparar Modos'
                : (isSem ? 'Busca Semântica' : 'Busca Simples');
        }
    }

    if (btnModoSimples) btnModoSimples.addEventListener('click', () => atualizarModoRag('simples'));
    if (btnModoSemantico) btnModoSemantico.addEventListener('click', () => atualizarModoRag('semantico'));
    if (btnModoComparar) btnModoComparar.addEventListener('click', () => atualizarModoRag('comparar'));

    function registrarHistoricoRag(pergunta, modo, qtdLabel) {
        const entry = {
            pergunta,
            modo,
            qtdLabel,
            hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        };
        ragHistoricoSessao.unshift(entry);
        if (ragHistoricoSessao.length > 8) ragHistoricoSessao.pop();
        renderizarHistoricoRag();
    }

    function renderizarHistoricoRag() {
        if (!ragHistoryList) return;
        if (ragHistoricoSessao.length === 0) {
            ragHistoryList.innerHTML = '<p class="ax-history-empty">Suas consultas recentes aparecerão aqui para revisão rápida.</p>';
            return;
        }
        ragHistoryList.innerHTML = ragHistoricoSessao.map((item, idx) => {
            const modoTag = item.modo === 'comparar' ? 'Comparar' : (item.modo === 'semantico' ? 'Semântico' : 'Simples');
            return `
                <button type="button" class="ax-history-item" data-hist-idx="${idx}">
                    <span class="ax-history-q">${escapeHtmlRag(item.pergunta)}</span>
                    <span class="ax-history-meta">
                        <span>${modoTag} · ${escapeHtmlRag(item.qtdLabel)}</span>
                        <span>${item.hora}</span>
                    </span>
                </button>
            `;
        }).join('');

        ragHistoryList.querySelectorAll('.ax-history-item').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.histIdx, 10);
                const h = ragHistoricoSessao[idx];
                if (!h) return;
                if (ragPerguntaInput) {
                    ragPerguntaInput.value = h.pergunta;
                    atualizarBotaoLimparRag();
                }
                atualizarModoRag(h.modo);
                executarConsultaRag(h.pergunta);
            });
        });
    }

    async function carregarStatusRag() {
        if (!ragBaseStatusText) return;
        try {
            const headers = {};
            const userKey = localStorage.getItem('GEMINI_USER_API_KEY');
            if (userKey) headers['X-Gemini-Key'] = userKey;

            const resp = await fetch(`${API_BASE_URL}/api/rag/status`, { headers });
            if (!resp.ok) return;
            const data = await resp.json();
            const totalNfs = data.total_nfs || 0;
            const totalEmb = data.total_embeddings || 0;
            ragBaseStatusText.textContent = `${totalNfs} NFs · ${totalEmb} embeddings`;
        } catch (e) {
            ragBaseStatusText.textContent = 'Status indisponível';
        }
    }

    async function executarConsultaRag(pergunta) {
        const q = (pergunta || '').trim();
        if (!q) {
            showToast('Digite uma pergunta para consultar as notas fiscais.', 'error');
            return;
        }

        atualizarBotaoLimparRag();
        if (ragLoadingCard) ragLoadingCard.classList.remove('hidden');
        if (ragResultCard) ragResultCard.classList.add('hidden');
        if (ragCompareCard) ragCompareCard.classList.add('hidden');
        if (btnRagBuscar) btnRagBuscar.disabled = true;

        try {
            const headers = { 'Content-Type': 'application/json' };
            const userKey = localStorage.getItem('GEMINI_USER_API_KEY');
            if (userKey) headers['X-Gemini-Key'] = userKey;

            if (ragModoAtual === 'comparar') {
                const resp = await fetch(`${API_BASE_URL}/api/rag/comparar`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({ pergunta: q, top_k: 6 })
                });
                const data = await resp.json();
                if (!resp.ok) throw new Error(data.error || 'Erro ao comparar modos RAG.');
                renderizarComparacaoRag(data);
                registrarHistoricoRag(
                    q,
                    'comparar',
                    `${data.simples.total_encontradas} vs ${data.semantico.total_encontradas} NFs`
                );
            } else {
                const resp = await fetch(`${API_BASE_URL}/api/rag/consultar`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        pergunta: q,
                        modo: ragModoAtual,
                        top_k: 10
                    })
                });
                const data = await resp.json();
                if (!resp.ok) throw new Error(data.error || 'Erro ao executar consulta RAG.');
                renderizarResultadoRag(data);
                registrarHistoricoRag(q, ragModoAtual, `${data.total_encontradas || 0} NF(s)`);
            }

            carregarStatusRag();
        } catch (err) {
            showToast(err.message || 'Falha na consulta RAG.', 'error');
        } finally {
            if (ragLoadingCard) ragLoadingCard.classList.add('hidden');
            if (btnRagBuscar) btnRagBuscar.disabled = false;
        }
    }

    function renderizarResultadoRag(data) {
        if (!ragResultCard) return;
        const isSem = data.modo === 'semantico';
        const notas = Array.isArray(data.notas) ? data.notas : [];
        const totalEnc = data.total_encontradas || 0;
        const valorTotal = parseFloat(data.valor_total_encontrado || 0);
        const audit = data.auditoria || {};

        ragUltimaRespostaTexto = data.resposta_llm || '';
        ragUltimasNotas = notas;

        if (ragResultModeBadge) {
            ragResultModeBadge.className = `rag-mode-pill ${isSem ? 'mode-semantico' : 'mode-simples'}`;
            ragResultModeBadge.innerHTML = isSem
                ? '<i class="fa-solid fa-brain"></i> Semântico (Embeddings)'
                : '<i class="fa-solid fa-magnifying-glass"></i> Simples (Palavras-chave)';
        }

        if (ragResultCountBadge) {
            ragResultCountBadge.textContent = `${totalEnc} nota(s) encontrada(s)`;
        }

        if (ragMetricCount) ragMetricCount.textContent = `${totalEnc} NF(s)`;
        if (ragMetricTotal) ragMetricTotal.textContent = formatBrlRag(valorTotal);
        if (ragMetricSpeed) {
            const ms = typeof data.tempo_ms === 'number' ? `${data.tempo_ms} ms` : '-';
            ragMetricSpeed.textContent = `${ms} · ${data.total_base || 0} NFs`;
        }

        if (ragResponseMeta) {
            const parts = [data.fonte_resposta || 'Agente IA'];
            if (data.modelo_embedding) parts.push(data.modelo_embedding);
            ragResponseMeta.textContent = parts.join(' · ');
        }

        if (ragResponseBody) {
            ragResponseBody.className = `rag-answer-box ${isSem ? 'mode-semantico' : 'mode-simples'}`;
            ragResponseBody.innerHTML = formatRagAnswerHtml(ragUltimaRespostaTexto);
        }

        if (ragAuditTokens) {
            const toks = Array.isArray(audit.tokens_buscados) && audit.tokens_buscados.length
                ? audit.tokens_buscados.join(', ')
                : (audit.ano_filtrado ? `ano:${audit.ano_filtrado}` : 'consulta estruturada');
            ragAuditTokens.textContent = `Tokens: ${toks}`;
        }
        if (ragAuditThreshold) {
            ragAuditThreshold.textContent = audit.limiar_similaridade_pct
                ? `Limiar: >= ${audit.limiar_similaridade_pct}%`
                : 'Limiar: correspondência lexical';
        }
        if (ragAuditEmbeddings) {
            ragAuditEmbeddings.textContent = `Embeddings na base: ${audit.total_embeddings_base || 0}`;
        }

        if (ragColSimHeader) {
            ragColSimHeader.textContent = isSem ? 'Similaridade' : 'Relevância';
        }

        if (btnRagExportCsv) {
            btnRagExportCsv.classList.toggle('hidden', notas.length === 0);
        }

        if (notas.length === 0) {
            if (ragEmptyState) ragEmptyState.classList.remove('hidden');
            if (ragTableShell) ragTableShell.classList.add('hidden');
            if (ragResultsTbody) ragResultsTbody.innerHTML = '';
        } else {
            if (ragEmptyState) ragEmptyState.classList.add('hidden');
            if (ragTableShell) ragTableShell.classList.remove('hidden');
            if (ragResultsTbody) {
                ragResultsTbody.innerHTML = notas.map(nf => {
                    const valorFmt = formatBrlRag(nf.valor_total);
                    const pctNum = typeof nf.similaridade_pct === 'number' ? Math.max(0, Math.min(100, nf.similaridade_pct)) : 0;
                    const simPct = typeof nf.similaridade_pct === 'number' ? `${pctNum.toFixed(1)}%` : '-';
                    const modeCls = isSem ? 'mode-semantico' : 'mode-simples';
                    return `
                        <tr>
                            <td class="rag-nf-num">${escapeHtmlRag(nf.numero_documento)}</td>
                            <td>${escapeHtmlRag(nf.fornecedor)}</td>
                            <td style="white-space:nowrap;">${escapeHtmlRag(nf.data_emissao)}</td>
                            <td class="rag-val-cell">${valorFmt}</td>
                            <td><span class="rag-cat-badge">${escapeHtmlRag(nf.categoria)}</span></td>
                            <td>
                                <div class="ax-sim-cell">
                                    <span class="rag-sim-badge ${modeCls}">${simPct}</span>
                                    <div class="ax-sim-bar"><div class="ax-sim-bar-fill ${modeCls}" style="width:${pctNum}%"></div></div>
                                </div>
                            </td>
                            <td class="rag-desc-cell">${escapeHtmlRag(nf.descricao)}</td>
                        </tr>
                    `;
                }).join('');
            }
        }

        ragResultCard.classList.remove('hidden');
        ragResultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function renderizarComparacaoRag(data) {
        if (!ragCompareCard) return;
        const s = data.simples || {};
        const sem = data.semantico || {};

        const lbl = document.getElementById('ragCompareQueryLabel');
        if (lbl) lbl.textContent = `"${data.pergunta || ''}"`;

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        const setHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

        setTxt('cmpSimplesCount', `${s.total_encontradas || 0} NF(s)`);
        setTxt('cmpSimplesTotal', formatBrlRag(s.valor_total_encontrado));
        setTxt('cmpSimplesTime', `${s.tempo_ms || 0} ms`);
        setHtml('cmpSimplesAnswer', formatRagAnswerHtml(s.resposta_llm || ''));

        setTxt('cmpSemanticoCount', `${sem.total_encontradas || 0} NF(s)`);
        setTxt('cmpSemanticoTotal', formatBrlRag(sem.valor_total_encontrado));
        setTxt('cmpSemanticoTime', `${sem.tempo_ms || 0} ms`);
        setHtml('cmpSemanticoAnswer', formatRagAnswerHtml(sem.resposta_llm || ''));

        const buildListHtml = (notas, isSem) => {
            if (!Array.isArray(notas) || notas.length === 0) {
                return '<div class="ax-compare-nf-item"><span class="ax-compare-nf-sub">Nenhuma nota relevante recuperada.</span></div>';
            }
            return notas.slice(0, 5).map(nf => `
                <div class="ax-compare-nf-item">
                    <div class="ax-compare-nf-top">
                        <span>NF ${escapeHtmlRag(nf.numero_documento)} · ${formatBrlRag(nf.valor_total)}</span>
                        <span class="rag-sim-badge ${isSem ? 'mode-semantico' : 'mode-simples'}">${(nf.similaridade_pct || 0).toFixed(1)}%</span>
                    </div>
                    <div class="ax-compare-nf-sub">${escapeHtmlRag(nf.fornecedor)} · ${escapeHtmlRag(nf.data_emissao)}</div>
                    <div class="ax-compare-nf-sub">${escapeHtmlRag(nf.descricao)}</div>
                </div>
            `).join('');
        };

        setHtml('cmpSimplesList', buildListHtml(s.notas, false));
        setHtml('cmpSemanticoList', buildListHtml(sem.notas, true));

        ragCompareCard.classList.remove('hidden');
        ragCompareCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (btnRagCopiar) {
        btnRagCopiar.addEventListener('click', async () => {
            if (!ragUltimaRespostaTexto) return;
            try {
                await navigator.clipboard.writeText(ragUltimaRespostaTexto);
                showToast('Resposta copiada para a área de transferência!', 'success');
            } catch (e) {
                showToast('Não foi possível copiar automaticamente.', 'error');
            }
        });
    }

    if (btnRagExportCsv) {
        btnRagExportCsv.addEventListener('click', () => {
            if (!ragUltimasNotas || ragUltimasNotas.length === 0) return;
            const header = ['NF', 'Fornecedor', 'Data', 'Valor', 'Categoria', 'Similaridade_%', 'Descricao'];
            const rows = ragUltimasNotas.map(n => [
                n.numero_documento,
                n.fornecedor,
                n.data_emissao,
                Number(n.valor_total || 0).toFixed(2),
                n.categoria,
                Number(n.similaridade_pct || 0).toFixed(1),
                String(n.descricao || '').replace(/"/g, '""')
            ].map(v => `"${v}"`).join(';'));
            const csv = '\uFEFF' + [header.join(';'), ...rows].join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `fineasy_rag_${ragModoAtual}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('CSV exportado com sucesso!', 'success');
        });
    }

    if (btnRagAlternarModo) {
        btnRagAlternarModo.addEventListener('click', () => {
            const proximo = ragModoAtual === 'semantico' ? 'simples' : 'semantico';
            atualizarModoRag(proximo);
            if (ragPerguntaInput && ragPerguntaInput.value.trim()) {
                executarConsultaRag(ragPerguntaInput.value);
            }
        });
    }

    if (btnRagTestarExemplo) {
        btnRagTestarExemplo.addEventListener('click', () => {
            const exemplo = 'Tive alguma despesa com pagamento de funcionários ou contratação de pessoal?';
            if (ragPerguntaInput) {
                ragPerguntaInput.value = exemplo;
                atualizarBotaoLimparRag();
            }
            atualizarModoRag('semantico');
            executarConsultaRag(exemplo);
        });
    }

    if (formRagConsulta) {
        formRagConsulta.addEventListener('submit', (e) => {
            e.preventDefault();
            executarConsultaRag(ragPerguntaInput ? ragPerguntaInput.value : '');
        });
    }

    document.querySelectorAll('.rag-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const q = chip.dataset.q || chip.textContent.trim();
            if (chip.dataset.mode && ragModoAtual !== 'comparar') {
                atualizarModoRag(chip.dataset.mode);
            }
            if (ragPerguntaInput) {
                ragPerguntaInput.value = q;
                atualizarBotaoLimparRag();
            }
            executarConsultaRag(q);
        });
    });

    if (btnRagReindexar) {
        btnRagReindexar.addEventListener('click', async () => {
            if (ragReindexIcon) ragReindexIcon.classList.add('fa-spin');
            try {
                const headers = {};
                const userKey = localStorage.getItem('GEMINI_USER_API_KEY');
                if (userKey) headers['X-Gemini-Key'] = userKey;

                const resp = await fetch(`${API_BASE_URL}/api/rag/reindexar`, {
                    method: 'POST',
                    headers
                });
                const data = await resp.json();
                if (!resp.ok) throw new Error(data.error || 'Erro ao reindexar');
                showToast(`Índice vetorial atualizado: ${data.indexed} NFs (${data.modelo}).`, 'success');
                carregarStatusRag();
            } catch (e) {
                showToast(e.message || 'Falha ao reindexar embeddings.', 'error');
            } finally {
                if (ragReindexIcon) ragReindexIcon.classList.remove('fa-spin');
            }
        });
    }

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('AUTH_TOKEN');
            localStorage.removeItem('AUTH_USER');
            showToast('Sessão encerrada com sucesso.', 'info');
            setTimeout(() => window.location.replace('/login.html'), 400);
        });
    }

    async function sincronizarVersaoGithub() {
        try {
            const res = await fetch('https://api.github.com/repos/UmLucasApenas-lab/Projeto-Administrativo---Disciplina-PRATICA-DE-ENGENHARIA-DE-SOFT/commits/main');
            if (!res.ok) return;
            const data = await res.json();
            if (!data || !data.sha) return;

            const shaShort = data.sha.slice(0, 7);
            const commitUrl = data.html_url;
            const commitDate = new Date(data.commit.author.date).toLocaleDateString('pt-BR');

            const sidebarVer = document.getElementById('sidebarVersionPill') || document.querySelector('.sidebar-version-pill');
            if (sidebarVer) {
                sidebarVer.href = commitUrl;
                sidebarVer.title = `Ver commit ${shaShort} (${commitDate}) no GitHub`;
                const txt = document.getElementById('sidebarVersionText') || sidebarVer.querySelector('.sidebar-version-text');
                if (txt) txt.textContent = `${shaShort} · ${commitDate}`;
            }
        } catch (e) {
            
        }
    }
    sincronizarVersaoGithub();
});
