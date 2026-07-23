// PDF导出模块

const ExportManager = {
    /**
     * 初始化导出管理
     */
    init() {
        // 检查jsPDF是否可用
        this.checkJsPdfAvailability();
    },
    
    /**
     * 检查jsPDF是否可用
     */
    checkJsPdfAvailability() {
        if (typeof window.jspdf === 'undefined' && typeof jsPDF === 'undefined') {
            console.warn('jsPDF库未加载，PDF导出功能将不可用');
        }
    },
    
    /**
     * 获取jsPDF实例
     */
    getJsPdf() {
        if (typeof window.jspdf !== 'undefined') {
            return window.jspdf.jsPDF;
        }
        if (typeof jsPDF !== 'undefined') {
            return jsPDF;
        }
        return null;
    },
    
    /**
     * 使用html2canvas方式导出PDF（支持中文）
     */
    async exportNoteToPdf(note) {
        const JsPdf = this.getJsPdf();
        
        if (!JsPdf) {
            showNotification('PDF导出库未加载，请检查网络连接', 'error');
            return;
        }
        
        if (typeof html2canvas === 'undefined') {
            showNotification('html2canvas库未加载，请检查网络连接', 'error');
            return;
        }
        
        try {
            showNotification('正在生成PDF...', 'info');
            
            // 获取分类信息
            const category = DataManager.getCategoryById(note.category_id);
            const categoryName = category ? category.name : '未分类';
            
            // 创建临时HTML元素用于渲染
            const tempDiv = document.createElement('div');
            tempDiv.style.position = 'absolute';
            tempDiv.style.left = '-9999px';
            tempDiv.style.top = '0';
            tempDiv.style.width = '800px';
            tempDiv.style.padding = '40px';
            tempDiv.style.backgroundColor = '#ffffff';
            tempDiv.style.fontFamily = 'Microsoft YaHei, SimSun, Arial, sans-serif';
            
            // 构建HTML内容
            let imagesHtml = '';
            if (note.images && note.images.length > 0) {
                imagesHtml = '<div style="margin-top: 30px;">';
                imagesHtml += '<h3 style="font-size: 16px; margin-bottom: 15px; color: #333;">附件图片：</h3>';
                note.images.forEach((img, index) => {
                    imagesHtml += `
                        <div style="margin-bottom: 20px;">
                            <img src="${img}" style="max-width: 100%; max-height: 400px; border: 1px solid #ddd; border-radius: 4px;">
                            <p style="font-size: 12px; color: #888; margin-top: 5px;">图片 ${index + 1}</p>
                        </div>
                    `;
                });
                imagesHtml += '</div>';
            }
            
            // 处理内容中的换行
            const contentHtml = note.content 
                ? note.content.split('\n').map(line => {
                    if (line.trim() === '') {
                        return '<br>';
                    }
                    return `<p style="margin: 8px 0;">${this.escapeHtml(line)}</p>`;
                }).join('')
                : '<p style="color: #999;">（无内容）</p>';
            
            tempDiv.innerHTML = `
                <div style="margin-bottom: 30px;">
                    <h1 style="font-size: 24px; color: #333; margin-bottom: 15px; border-bottom: 2px solid #1976D2; padding-bottom: 10px;">
                        ${this.escapeHtml(note.title)}
                    </h1>
                    <div style="display: flex; gap: 30px; font-size: 14px; color: #666;">
                        <span>分类: ${this.escapeHtml(categoryName)}</span>
                        <span>创建时间: ${formatDateTime(note.created_at)}</span>
                        <span>更新时间: ${formatDateTime(note.updated_at)}</span>
                    </div>
                </div>
                <div style="font-size: 14px; line-height: 1.8; color: #333;">
                    ${contentHtml}
                </div>
                ${imagesHtml}
                <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #999; text-align: center;">
                    由监理日记APP生成
                </div>
            `;
            
            document.body.appendChild(tempDiv);
            
            // 使用html2canvas渲染
            const canvas = await html2canvas(tempDiv, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff'
            });
            
            // 移除临时元素
            document.body.removeChild(tempDiv);
            
            // 创建PDF
            const doc = new JsPdf('p', 'mm', 'a4');
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 10;
            const contentWidth = pageWidth - margin * 2;
            
            // 计算图片尺寸
            const imgWidth = contentWidth;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            // 如果内容超过一页，需要分页
            let heightLeft = imgHeight;
            let position = margin;
            
            // 添加第一页
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            doc.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
            heightLeft -= (pageHeight - margin * 2);
            
            // 添加剩余页
            while (heightLeft > 0) {
                position -= (pageHeight - margin * 2);
                doc.addPage();
                doc.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
                heightLeft -= (pageHeight - margin * 2);
            }
            
            // 保存PDF
            const fileName = this.sanitizeFileName(note.title) + '.pdf';
            doc.save(fileName);
            
            showNotification('PDF导出成功', 'success');
            
        } catch (error) {
            console.error('PDF导出失败:', error);
            showNotification('PDF导出失败: ' + error.message, 'error');
        }
    },
    
    /**
     * HTML转义
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },
    
    /**
     * 导出多条笔记为PDF
     */
    async exportMultipleNotesToPdf(notes, title = '笔记合集') {
        const JsPdf = this.getJsPdf();
        
        if (!JsPdf) {
            showNotification('PDF导出库未加载，请检查网络连接', 'error');
            return;
        }
        
        if (typeof html2canvas === 'undefined') {
            showNotification('html2canvas库未加载，请检查网络连接', 'error');
            return;
        }
        
        try {
            showNotification('正在生成PDF...', 'info');
            
            // 创建临时HTML元素
            const tempDiv = document.createElement('div');
            tempDiv.style.position = 'absolute';
            tempDiv.style.left = '-9999px';
            tempDiv.style.top = '0';
            tempDiv.style.width = '800px';
            tempDiv.style.padding = '40px';
            tempDiv.style.backgroundColor = '#ffffff';
            tempDiv.style.fontFamily = 'Microsoft YaHei, SimSun, Arial, sans-serif';
            
            // 构建封面
            let coverHtml = `
                <div style="text-align: center; padding: 100px 0;">
                    <h1 style="font-size: 32px; color: #333; margin-bottom: 20px;">${this.escapeHtml(title)}</h1>
                    <p style="font-size: 18px; color: #666;">共 ${notes.length} 条笔记</p>
                    <p style="font-size: 14px; color: #999; margin-top: 10px;">导出时间: ${formatDateTime(new Date().toISOString())}</p>
                </div>
                <div style="page-break-before: always;"></div>
            `;
            
            // 构建笔记内容
            let notesHtml = '';
            notes.forEach((note, index) => {
                const category = DataManager.getCategoryById(note.category_id);
                const categoryName = category ? category.name : '未分类';
                
                let imagesHtml = '';
                if (note.images && note.images.length > 0) {
                    imagesHtml = '<div style="margin-top: 20px;">';
                    note.images.forEach((img, imgIndex) => {
                        imagesHtml += `
                            <div style="margin-bottom: 15px;">
                                <img src="${img}" style="max-width: 100%; max-height: 300px; border: 1px solid #ddd; border-radius: 4px;">
                            </div>
                        `;
                    });
                    imagesHtml += '</div>';
                }
                
                const contentHtml = note.content 
                    ? note.content.split('\n').map(line => {
                        if (line.trim() === '') {
                            return '<br>';
                        }
                        return `<p style="margin: 6px 0;">${this.escapeHtml(line)}</p>`;
                    }).join('')
                    : '<p style="color: #999;">（无内容）</p>';
                
                notesHtml += `
                    <div style="margin-bottom: 40px; ${index > 0 ? 'page-break-before: always;' : ''}">
                        <h2 style="font-size: 20px; color: #333; margin-bottom: 10px; border-bottom: 2px solid #1976D2; padding-bottom: 8px;">
                            ${index + 1}. ${this.escapeHtml(note.title)}
                        </h2>
                        <div style="font-size: 12px; color: #666; margin-bottom: 15px;">
                            <span>分类: ${this.escapeHtml(categoryName)}</span> | 
                            <span>${formatDateTime(note.updated_at)}</span>
                        </div>
                        <div style="font-size: 14px; line-height: 1.8; color: #333;">
                            ${contentHtml}
                        </div>
                        ${imagesHtml}
                    </div>
                `;
            });
            
            tempDiv.innerHTML = coverHtml + notesHtml;
            document.body.appendChild(tempDiv);
            
            // 使用html2canvas渲染
            const canvas = await html2canvas(tempDiv, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff'
            });
            
            document.body.removeChild(tempDiv);
            
            // 创建PDF
            const doc = new JsPdf('p', 'mm', 'a4');
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 10;
            const contentWidth = pageWidth - margin * 2;
            
            const imgWidth = contentWidth;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            let heightLeft = imgHeight;
            let position = margin;
            
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            doc.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
            heightLeft -= (pageHeight - margin * 2);
            
            while (heightLeft > 0) {
                position -= (pageHeight - margin * 2);
                doc.addPage();
                doc.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
                heightLeft -= (pageHeight - margin * 2);
            }
            
            const fileName = this.sanitizeFileName(title) + '.pdf';
            doc.save(fileName);
            
            showNotification(`已导出 ${notes.length} 条笔记`, 'success');
            
        } catch (error) {
            console.error('批量导出失败:', error);
            showNotification('批量导出失败: ' + error.message, 'error');
        }
    },
    
    /**
     * 导出分类笔记
     */
    exportCategoryNotes(categoryId) {
        const category = DataManager.getCategoryById(categoryId);
        if (!category) {
            showNotification('分类不存在', 'error');
            return;
        }
        
        const notes = DataManager.getNotesByCategory(categoryId);
        if (notes.length === 0) {
            showNotification('该分类下没有笔记', 'warning');
            return;
        }
        
        this.exportMultipleNotesToPdf(notes, `${category.name} - 笔记合集`);
    },
    
    /**
     * 导出所有笔记
     */
    exportAllNotes() {
        const notes = DataManager.getAllNotes();
        if (notes.length === 0) {
            showNotification('没有笔记可导出', 'warning');
            return;
        }
        
        this.exportMultipleNotesToPdf(notes, '监理日记 - 全部笔记');
    },
    
    /**
     * 清理文件名中的非法字符
     */
    sanitizeFileName(fileName) {
        return fileName
            .replace(/[<>:"/\\|?*]/g, '_')
            .replace(/\s+/g, '_')
            .substring(0, 100);
    },
    
    /**
     * 导出为文本格式
     */
    exportToText(note) {
        let content = '';
        
        content += `标题: ${note.title}\n`;
        
        const category = DataManager.getCategoryById(note.category_id);
        const categoryName = category ? category.name : '未分类';
        content += `分类: ${categoryName}\n`;
        content += `创建时间: ${formatDateTime(note.created_at)}\n`;
        content += `更新时间: ${formatDateTime(note.updated_at)}\n`;
        content += '\n---\n\n';
        
        if (note.content) {
            content += note.content;
        } else {
            content += '（无内容）';
        }
        
        if (note.images && note.images.length > 0) {
            content += `\n\n---\n附件: ${note.images.length} 张图片\n`;
        }
        
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = this.sanitizeFileName(note.title) + '.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showNotification('文本导出成功', 'success');
    }
};