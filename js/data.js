// 数据管理模块 - localStorage

const DataManager = {
    // 存储键名
    KEYS: {
        NOTES: 'supervisor_diary_notes',
        CATEGORIES: 'supervisor_diary_categories',
        SETTINGS: 'supervisor_diary_settings'
    },
    
    // 默认分类
    DEFAULT_CATEGORIES: [
        { id: 'cat_1', name: '巡视记录', icon: 'visibility', sort: 1 },
        { id: 'cat_2', name: '旁站记录', icon: 'person_pin', sort: 2 },
        { id: 'cat_3', name: '验收记录', icon: 'verified', sort: 3 },
        { id: 'cat_4', name: '会议纪要', icon: 'meeting_room', sort: 4 },
        { id: 'cat_5', name: '材料验收', icon: 'inventory', sort: 5 },
        { id: 'cat_6', name: '监理发文及来文', icon: 'mail', sort: 6 },
        { id: 'cat_7', name: '其他', icon: 'more_horiz', sort: 7 }
    ],
    
    /**
     * 初始化数据
     */
    init() {
        // 检查并初始化分类
        if (!localStorage.getItem(this.KEYS.CATEGORIES)) {
            localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(this.DEFAULT_CATEGORIES));
        }
        
        // 检查并初始化笔记
        if (!localStorage.getItem(this.KEYS.NOTES)) {
            localStorage.setItem(this.KEYS.NOTES, JSON.stringify([]));
        }
        
        // 检查并初始化设置
        if (!localStorage.getItem(this.KEYS.SETTINGS)) {
            localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify({
                initialized: true,
                version: '1.0'
            }));
        }
    },
    
    // ==================== 笔记操作 ====================
    
    /**
     * 获取所有笔记
     */
    getAllNotes() {
        try {
            const notes = localStorage.getItem(this.KEYS.NOTES);
            return notes ? JSON.parse(notes) : [];
        } catch (e) {
            console.error('获取笔记失败:', e);
            return [];
        }
    },
    
    /**
     * 根据ID获取笔记
     */
    getNoteById(id) {
        const notes = this.getAllNotes();
        return notes.find(note => note.id === id) || null;
    },
    
    /**
     * 根据分类获取笔记
     */
    getNotesByCategory(categoryId) {
        const notes = this.getAllNotes();
        if (categoryId === 'all') {
            return notes;
        }
        return notes.filter(note => note.category_id === categoryId);
    },
    
    /**
     * 搜索笔记
     */
    searchNotes(keyword) {
        if (!keyword) {
            return this.getAllNotes();
        }
        
        const notes = this.getAllNotes();
        const lowerKeyword = keyword.toLowerCase();
        
        return notes.filter(note => {
            return note.title.toLowerCase().includes(lowerKeyword) ||
                   note.content.toLowerCase().includes(lowerKeyword);
        });
    },
    
    /**
     * 添加笔记
     */
    addNote(noteData) {
        const notes = this.getAllNotes();
        
        const newNote = {
            id: generateUUID(),
            title: noteData.title || '无标题',
            content: noteData.content || '',
            category_id: noteData.category_id || 'cat_7',
            is_pinned: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            images: noteData.images || []
        };
        
        notes.unshift(newNote); // 添加到开头
        localStorage.setItem(this.KEYS.NOTES, JSON.stringify(notes));
        
        return newNote;
    },
    
    /**
     * 更新笔记
     */
    updateNote(id, updates) {
        const notes = this.getAllNotes();
        const index = notes.findIndex(note => note.id === id);
        
        if (index === -1) {
            return null;
        }
        
        // 更新字段
        notes[index] = {
            ...notes[index],
            ...updates,
            updated_at: new Date().toISOString()
        };
        
        localStorage.setItem(this.KEYS.NOTES, JSON.stringify(notes));
        
        return notes[index];
    },
    
    /**
     * 删除笔记
     */
    deleteNote(id) {
        const notes = this.getAllNotes();
        const filteredNotes = notes.filter(note => note.id !== id);
        
        if (filteredNotes.length === notes.length) {
            return false; // 没有找到要删除的笔记
        }
        
        localStorage.setItem(this.KEYS.NOTES, JSON.stringify(filteredNotes));
        return true;
    },
    
    /**
     * 切换笔记置顶状态
     */
    toggleNotePin(id) {
        const note = this.getNoteById(id);
        if (!note) {
            return null;
        }
        
        return this.updateNote(id, { is_pinned: !note.is_pinned });
    },
    
    /**
     * 获取笔记总数
     */
    getNotesCount() {
        return this.getAllNotes().length;
    },
    
    /**
     * 获取分类笔记数量
     */
    getNotesCountByCategory(categoryId) {
        return this.getNotesByCategory(categoryId).length;
    },
    
    // ==================== 分类操作 ====================
    
    /**
     * 获取所有分类
     */
    getAllCategories() {
        try {
            const categories = localStorage.getItem(this.KEYS.CATEGORIES);
            return categories ? JSON.parse(categories) : this.DEFAULT_CATEGORIES;
        } catch (e) {
            console.error('获取分类失败:', e);
            return this.DEFAULT_CATEGORIES;
        }
    },
    
    /**
     * 根据ID获取分类
     */
    getCategoryById(id) {
        const categories = this.getAllCategories();
        return categories.find(cat => cat.id === id) || null;
    },
    
    /**
     * 添加分类
     */
    addCategory(categoryData) {
        const categories = this.getAllCategories();
        
        // 检查名称是否重复
        if (categories.some(cat => cat.name === categoryData.name)) {
            return { error: '分类名称已存在' };
        }
        
        const newCategory = {
            id: 'cat_' + generateUUID(),
            name: categoryData.name,
            icon: categoryData.icon || 'more_horiz',
            sort: categories.length + 1
        };
        
        categories.push(newCategory);
        localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(categories));
        
        return newCategory;
    },
    
    /**
     * 更新分类
     */
    updateCategory(id, updates) {
        const categories = this.getAllCategories();
        const index = categories.findIndex(cat => cat.id === id);
        
        if (index === -1) {
            return { error: '分类不存在' };
        }
        
        // 如果是默认分类，不允许修改名称
        const isDefault = this.DEFAULT_CATEGORIES.some(cat => cat.id === id);
        if (isDefault && updates.name) {
            return { error: '默认分类名称不可修改' };
        }
        
        // 检查名称是否重复（排除自身）
        if (updates.name && categories.some(cat => cat.name === updates.name && cat.id !== id)) {
            return { error: '分类名称已存在' };
        }
        
        categories[index] = { ...categories[index], ...updates };
        localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(categories));
        
        return categories[index];
    },
    
    /**
     * 删除分类
     */
    deleteCategory(id) {
        // 检查是否是默认分类
        const isDefault = this.DEFAULT_CATEGORIES.some(cat => cat.id === id);
        if (isDefault) {
            return { error: '默认分类不可删除' };
        }
        
        // 检查分类下是否有笔记
        const notesCount = this.getNotesCountByCategory(id);
        if (notesCount > 0) {
            return { error: `该分类下还有 ${notesCount} 条笔记，请先移除或移动笔记` };
        }
        
        const categories = this.getAllCategories();
        const filteredCategories = categories.filter(cat => cat.id !== id);
        
        localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(filteredCategories));
        return { success: true };
    },
    
    /**
     * 重置分类为默认
     */
    resetCategories() {
        localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(this.DEFAULT_CATEGORIES));
        return this.DEFAULT_CATEGORIES;
    },
    
    // ==================== 数据管理 ====================
    
    /**
     * 清除所有数据
     */
    clearAllData() {
        localStorage.removeItem(this.KEYS.NOTES);
        localStorage.removeItem(this.KEYS.CATEGORIES);
        localStorage.removeItem(this.KEYS.SETTINGS);
        
        // 重新初始化
        this.init();
        
        return true;
    },
    
    /**
     * 导出所有数据
     */
    exportData() {
        return {
            notes: this.getAllNotes(),
            categories: this.getAllCategories(),
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
    },
    
    /**
     * 导入数据
     */
    importData(data) {
        try {
            if (data.notes) {
                localStorage.setItem(this.KEYS.NOTES, JSON.stringify(data.notes));
            }
            if (data.categories) {
                localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(data.categories));
            }
            return { success: true };
        } catch (e) {
            return { error: '导入失败: ' + e.message };
        }
    },
    
    /**
     * 获取存储使用情况
     */
    getStorageUsage() {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key) && key.startsWith('supervisor_diary_')) {
                total += localStorage.getItem(key).length * 2; // UTF-16编码
            }
        }
        
        return {
            used: total,
            usedFormatted: this.formatBytes(total),
            limit: 5 * 1024 * 1024, // 5MB
            limitFormatted: '5 MB',
            percentage: (total / (5 * 1024 * 1024) * 100).toFixed(2)
        };
    },
    
    /**
     * 格式化字节大小
     */
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

// 初始化数据管理器
DataManager.init();