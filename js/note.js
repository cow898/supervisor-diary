// 笔记管理模块

const NoteManager = {
    // 当前编辑的笔记ID
    editingNoteId: null,
    // 当前选中的分类ID
    currentCategoryId: 'all',
    // 当前笔记图片
    currentImages: [],
    
    /**
     * 初始化笔记管理
     */
    init() {
        this.bindEvents();
        this.renderNotes();
    },
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 添加笔记按钮
        const addNoteBtn = document.getElementById('addNoteBtn');
        if (addNoteBtn) {
            addNoteBtn.addEventListener('click', () => this.showAddNoteModal());
        }
        
        // 合并按钮
        const mergeBtn = document.getElementById('mergeBtn');
        if (mergeBtn) {
            mergeBtn.addEventListener('click', () => this.showMergeDialog());
        }
        
        // 保存笔记按钮
        const saveNoteBtn = document.getElementById('saveNoteBtn');
        if (saveNoteBtn) {
            saveNoteBtn.addEventListener('click', () => this.saveNote());
        }
        
        // 关闭模态框按钮
        const modalClose = document.getElementById('modalClose');
        if (modalClose) {
            modalClose.addEventListener('click', () => this.closeNoteModal());
        }
        
        // 添加图片按钮
        const addImageBtn = document.getElementById('addImageBtn');
        if (addImageBtn) {
            addImageBtn.addEventListener('click', () => document.getElementById('imageInput').click());
        }
        
        // 图片文件选择
        const imageInput = document.getElementById('imageInput');
        if (imageInput) {
            imageInput.addEventListener('change', (e) => this.handleImageSelect(e));
        }
        
        // 导出PDF按钮
        const exportPdfBtn = document.getElementById('exportPdfBtn');
        if (exportPdfBtn) {
            exportPdfBtn.addEventListener('click', () => this.exportCurrentNotePdf());
        }
        
        // 点击模态框背景关闭
        const noteModal = document.getElementById('noteModal');
        if (noteModal) {
            noteModal.addEventListener('click', (e) => {
                if (e.target === noteModal) {
                    this.closeNoteModal();
                }
            });
        }
    },
    
    /**
     * 渲染笔记列表
     */
    renderNotes(notes = null) {
        const listContainer = document.getElementById('noteList');
        const emptyState = document.getElementById('emptyState');
        
        if (!listContainer) return;
        
        // 如果没有传入笔记，获取所有笔记
        if (notes === null) {
            notes = DataManager.getAllNotes();
        }
        
        // 按置顶和更新时间排序
        notes.sort((a, b) => {
            if (a.is_pinned && !b.is_pinned) return -1;
            if (!a.is_pinned && b.is_pinned) return 1;
            return new Date(b.updated_at) - new Date(a.updated_at);
        });
        
        // 显示空状态或笔记列表
        if (notes.length === 0) {
            listContainer.innerHTML = '';
            if (emptyState) emptyState.style.display = 'block';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        
        let html = '';
        
        notes.forEach(note => {
            const category = DataManager.getCategoryById(note.category_id);
            const categoryName = category ? category.name : '未分类';
            const preview = truncateText(note.content, 80);
            const imagesCount = note.images ? note.images.length : 0;
            
            html += `
                <div class="note-card" data-id="${note.id}" onclick="NoteManager.showNoteDetail('${note.id}')">
                    <div class="note-card-header">
                        <div class="note-card-title">
                            ${note.is_pinned ? '📌 ' : ''}${escapeHtml(note.title)}
                        </div>
                        <span class="note-card-category">${escapeHtml(categoryName)}</span>
                    </div>
                    <div class="note-card-preview">${escapeHtml(preview)}</div>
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
     * 按分类筛选笔记
     */
    filterByCategory(categoryId) {
        this.currentCategoryId = categoryId;
        
        let notes;
        if (categoryId === 'all') {
            notes = DataManager.getAllNotes();
        } else {
            notes = DataManager.getNotesByCategory(categoryId);
        }
        
        this.renderNotes(notes);
    },
    
    /**
     * 显示添加笔记模态框
     */
    showAddNoteModal() {
        this.editingNoteId = null;
        this.currentImages = [];
        
        // 设置模态框标题
        document.getElementById('modalTitle').textContent = '新建笔记';
        
        // 清空表单
        document.getElementById('noteTitle').value = '';
        document.getElementById('noteContent').value = '';
        
        // 设置分类选项
        const categorySelect = document.getElementById('noteCategory');
        categorySelect.innerHTML = CategoryManager.getCategoryOptions(
            this.currentCategoryId !== 'all' ? this.currentCategoryId : ''
        );
        
        // 清空图片预览
        document.getElementById('imagePreview').innerHTML = '';
        
        // 隐藏导出按钮
        document.getElementById('exportPdfBtn').style.display = 'none';
        
        // 显示模态框
        document.getElementById('noteModal').style.display = 'flex';
        
        // 聚焦标题输入框
        setTimeout(() => {
            document.getElementById('noteTitle').focus();
        }, 100);
    },
    
    /**
     * 显示笔记详情/编辑
     */
    showNoteDetail(id) {
        const note = DataManager.getNoteById(id);
        if (!note) return;
        
        this.editingNoteId = id;
        this.currentImages = note.images ? [...note.images] : [];
        
        // 设置模态框标题
        document.getElementById('modalTitle').textContent = '编辑笔记';
        
        // 填充表单
        document.getElementById('noteTitle').value = note.title;
        document.getElementById('noteContent').value = note.content;
        
        // 设置分类选项
        const categorySelect = document.getElementById('noteCategory');
        categorySelect.innerHTML = CategoryManager.getCategoryOptions(note.category_id);
        
        // 显示图片预览
        this.renderImagePreview();
        
        // 显示导出按钮
        document.getElementById('exportPdfBtn').style.display = 'inline-block';
        
        // 显示模态框
        document.getElementById('noteModal').style.display = 'flex';
    },
    
    /**
     * 关闭笔记模态框
     */
    closeNoteModal() {
        document.getElementById('noteModal').style.display = 'none';
        this.editingNoteId = null;
        this.currentImages = [];
    },
    
    /**
     * 保存笔记
     */
    saveNote() {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const categoryId = document.getElementById('noteCategory').value;
        
        // 验证
        if (!title) {
            showNotification('请输入笔记标题', 'error');
            document.getElementById('noteTitle').focus();
            return;
        }
        
        const noteData = {
            title,
            content,
            category_id: categoryId,
            images: this.currentImages
        };
        
        if (this.editingNoteId) {
            // 更新笔记
            DataManager.updateNote(this.editingNoteId, noteData);
            showNotification('笔记已更新', 'success');
        } else {
            // 添加笔记
            DataManager.addNote(noteData);
            showNotification('笔记已创建', 'success');
        }
        
        // 关闭模态框
        this.closeNoteModal();
        
        // 刷新笔记列表
        this.renderNotes();
    },
    
    /**
     * 处理图片选择
     */
    async handleImageSelect(e) {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            // 检查文件类型
            if (!file.type.startsWith('image/')) {
                showNotification('只能选择图片文件', 'error');
                continue;
            }
            
            // 检查文件大小（限制5MB）
            if (file.size > 5 * 1024 * 1024) {
                showNotification('图片大小不能超过5MB', 'error');
                continue;
            }
            
            try {
                // 转换为Base64
                let base64 = await fileToBase64(file);
                
                // 压缩图片
                base64 = await compressImage(base64, 800, 0.7);
                
                this.currentImages.push(base64);
            } catch (error) {
                console.error('处理图片失败:', error);
                showNotification('图片处理失败', 'error');
            }
        }
        
        // 清空文件输入框
        e.target.value = '';
        
        // 更新预览
        this.renderImagePreview();
    },
    
    /**
     * 渲染图片预览
     */
    renderImagePreview() {
        const previewContainer = document.getElementById('imagePreview');
        if (!previewContainer) return;
        
        if (this.currentImages.length === 0) {
            previewContainer.innerHTML = '';
            return;
        }
        
        let html = '';
        this.currentImages.forEach((image, index) => {
            html += `
                <div class="image-preview-item">
                    <img src="${image}" alt="预览">
                    <button class="remove-image" onclick="NoteManager.removeImage(${index})">✕</button>
                </div>
            `;
        });
        
        previewContainer.innerHTML = html;
    },
    
    /**
     * 移除图片
     */
    removeImage(index) {
        this.currentImages.splice(index, 1);
        this.renderImagePreview();
    },
    
    /**
     * 导出当前笔记为PDF
     */
    exportCurrentNotePdf() {
        if (!this.editingNoteId) return;
        
        const note = DataManager.getNoteById(this.editingNoteId);
        if (!note) return;
        
        ExportManager.exportNoteToPdf(note);
    },
    
    /**
     * 删除笔记
     */
    async deleteNote(id) {
        const note = DataManager.getNoteById(id);
        if (!note) return;
        
        const confirmed = await showConfirm(
            '删除笔记',
            `确定要删除笔记"${note.title}"吗？`
        );
        
        if (!confirmed) return;
        
        DataManager.deleteNote(id);
        
        // 关闭模态框（如果打开）
        this.closeNoteModal();
        
        // 刷新笔记列表
        this.renderNotes();
        
        showNotification('笔记已删除', 'success');
    },
    
    /**
     * 切换笔记置顶
     */
    togglePin(id) {
        DataManager.toggleNotePin(id);
        this.renderNotes();
    },
    
    /**
     * 按日期获取笔记分组
     */
    getNotesByDate() {
        const notes = DataManager.getAllNotes();
        const dateGroups = {};
        
        notes.forEach(note => {
            // 获取日期部分（YYYY-MM-DD）
            const date = note.created_at.split('T')[0];
            
            if (!dateGroups[date]) {
                dateGroups[date] = [];
            }
            dateGroups[date].push(note);
        });
        
        return dateGroups;
    },
    
    /**
     * 显示合并对话框
     */
    showMergeDialog() {
        const dateGroups = this.getNotesByDate();
        const dates = Object.keys(dateGroups).sort().reverse();
        
        // 只显示有多个笔记的日期
        const mergeableDates = dates.filter(date => dateGroups[date].length > 1);
        
        if (mergeableDates.length === 0) {
            showNotification('没有可合并的笔记（需要同一天有多条笔记）', 'info');
            return;
        }
        
        // 创建模态框
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'mergeModal';
        
        let datesHtml = '';
        mergeableDates.forEach(date => {
            const notes = dateGroups[date];
            const formattedDate = this.formatMergeDate(date);
            
            datesHtml += `
                <div class="merge-date-item">
                    <label class="merge-date-label">
                        <input type="checkbox" class="merge-date-checkbox" value="${date}" checked>
                        <span class="merge-date-text">${formattedDate}</span>
                        <span class="merge-date-count">(${notes.length}条笔记)</span>
                    </label>
                    <div class="merge-notes-preview">
                        ${notes.map(n => `<span class="merge-note-tag">${escapeHtml(n.title)}</span>`).join('')}
                    </div>
                </div>
            `;
        });
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>按日期合并笔记</h2>
                    <button class="btn-icon" onclick="NoteManager.closeMergeDialog()">✕</button>
                </div>
                <div class="modal-body">
                    <p class="merge-description">选择要合并的日期，同一天的笔记将合并为一篇文档：</p>
                    <div class="merge-dates-list">
                        ${datesHtml}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="NoteManager.closeMergeDialog()">取消</button>
                    <button class="btn-primary" onclick="NoteManager.executeMerge()">合并选中日期</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    },
    
    /**
     * 关闭合并对话框
     */
    closeMergeDialog() {
        const modal = document.getElementById('mergeModal');
        if (modal) {
            modal.remove();
        }
    },
    
    /**
     * 执行合并
     */
    async executeMerge() {
        const checkboxes = document.querySelectorAll('.merge-date-checkbox:checked');
        
        if (checkboxes.length === 0) {
            showNotification('请至少选择一个日期', 'warning');
            return;
        }
        
        const confirmed = await showConfirm(
            '确认合并',
            `确定要合并选中的 ${checkboxes.length} 个日期的笔记吗？合并后原笔记将被删除。`
        );
        
        if (!confirmed) return;
        
        const dateGroups = this.getNotesByDate();
        let mergedCount = 0;
        
        checkboxes.forEach(checkbox => {
            const date = checkbox.value;
            const notes = dateGroups[date];
            
            if (!notes || notes.length <= 1) return;
            
            // 创建合并后的笔记
            const mergedNote = this.createMergedNote(date, notes);
            
            // 添加合并后的笔记
            DataManager.addNote(mergedNote);
            
            // 删除原笔记
            notes.forEach(note => {
                DataManager.deleteNote(note.id);
            });
            
            mergedCount++;
        });
        
        // 关闭对话框
        this.closeMergeDialog();
        
        // 刷新列表
        this.renderNotes();
        
        showNotification(`已合并 ${mergedCount} 个日期的笔记`, 'success');
    },
    
    /**
     * 创建合并后的笔记
     */
    createMergedNote(date, notes) {
        const formattedDate = this.formatMergeDate(date);
        
        // 按分类排序
        notes.sort((a, b) => {
            const catA = DataManager.getCategoryById(a.category_id);
            const catB = DataManager.getCategoryById(b.category_id);
            return (catA ? catA.sort : 99) - (catB ? catB.sort : 99);
        });
        
        // 合并内容
        let mergedContent = `【${formattedDate} 工作汇总】\n\n`;
        let allImages = [];
        
        notes.forEach((note, index) => {
            const category = DataManager.getCategoryById(note.category_id);
            const categoryName = category ? category.name : '未分类';
            
            mergedContent += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
            mergedContent += `📋 ${categoryName} - ${note.title}\n`;
            mergedContent += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
            
            if (note.content) {
                mergedContent += note.content + '\n\n';
            } else {
                mergedContent += '（无内容）\n\n';
            }
            
            // 收集图片
            if (note.images && note.images.length > 0) {
                allImages = allImages.concat(note.images);
            }
        });
        
        return {
            title: `${formattedDate} 监理工作汇总`,
            content: mergedContent,
            category_id: 'cat_7', // 归类到"其他"
            images: allImages
        };
    },
    
    /**
     * 格式化合并日期
     */
    formatMergeDate(dateStr) {
        const date = new Date(dateStr + 'T00:00:00');
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        
        // 获取星期几
        const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
        const weekDay = weekDays[date.getDay()];
        
        return `${year}年${month}月${day}日 星期${weekDay}`;
    }
};