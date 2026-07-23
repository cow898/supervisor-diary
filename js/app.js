// 应用入口模块

const App = {
    // 当前页面
    currentPage: 'noteListPage',
    
    /**
     * 初始化应用
     */
    init() {
        console.log('监理日记APP初始化...');
        
        // 初始化数据管理器
        DataManager.init();
        
        // 初始化各模块
        CategoryManager.init();
        NoteManager.init();
        SearchManager.init();
        ExportManager.init();
        
        // 绑定全局事件
        this.bindGlobalEvents();
        
        // 检查是否是首次使用
        this.checkFirstRun();
        
        console.log('监理日记APP初始化完成');
    },
    
    /**
     * 绑定全局事件
     */
    bindGlobalEvents() {
        // 底部导航
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const pageId = e.currentTarget.dataset.page;
                this.navigateTo(pageId);
            });
        });
        
        // 设置按钮
        const settingsToggle = document.getElementById('settingsToggle');
        if (settingsToggle) {
            settingsToggle.addEventListener('click', () => {
                this.navigateTo('settingsPage');
            });
        }
        
        // 清除数据按钮
        const clearDataBtn = document.getElementById('clearDataBtn');
        if (clearDataBtn) {
            clearDataBtn.addEventListener('click', () => this.clearAllData());
        }
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + N: 新建笔记
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                NoteManager.showAddNoteModal();
            }
            
            // Ctrl/Cmd + F: 打开搜索
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault();
                SearchManager.openSearch();
            }
            
            // Escape: 关闭模态框
            if (e.key === 'Escape') {
                NoteManager.closeNoteModal();
                SearchManager.closeSearch();
            }
        });
    },
    
    /**
     * 页面导航
     */
    navigateTo(pageId) {
        // 隐藏所有页面
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
            page.style.display = 'none';
        });
        
        // 显示目标页面
        const targetPage = document.getElementById(pageId);
        if (targetPage) {
            targetPage.classList.add('active');
            targetPage.style.display = 'block';
        }
        
        // 更新导航状态
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === pageId) {
                item.classList.add('active');
            }
        });
        
        // 更新当前页面
        this.currentPage = pageId;
        
        // 根据页面执行特定操作
        switch (pageId) {
            case 'noteListPage':
                NoteManager.renderNotes();
                CategoryManager.renderCategoryFilter();
                break;
            case 'categoryPage':
                CategoryManager.renderCategories();
                break;
            case 'settingsPage':
                this.renderSettings();
                break;
        }
        
        // 关闭搜索（如果打开）
        if (SearchManager.isSearchOpen) {
            SearchManager.closeSearch();
        }
    },
    
    /**
     * 渲染设置页面
     */
    renderSettings() {
        const settingsPage = document.getElementById('settingsPage');
        if (!settingsPage) return;
        
        const storageUsage = DataManager.getStorageUsage();
        const notesCount = DataManager.getNotesCount();
        const categoriesCount = DataManager.getAllCategories().length;
        
        settingsPage.innerHTML = `
            <div class="page-header">
                <h2>设置</h2>
            </div>
            <div class="settings-list">
                <div class="settings-item">
                    <span class="settings-label">关于</span>
                    <span class="settings-value">监理日记 v1.0</span>
                </div>
                <div class="settings-item">
                    <span class="settings-label">笔记数量</span>
                    <span class="settings-value">${notesCount} 条</span>
                </div>
                <div class="settings-item">
                    <span class="settings-label">分类数量</span>
                    <span class="settings-value">${categoriesCount} 个</span>
                </div>
                <div class="settings-item">
                    <span class="settings-label">存储使用</span>
                    <span class="settings-value">${storageUsage.usedFormatted} / ${storageUsage.limitFormatted} (${storageUsage.percentage}%)</span>
                </div>
                <div class="settings-item">
                    <span class="settings-label">导出所有笔记</span>
                    <button class="btn-secondary" onclick="ExportManager.exportAllNotes()">导出PDF</button>
                </div>
                <div class="settings-item">
                    <span class="settings-label">重置分类</span>
                    <button class="btn-secondary" onclick="App.resetCategories()">重置为默认</button>
                </div>
                <div class="settings-item">
                    <span class="settings-label">清除所有数据</span>
                    <button class="btn-danger" onclick="App.clearAllData()">清除</button>
                </div>
            </div>
        `;
    },
    
    /**
     * 检查首次运行
     */
    checkFirstRun() {
        const settings = localStorage.getItem(DataManager.KEYS.SETTINGS);
        if (settings) {
            const parsed = JSON.parse(settings);
            if (parsed.initialized) {
                return; // 已经初始化过
            }
        }
        
        // 首次运行，显示欢迎信息
        this.showWelcomeMessage();
    },
    
    /**
     * 显示欢迎信息
     */
    showWelcomeMessage() {
        showNotification('欢迎使用监理日记APP！点击右下角 + 按钮创建第一条笔记', 'info', 5000);
    },
    
    /**
     * 清除所有数据
     */
    async clearAllData() {
        const confirmed = await showConfirm(
            '清除所有数据',
            '确定要清除所有数据吗？此操作不可撤销！'
        );
        
        if (!confirmed) return;
        
        DataManager.clearAllData();
        
        // 刷新当前页面
        this.navigateTo(this.currentPage);
        
        showNotification('所有数据已清除', 'success');
    },
    
    /**
     * 重置分类
     */
    async resetCategories() {
        const confirmed = await showConfirm(
            '重置分类',
            '确定要重置分类为默认吗？自定义分类将被删除。'
        );
        
        if (!confirmed) return;
        
        DataManager.resetCategories();
        
        // 刷新页面
        this.navigateTo(this.currentPage);
        
        showNotification('分类已重置为默认', 'success');
    }
};

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    App.init();
    
    // 注册Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/service-worker.js')
            .then(registration => {
                console.log('ServiceWorker注册成功:', registration.scope);
            })
            .catch(error => {
                console.log('ServiceWorker注册失败:', error);
            });
    }
});