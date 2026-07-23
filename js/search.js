// 搜索功能模块

const SearchManager = {
    // 搜索状态
    isSearchOpen: false,
    currentKeyword: '',
    
    /**
     * 初始化搜索管理
     */
    init() {
        this.bindEvents();
    },
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 搜索切换按钮
        const searchToggle = document.getElementById('searchToggle');
        if (searchToggle) {
            searchToggle.addEventListener('click', () => this.toggleSearch());
        }
        
        // 搜索关闭按钮
        const searchClose = document.getElementById('searchClose');
        if (searchClose) {
            searchClose.addEventListener('click', () => this.closeSearch());
        }
        
        // 搜索输入框
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            // 使用防抖优化搜索
            searchInput.addEventListener('input', debounce((e) => {
                this.performSearch(e.target.value);
            }, 300));
            
            // 回车键搜索
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch(e.target.value);
                }
            });
        }
    },
    
    /**
     * 切换搜索状态
     */
    toggleSearch() {
        if (this.isSearchOpen) {
            this.closeSearch();
        } else {
            this.openSearch();
        }
    },
    
    /**
     * 打开搜索
     */
    openSearch() {
        const searchBar = document.getElementById('searchBar');
        const searchInput = document.getElementById('searchInput');
        
        if (searchBar) {
            searchBar.style.display = 'flex';
            this.isSearchOpen = true;
        }
        
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }
        
        // 重置搜索结果
        this.clearSearch();
    },
    
    /**
     * 关闭搜索
     */
    closeSearch() {
        const searchBar = document.getElementById('searchBar');
        const searchInput = document.getElementById('searchInput');
        
        if (searchBar) {
            searchBar.style.display = 'none';
            this.isSearchOpen = false;
        }
        
        if (searchInput) {
            searchInput.value = '';
        }
        
        // 重置搜索结果
        this.clearSearch();
    },
    
    /**
     * 执行搜索
     */
    performSearch(keyword) {
        this.currentKeyword = keyword.trim();
        
        if (!this.currentKeyword) {
            this.clearSearch();
            return;
        }
        
        // 搜索笔记
        const results = DataManager.searchNotes(this.currentKeyword);
        
        // 渲染搜索结果
        this.renderSearchResults(results);
    },
    
    /**
     * 渲染搜索结果
     */
    renderSearchResults(results) {
        const listContainer = document.getElementById('noteList');
        const emptyState = document.getElementById('emptyState');
        
        if (!listContainer) return;
        
        // 更新分类筛选器为"全部"
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.querySelectorAll('.category-chip').forEach(chip => {
                chip.classList.remove('active');
                if (chip.dataset.category === 'all') {
                    chip.classList.add('active');
                }
            });
        }
        
        // 显示搜索结果数量
        if (results.length === 0) {
            listContainer.innerHTML = `
                <div class="search-result-info">
                    未找到包含"${escapeHtml(this.currentKeyword)}"的笔记
                </div>
            `;
            if (emptyState) emptyState.style.display = 'none';
            return;
        }
        
        // 按更新时间排序
        results.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        
        let html = `
            <div class="search-result-info">
                找到 ${results.length} 条包含"${escapeHtml(this.currentKeyword)}"的笔记
            </div>
        `;
        
        results.forEach(note => {
            const category = DataManager.getCategoryById(note.category_id);
            const categoryName = category ? category.name : '未分类';
            
            // 高亮标题中的关键词
            const highlightedTitle = highlightText(note.title, this.currentKeyword);
            
            // 高亮内容预览中的关键词
            const preview = truncateText(note.content, 80);
            const highlightedPreview = highlightText(preview, this.currentKeyword);
            
            const imagesCount = note.images ? note.images.length : 0;
            
            html += `
                <div class="note-card" data-id="${note.id}" onclick="NoteManager.showNoteDetail('${note.id}')">
                    <div class="note-card-header">
                        <div class="note-card-title">
                            ${note.is_pinned ? '📌 ' : ''}${highlightedTitle}
                        </div>
                        <span class="note-card-category">${escapeHtml(categoryName)}</span>
                    </div>
                    <div class="note-card-preview">${highlightedPreview}</div>
                    <div class="note-card-footer">
                        <span>${formatDate(note.updated_at)}</span>
                        <span>${imagesCount > 0 ? `📷 ${imagesCount}` : ''}</span>
                    </div>
                </div>
            `;
        });
        
        listContainer.innerHTML = html;
    },
    
    /**
     * 清除搜索结果，恢复原始列表
     */
    clearSearch() {
        this.currentKeyword = '';
        
        // 恢复笔记列表
        NoteManager.renderNotes();
        
        // 恢复分类筛选
        NoteManager.filterByCategory(NoteManager.currentCategoryId);
    },
    
    /**
     * 高级搜索
     */
    advancedSearch(options = {}) {
        let notes = DataManager.getAllNotes();
        
        // 按分类筛选
        if (options.categoryId && options.categoryId !== 'all') {
            notes = notes.filter(note => note.category_id === options.categoryId);
        }
        
        // 按关键词搜索
        if (options.keyword) {
            const keyword = options.keyword.toLowerCase();
            notes = notes.filter(note => {
                return note.title.toLowerCase().includes(keyword) ||
                       note.content.toLowerCase().includes(keyword);
            });
        }
        
        // 按日期范围筛选
        if (options.startDate) {
            const startDate = new Date(options.startDate);
            notes = notes.filter(note => new Date(note.created_at) >= startDate);
        }
        
        if (options.endDate) {
            const endDate = new Date(options.endDate);
            endDate.setHours(23, 59, 59, 999);
            notes = notes.filter(note => new Date(note.created_at) <= endDate);
        }
        
        // 按是否有图片筛选
        if (options.hasImages !== undefined) {
            if (options.hasImages) {
                notes = notes.filter(note => note.images && note.images.length > 0);
            } else {
                notes = notes.filter(note => !note.images || note.images.length === 0);
            }
        }
        
        // 排序
        const sortBy = options.sortBy || 'updated_at';
        const sortOrder = options.sortOrder || 'desc';
        
        notes.sort((a, b) => {
            let valueA, valueB;
            
            switch (sortBy) {
                case 'title':
                    valueA = a.title.toLowerCase();
                    valueB = b.title.toLowerCase();
                    break;
                case 'created_at':
                    valueA = new Date(a.created_at);
                    valueB = new Date(b.created_at);
                    break;
                case 'updated_at':
                default:
                    valueA = new Date(a.updated_at);
                    valueB = new Date(b.updated_at);
                    break;
            }
            
            if (sortOrder === 'asc') {
                return valueA > valueB ? 1 : -1;
            } else {
                return valueA < valueB ? 1 : -1;
            }
        });
        
        return notes;
    },
    
    /**
     * 获取搜索建议
     */
    getSearchSuggestions(keyword) {
        if (!keyword || keyword.length < 2) {
            return [];
        }
        
        const notes = DataManager.getAllNotes();
        const suggestions = new Set();
        const lowerKeyword = keyword.toLowerCase();
        
        notes.forEach(note => {
            // 从标题中提取建议
            if (note.title.toLowerCase().includes(lowerKeyword)) {
                suggestions.add(note.title);
            }
            
            // 从内容中提取包含关键词的句子
            const sentences = note.content.split(/[。！？\n]/);
            sentences.forEach(sentence => {
                if (sentence.toLowerCase().includes(lowerKeyword) && sentence.trim().length > 0) {
                    const trimmed = sentence.trim();
                    if (trimmed.length <= 50) {
                        suggestions.add(trimmed);
                    }
                }
            });
        });
        
        return Array.from(suggestions).slice(0, 5);
    }
};

// 添加搜索结果信息样式
const searchResultStyle = document.createElement('style');
searchResultStyle.textContent = `
    .search-result-info {
        padding: 12px 16px;
        background-color: rgba(25, 118, 210, 0.1);
        border-radius: var(--radius);
        margin-bottom: 16px;
        font-size: 14px;
        color: var(--primary-color);
    }
    
    .search-suggestions {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background-color: var(--surface-color);
        border: 1px solid var(--divider-color);
        border-top: none;
        border-radius: 0 0 var(--radius) var(--radius);
        box-shadow: var(--shadow-lg);
        z-index: 10;
    }
    
    .search-suggestion-item {
        padding: 10px 16px;
        cursor: pointer;
        transition: var(--transition);
    }
    
    .search-suggestion-item:hover {
        background-color: var(--background-color);
    }
`;
document.head.appendChild(searchResultStyle);