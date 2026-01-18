// 全局变量
let currentRepos = [];
let currentPage = 1;
let pageSize = 20;
let totalRepos = 0;
let currentRepoFullName = null;
let activeTag = '';
let currentSort = { field: 'date', order: 'desc' };

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    loadStats();
    loadRepos();

    // 事件监听
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    document.getElementById('refresh-btn').addEventListener('click', () => loadRepos());
    document.getElementById('fetch-btn').addEventListener('click', fetchRepos);
    document.getElementById('export-btn').addEventListener('click', exportRepos);
    document.getElementById('search-btn').addEventListener('click', searchRepos);
    document.getElementById('search-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchRepos();
    });

    document.getElementById('filter-language').addEventListener('change', () => {
        currentPage = 1;
        loadRepos();
    });

    // 下拉框排序
    document.getElementById('sort-by').addEventListener('change', (e) => {
        const value = e.target.value;
        if (value === 'name') {
            currentSort = { field: 'name', order: 'asc' };
        } else if (value === 'stars') {
            currentSort = { field: 'stars', order: 'desc' };
        } else {
            const [field, order] = value.split('-');
            currentSort = { field, order };
        }
        loadRepos();
    });
    
    // 表头排序
    document.querySelectorAll('th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const field = th.dataset.sort;
            if (currentSort.field === field) {
                // 切换顺序
                currentSort.order = currentSort.order === 'asc' ? 'desc' : 'asc';
            } else {
                // 新字段，默认顺序
                currentSort.field = field;
                // stars 和 date 默认 desc，name 默认 asc
                if (field === 'stars' || field === 'date') {
                    currentSort.order = 'desc';
                } else {
                    currentSort.order = 'asc';
                }
            }
            loadRepos();
        });
    });

    document.getElementById('save-config-btn').addEventListener('click', saveConfig);

    // Modal 事件
    document.getElementById('save-tags-btn').addEventListener('click', saveTags);
    document.getElementById('save-note-btn').addEventListener('click', saveNote);

    // 标签过滤器事件委托
    document.getElementById('tag-filter-buttons').addEventListener('click', (e) => {
        if (e.target.classList.contains('tag-filter-btn')) {
            activeTag = e.target.dataset.tag;
            currentPage = 1;
            updateTagFilterButtons();
            loadRepos();
        }
    });

    // 标签管理按钮
    const manageTagsBtn = document.getElementById('manage-tags-btn');
    if (manageTagsBtn) {
        manageTagsBtn.addEventListener('click', openTagManager);
    }
});

// 切换标签页
function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');

    if (tabName === 'stats') loadStats();
    if (tabName === 'repos') loadRepos();
}

// 更新标签过滤器按钮状态
function updateTagFilterButtons() {
    document.querySelectorAll('.tag-filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tag === activeTag);
    });
}

// 加载仓库列表
async function loadRepos() {
    try {
        const language = document.getElementById('filter-language').value;
        
        let sortBy = `${currentSort.field}`;
        if (currentSort.order) {
            sortBy += `-${currentSort.order}`;
        }

        let url = `/api/repos?page=${currentPage}&pageSize=${pageSize}&sort=${sortBy}`;
        if (activeTag) url += `&tag=${encodeURIComponent(activeTag)}`;
        if (language) url += `&language=${encodeURIComponent(language)}`;

        const response = await fetch(url);
        const result = await response.json();

        if (result.success) {
            currentRepos = result.data.repos;
            totalRepos = result.data.total;
            renderTable(result.data.repos);
            renderPagination(result.data.totalPages);
            updateTagFilters();
            updateSortHeaderUI();
            
            // 同步下拉框 (尽力而为)
            const sortSelect = document.getElementById('sort-by');
            let matchValue = sortBy;
            if (sortBy === 'name-asc') matchValue = 'name';
            if (sortBy === 'stars-desc') matchValue = 'stars';
            
            if ([...sortSelect.options].some(o => o.value === matchValue)) {
                sortSelect.value = matchValue;
            }
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('加载失败: ' + error.message, 'error');
    }
}

function updateSortHeaderUI() {
    document.querySelectorAll('th.sortable').forEach(th => {
        th.classList.remove('asc', 'desc');
        if (th.dataset.sort === currentSort.field) {
            th.classList.add(currentSort.order);
        }
    });
}

// 标签管理
async function openTagManager() {
    document.getElementById('tag-manager-modal').classList.add('active');
    await loadAllTagsForManager();
}

async function loadAllTagsForManager() {
    try {
        const response = await fetch('/api/stats');
        const result = await response.json();
        
        if (result.success) {
            const tags = result.data.tags; 
            renderTagManagerList(tags);
        }
    } catch (error) {
        showToast('加载标签失败: ' + error.message, 'error');
    }
}

function renderTagManagerList(tags) {
    const container = document.getElementById('tag-manager-list');
    container.innerHTML = '';
    
    const tagNames = Object.keys(tags).sort();
    
    if (tagNames.length === 0) {
        container.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">暂无标签</div>';
        return;
    }
    
    tagNames.forEach(tagName => {
        const item = document.createElement('div');
        item.className = 'tag-manager-item';
        item.innerHTML = `
            <div class="tag-manager-name">
                <span class="tag">${tagName}</span>
                <span style="color: #999; font-size: 12px; margin-left: 5px;">(${tags[tagName]})</span>
            </div>
            <div class="tag-manager-actions">
                <button class="btn btn-small btn-secondary" onclick="renameTag('${tagName}')">重命名</button>
                <button class="btn btn-small btn-secondary" style="background-color: #dc3545;" onclick="deleteTag('${tagName}')">删除</button>
            </div>
        `;
        container.appendChild(item);
    });
}

window.renameTag = async function(oldName) {
    const newName = prompt(`将标签 "${oldName}" 重命名为:`, oldName);
    if (newName && newName !== oldName) {
        try {
            const response = await fetch(`/api/tags/${encodeURIComponent(oldName)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newName })
            });
            const result = await response.json();
            if (result.success) {
                showToast(result.message, 'success');
                loadAllTagsForManager();
                loadStats();
                loadRepos();
                updateTagFilters();
            } else {
                showToast(result.error, 'error');
            }
        } catch (error) {
            showToast('重命名失败: ' + error.message, 'error');
        }
    }
};

window.deleteTag = async function(tagName) {
    if (confirm(`确定要删除标签 "${tagName}" 吗？此操作将从所有仓库中移除该标签。`)) {
        try {
            const response = await fetch(`/api/tags/${encodeURIComponent(tagName)}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            if (result.success) {
                showToast(result.message, 'success');
                loadAllTagsForManager();
                loadStats();
                loadRepos();
                updateTagFilters();
            } else {
                showToast(result.error, 'error');
            }
        } catch (error) {
            showToast('删除失败: ' + error.message, 'error');
        }
    }
};

// 渲染表格
function renderTable(repos) {
    const tbody = document.getElementById('repos-tbody');
    tbody.innerHTML = '';

    if (repos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px; color: #6c757d;">暂无数据</td></tr>`;
        return;
    }

    repos.forEach(repo => {
        const row = document.createElement('tr');

        // 标签
        let tagsHtml = '';
        if (repo.tags && repo.tags.length > 0) {
            tagsHtml = `<div class="table-tags">${repo.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>`;
        } else {
            tagsHtml = '<span style="color: #adb5bd;">-</span>';
        }

        // 备注
        let noteHtml = '';
        if (repo.note) {
            noteHtml = `<div class="table-note" title="${repo.note}">${repo.note}</div>`;
        } else {
            noteHtml = '<span style="color: #adb5bd;">-</span>';
        }

        row.innerHTML = `
            <td><a href="${repo.url}" target="_blank" class="repo-link">${repo.fullName}</a></td>
            <td>${repo.description || '<span style="color: #adb5bd;">暂无描述</span>'}</td>
            <td>${repo.language || '<span style="color: #adb5bd;">-</span>'}</td>
            <td>⭐ ${repo.stargazersCount}</td>
            <td>${formatDate(repo.starredAt)}</td>
            <td>${tagsHtml}</td>
            <td>${noteHtml}</td>
            <td>
                <button class="action-btn" onclick="openModal('${repo.fullName}')">编辑</button>
                <a href="${repo.url}" target="_blank"><button class="action-btn">查看</button></a>
            </td>
        `;

        tbody.appendChild(row);
    });
}

// 渲染搜索结果表格
function renderSearchResults(repos) {
    const tbody = document.getElementById('search-tbody');
    tbody.innerHTML = '';

    if (repos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px; color: #6c757d;">未找到匹配的仓库</td></tr>`;
        return;
    }

    repos.forEach(repo => {
        const row = document.createElement('tr');

        // 标签
        let tagsHtml = '';
        if (repo.tags && repo.tags.length > 0) {
            tagsHtml = `<div class="table-tags">${repo.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>`;
        } else {
            tagsHtml = '<span style="color: #adb5bd;">-</span>';
        }

        // 备注
        let noteHtml = '';
        if (repo.note) {
            noteHtml = `<div class="table-note" title="${repo.note}">${repo.note}</div>`;
        } else {
            noteHtml = '<span style="color: #adb5bd;">-</span>';
        }

        row.innerHTML = `
            <td><a href="${repo.url}" target="_blank" class="repo-link">${repo.fullName}</a></td>
            <td>${repo.description || '<span style="color: #adb5bd;">暂无描述</span>'}</td>
            <td>${repo.language || '<span style="color: #adb5bd;">-</span>'}</td>
            <td>⭐ ${repo.stargazersCount}</td>
            <td>${formatDate(repo.starredAt)}</td>
            <td>${tagsHtml}</td>
            <td>${noteHtml}</td>
            <td>
                <button class="action-btn" onclick="openModal('${repo.fullName}')">编辑</button>
                <a href="${repo.url}" target="_blank"><button class="action-btn">查看</button></a>
            </td>
        `;

        tbody.appendChild(row);
    });
}

// 渲染分页
function renderPagination(totalPages) {
    const container = document.getElementById('pagination');
    container.innerHTML = '';

    if (totalPages <= 1) return;

    // 上一页
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '上一页';
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => {
        currentPage--;
        loadRepos();
    };
    container.appendChild(prevBtn);

    // 页码
    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.classList.toggle('active', i === currentPage);
        btn.onclick = () => {
            currentPage = i;
            loadRepos();
        };
        container.appendChild(btn);
    }

    // 下一页
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '下一页';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => {
        currentPage++;
        loadRepos();
    };
    container.appendChild(nextBtn);
}

// 更新标签过滤器
async function updateTagFilters() {
    try {
        const response = await fetch('/api/stats');
        const result = await response.json();

        if (result.success) {
            const container = document.getElementById('tag-filter-buttons');

            // 保存当前激活的标签
            const wasActive = activeTag;

            container.innerHTML = '<button class="tag-filter-btn" data-tag="">全部</button>';
            Object.keys(result.data.tags).sort().forEach(tag => {
                container.innerHTML += `<button class="tag-filter-btn" data-tag="${tag}">${tag}</button>`;
            });

            // 恢复激活状态
            activeTag = wasActive;
            updateTagFilterButtons();
        }
    } catch (error) {
        console.error('更新标签过滤器失败:', error);
    }
}

// 更新语言过滤器
async function updateLanguageFilters() {
    try {
        const response = await fetch('/api/stats');
        const result = await response.json();

        if (result.success) {
            const languagesSelect = document.getElementById('filter-language');

            // 保存当前选择
            const currentLanguage = languagesSelect.value;

            languagesSelect.innerHTML = '<option value="">所有语言</option>';
            result.data.languages.forEach(lang => {
                languagesSelect.innerHTML += `<option value="${lang}">${lang}</option>`;
            });

            // 恢复选择
            languagesSelect.value = currentLanguage;
        }
    } catch (error) {
        console.error('更新语言过滤器失败:', error);
    }
}

// 加载统计信息
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const result = await response.json();

        if (result.success) {
            document.getElementById('stat-total').textContent = result.data.totalRepos;
            document.getElementById('stat-tags').textContent = result.data.totalTags;
            document.getElementById('stat-languages').textContent = result.data.totalLanguages;
            document.getElementById('stat-stars').textContent = formatNumber(result.data.totalStars);

            document.getElementById('tags-list').innerHTML = Object.keys(result.data.tags).sort().map(tag =>
                `<span class="tag">${tag} <small style="opacity: 0.7;">(${result.data.tags[tag]})</small></span>`
            ).join('');

            document.getElementById('languages-list').innerHTML = result.data.languages.map(lang =>
                `<span class="tag">${lang}</span>`
            ).join('');

            document.getElementById('last-updated').textContent = result.data.lastUpdated
                ? formatDate(result.data.lastUpdated)
                : '未更新';

            updateLanguageFilters();
        }
    } catch (error) {
        console.error('加载统计失败:', error);
    }
}

// 搜索仓库
async function searchRepos() {
    const query = document.getElementById('search-input').value.trim();
    if (!query) return;

    try {
        const response = await fetch(`/api/repos?search=${encodeURIComponent(query)}`);
        const result = await response.json();

        if (result.success) {
            renderSearchResults(result.data.repos);
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('搜索失败: ' + error.message, 'error');
    }
}

// 获取仓库
async function fetchRepos() {
    if (!confirm('确定要从 GitHub 获取标星仓库吗？这可能需要一些时间。')) return;

    try {
        const fetchBtn = document.getElementById('fetch-btn');
        fetchBtn.textContent = '⏳ 获取中...';
        fetchBtn.disabled = true;

        const response = await fetch('/api/fetch', {
            method: 'POST'
        });
        const result = await response.json();

        if (result.success) {
            showToast('获取成功！', 'success');
            loadStats();
            loadRepos();
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('获取失败: ' + error.message, 'error');
    } finally {
        const fetchBtn = document.getElementById('fetch-btn');
        fetchBtn.textContent = '📥 获取仓库';
        fetchBtn.disabled = false;
    }
}

// 导出仓库
async function exportRepos() {
    const sortBy = document.getElementById('sort-by').value;

    try {
        const response = await fetch('/api/export', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ tag: activeTag, sort: sortBy })
        });
        const result = await response.json();

        if (result.success) {
            showToast(`导出成功！文件名: ${result.data.file}`, 'success');
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('导出失败: ' + error.message, 'error');
    }
}

// 打开详情弹窗
async function openModal(repoFullName) {
    currentRepoFullName = repoFullName;

    try {
        const response = await fetch(`/api/repos/${encodeURIComponent(repoFullName)}`);
        const result = await response.json();

        if (result.success) {
            const repo = result.data;

            document.getElementById('modal-title').textContent = repo.fullName;
            document.getElementById('modal-fullName').textContent = repo.fullName;
            document.getElementById('modal-url').textContent = repo.url;
            document.getElementById('modal-url').href = repo.url;
            document.getElementById('modal-description').textContent = repo.description || '暂无描述';
            document.getElementById('modal-language').textContent = repo.language || '-';
            document.getElementById('modal-stars').textContent = repo.stargazersCount;
            document.getElementById('modal-starredAt').textContent = formatDate(repo.starredAt);
            document.getElementById('modal-tags-input').value = repo.tags ? repo.tags.join(', ') : '';
            document.getElementById('modal-note').value = repo.note || '';

            renderModalTags(repo.tags);
            loadAvailableTags();

            document.getElementById('repo-modal').classList.add('active');
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('加载仓库详情失败: ' + error.message, 'error');
    }
}

// 关闭弹窗
function closeModal(modalId) {
    if (modalId) {
        document.getElementById(modalId).classList.remove('active');
    } else {
        document.getElementById('repo-modal').classList.remove('active');
        currentRepoFullName = null;
    }
}

// 渲染弹窗中的标签
function renderModalTags(tags) {
    const container = document.getElementById('modal-tags');
    container.innerHTML = '';

    if (!tags || tags.length === 0) {
        container.innerHTML = '<span style="color: #6c757d;">暂无标签</span>';
        return;
    }

    tags.forEach(tag => {
        const tagEl = document.createElement('span');
        tagEl.className = 'tag';
        tagEl.textContent = tag;

        // 添加删除按钮
        const removeBtn = document.createElement('span');
        removeBtn.className = 'remove-tag';
        removeBtn.textContent = '×';
        removeBtn.onclick = () => removeTag(tag);

        tagEl.appendChild(removeBtn);
        container.appendChild(tagEl);
    });
}

// 加载可用标签
async function loadAvailableTags() {
    try {
        const response = await fetch('/api/stats');
        const result = await response.json();

        if (result.success) {
            const container = document.getElementById('available-tags');
            container.innerHTML = '';

            const currentTags = getCurrentTags();

            result.data.tags.forEach(tag => {
                const tagEl = document.createElement('span');
                tagEl.className = 'available-tag';
                tagEl.textContent = tag;

                // 检查是否已被选中
                if (currentTags.includes(tag)) {
                    tagEl.classList.add('selected');
                }

                tagEl.onclick = () => toggleTag(tag);
                container.appendChild(tagEl);
            });
        }
    } catch (error) {
        console.error('加载标签失败:', error);
    }
}

// 获取当前标签列表
function getCurrentTags() {
    const input = document.getElementById('modal-tags-input').value;
    return input.split(',').map(t => t.trim()).filter(t => t);
}

// 切换标签（添加或删除）
function toggleTag(tag) {
    const currentTags = getCurrentTags();
    const index = currentTags.indexOf(tag);

    if (index > -1) {
        // 标签已存在，删除它
        currentTags.splice(index, 1);
    } else {
        // 标签不存在，添加它
        currentTags.push(tag);
    }

    // 更新输入框
    document.getElementById('modal-tags-input').value = currentTags.join(', ');

    // 更新显示
    updateModalTagsPreview();
}

// 删除标签
function removeTag(tag) {
    const currentTags = getCurrentTags();
    const index = currentTags.indexOf(tag);

    if (index > -1) {
        currentTags.splice(index, 1);
        document.getElementById('modal-tags-input').value = currentTags.join(', ');
    }

    updateModalTagsPreview();
}

// 更新弹窗标签预览
function updateModalTagsPreview() {
    const currentTags = getCurrentTags();
    renderModalTags(currentTags);

    // 更新可用标签的高亮状态
    const availableTags = document.querySelectorAll('.available-tag');
    availableTags.forEach(tagEl => {
        if (currentTags.includes(tagEl.textContent)) {
            tagEl.classList.add('selected');
        } else {
            tagEl.classList.remove('selected');
        }
    });
}

// 保存标签
async function saveTags() {
    if (!currentRepoFullName) return;

    const tagsInput = document.getElementById('modal-tags-input').value;
    const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);

    try {
        const response = await fetch(`/api/repos/${encodeURIComponent(currentRepoFullName)}/tags`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ tags })
        });
        const result = await response.json();

        if (result.success) {
            showToast('标签已保存！', 'success');
            renderModalTags(tags);
            loadRepos();
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('保存标签失败: ' + error.message, 'error');
    }
}

// 保存备注
async function saveNote() {
    if (!currentRepoFullName) return;

    const note = document.getElementById('modal-note').value;

    try {
        const response = await fetch(`/api/repos/${encodeURIComponent(currentRepoFullName)}/note`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ note })
        });
        const result = await response.json();

        if (result.success) {
            showToast('备注已保存！', 'success');
            loadRepos();
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('保存备注失败: ' + error.message, 'error');
    }
}

// 保存配置
async function saveConfig() {
    const token = document.getElementById('github-token').value.trim();

    if (!token) {
        showToast('请输入 GitHub Token', 'error');
        return;
    }

    try {
        const response = await fetch('/api/config', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ githubToken: token })
        });
        const result = await response.json();

        if (result.success) {
            showToast('配置已保存！', 'success');
            document.getElementById('github-token').value = '';
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        showToast('保存配置失败: ' + error.message, 'error');
    }
}

// 显示提示
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

// 格式化数字
function formatNumber(num) {
    return num.toLocaleString('zh-CN');
}
