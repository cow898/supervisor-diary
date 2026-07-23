// 分类管理模块

const CategoryManager = {
    // 当前编辑的分类ID
    editingCategoryId: null,
    
    /**
     * 初始化分类管理
     */
    init() {
        this.bindEvents();
        this.renderCategories();
        this.renderCategoryFilter();
    },
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 添加分类按钮
        const addCategoryBtn = document.getElementById('addCategoryBtn');
        if (addCategoryBtn) {
            addCategoryBtn.addEventListener('click', () => this.showAddCategoryDialog());
        }
    },
    
    /**
     * 渲染分类筛选器
     */
    renderCategoryFilter() {
        const filterContainer = document.getElementById('categoryFilter');
        if (!filterContainer) return;
        
        const categories = DataManager.getAllCategories();
        
        let html = '<button class="category-chip active" data-category="all">全部</button>';
        
        categories.forEach(category => {
            const icon = getCategoryIcon(category.icon);
            html += `
                <button class="category-chip" data-category="${category.id}">
                    ${icon} ${escapeHtml(category.name)}
                </button>
            `;
        });
        
        filterContainer.innerHTML = html;
        
        // 绑定点击事件
        filterContainer.querySelectorAll('.category-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                // 移除其他active状态
                filterContainer.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
                // 添加当前active状态
                e.target.classList.add('active');
                
                const categoryId = e.target.dataset.category;
                NoteManager.filterByCategory(categoryId);
            });
        });
    },
    
    /**
     * 渲染分类列表
     */
    renderCategories() {
        const listContainer = document.getElementById('categoryList');
        if (!listContainer) return;
        
        const categories = DataManager.getAllCategories();
        const notes = DataManager.getAllNotes();
        
        let html = '';
        
        categories.forEach(category => {
            const icon = getCategoryIcon(category.icon);
            const notesCount = notes.filter(n => n.category_id === category.id).length;
            const isDefault = DataManager.DEFAULT_CATEGORIES.some(c => c.id === category.id);
            
            html += `
                <div class="category-item" data-id="${category.id}">
                    <div class="category-item-info">
                        <span class="category-item-icon">${icon}</span>
                        <div>
                            <div class="category-item-name">${escapeHtml(category.name)}</div>
                            <div class="category-item-count">${notesCount} 条笔记</div>
                        </div>
                    </div>
                    <div class="category-item-actions">
                        ${!isDefault ? `
                            <button class="btn-icon" onclick="CategoryManager.editCategory('${category.id}')" title="编辑">
                                ✏️
                            </button>
                            <button class="btn-icon" onclick="CategoryManager.deleteCategory('${category.id}')" title="删除">
                                🗑️
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        });
        
        listContainer.innerHTML = html;
    },
    
    /**
     * 显示添加分类对话框
     */
    showAddCategoryDialog() {
        this.editingCategoryId = null;
        this.showCategoryForm('添加分类', '', 'more_horiz');
    },
    
    /**
     * 编辑分类
     */
    editCategory(id) {
        const category = DataManager.getCategoryById(id);
        if (!category) return;
        
        this.editingCategoryId = id;
        this.showCategoryForm('编辑分类', category.name, category.icon);
    },
    
    /**
     * 显示分类表单
     */
    showCategoryForm(title, name, icon) {
        // 创建模态框
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'categoryFormModal';
        modal.innerHTML = `
            <div class="modal-content modal-small">
                <div class="modal-header">
                    <h2>${title}</h2>
                    <button class="btn-icon" onclick="CategoryManager.closeCategoryForm()">✕</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label for="categoryName">分类名称</label>
                        <input type="text" id="categoryName" value="${escapeHtml(name)}" placeholder="请输入分类名称" maxlength="20">
                    </div>
                    <div class="form-group">
                        <label>选择图标</label>
                        <div class="icon-selector" id="iconSelector">
                            <button class="icon-option ${icon === 'visibility' ? 'active' : ''}" data-icon="visibility">👁</button>
                            <button class="icon-option ${icon === 'person_pin' ? 'active' : ''}" data-icon="person_pin">👤</button>
                            <button class="icon-option ${icon === 'verified' ? 'active' : ''}" data-icon="verified">✓</button>
                            <button class="icon-option ${icon === 'meeting_room' ? 'active' : ''}" data-icon="meeting_room">🏢</button>
                            <button class="icon-option ${icon === 'inventory' ? 'active' : ''}" data-icon="inventory">📦</button>
                            <button class="icon-option ${icon === 'mail' ? 'active' : ''}" data-icon="mail">✉</button>
                            <button class="icon-option ${icon === 'more_horiz' ? 'active' : ''}" data-icon="more_horiz">⋯</button>
                            <button class="icon-option ${icon === 'description' ? 'active' : ''}" data-icon="description">📄</button>
                            <button class="icon-option ${icon === 'build' ? 'active' : ''}" data-icon="build">🔧</button>
                            <button class="icon-option ${icon === 'warning' ? 'active' : ''}" data-icon="warning">⚠</button>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="CategoryManager.closeCategoryForm()">取消</button>
                    <button class="btn-primary" onclick="CategoryManager.saveCategory()">保存</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // 绑定图标选择事件
        modal.querySelectorAll('.icon-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                modal.querySelectorAll('.icon-option').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });
        
        // 聚焦输入框
        setTimeout(() => {
            document.getElementById('categoryName').focus();
        }, 100);
    },
    
    /**
     * 关闭分类表单
     */
    closeCategoryForm() {
        const modal = document.getElementById('categoryFormModal');
        if (modal) {
            modal.remove();
        }
        this.editingCategoryId = null;
    },
    
    /**
     * 保存分类
     */
    saveCategory() {
        const nameInput = document.getElementById('categoryName');
        const activeIcon = document.querySelector('#iconSelector .icon-option.active');
        
        if (!nameInput || !nameInput.value.trim()) {
            showNotification('请输入分类名称', 'error');
            return;
        }
        
        const name = nameInput.value.trim();
        const icon = activeIcon ? activeIcon.dataset.icon : 'more_horiz';
        
        let result;
        
        if (this.editingCategoryId) {
            // 更新分类
            result = DataManager.updateCategory(this.editingCategoryId, { name, icon });
        } else {
            // 添加分类
            result = DataManager.addCategory({ name, icon });
        }
        
        if (result.error) {
            showNotification(result.error, 'error');
            return;
        }
        
        // 关闭表单
        this.closeCategoryForm();
        
        // 刷新显示
        this.renderCategories();
        this.renderCategoryFilter();
        
        // 刷新笔记列表（因为分类可能变化）
        NoteManager.renderNotes();
        
        showNotification(this.editingCategoryId ? '分类已更新' : '分类已添加', 'success');
    },
    
    /**
     * 删除分类
     */
    async deleteCategory(id) {
        const category = DataManager.getCategoryById(id);
        if (!category) return;
        
        const confirmed = await showConfirm(
            '删除分类',
            `确定要删除分类"${category.name}"吗？`
        );
        
        if (!confirmed) return;
        
        const result = DataManager.deleteCategory(id);
        
        if (result.error) {
            showNotification(result.error, 'error');
            return;
        }
        
        // 刷新显示
        this.renderCategories();
        this.renderCategoryFilter();
        
        showNotification('分类已删除', 'success');
    },
    
    /**
     * 获取分类选项HTML（用于下拉框）
     */
    getCategoryOptions(selectedId = '') {
        const categories = DataManager.getAllCategories();
        let html = '';
        
        categories.forEach(category => {
            const selected = category.id === selectedId ? 'selected' : '';
            html += `<option value="${category.id}" ${selected}>${escapeHtml(category.name)}</option>`;
        });
        
        return html;
    }
};

// 添加图标选择器样式
const iconSelectorStyle = document.createElement('style');
iconSelectorStyle.textContent = `
    .icon-selector {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 8px;
    }
    
    .icon-option {
        width: 40px;
        height: 40px;
        border: 2px solid var(--divider-color);
        border-radius: var(--radius-sm);
        background: var(--surface-color);
        cursor: pointer;
        font-size: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: var(--transition);
    }
    
    .icon-option:hover {
        border-color: var(--primary-color);
    }
    
    .icon-option.active {
        border-color: var(--primary-color);
        background-color: rgba(25, 118, 210, 0.1);
    }
    
    .category-item-actions {
        display: flex;
        gap: 4px;
    }
`;
document.head.appendChild(iconSelectorStyle);