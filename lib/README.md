# jsPDF 库配置说明

## 方法一：从 CDN 下载（推荐）

1. 访问以下地址下载 jsPDF 库：
   ```
   https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js
   ```

2. 将下载的文件保存到 `lib/jspdf.min.js`

## 方法二：使用 npm 安装

```bash
npm install jspdf
```

然后从 `node_modules/jspdf/dist/jspdf.umd.min.js` 复制文件到 `lib/` 目录。

## 方法三：直接使用 CDN

在 `index.html` 中将本地引用改为 CDN 引用：

```html
<!-- 删除本地引用 -->
<!-- <script src="lib/jspdf.min.js"></script> -->

<!-- 添加 CDN 引用 -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
```

## 注意事项

- jsPDF 是客户端 PDF 生成库，无需服务器支持
- 中文支持需要额外配置中文字体
- 当前版本支持基本的 PDF 导出功能