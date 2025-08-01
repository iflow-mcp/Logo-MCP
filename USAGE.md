# Logo MCP 使用指南

## 快速开始

### 1. 安装Logo MCP

```bash
npm install -g @lucianaib/logo-mcp
```

### 2. 在MCP客户端中配置

#### 对于Cursor/CodeBuddy等支持MCP的编辑器

在MCP配置文件中添加：

```json
{
  "mcpServers": {
    "logo-mcp": {
      "command": "@lucianaib/logo-mcp",
      "args": []
    }
  }
}
```

#### 对于Claude Desktop

在 `claude_desktop_config.json` 中添加：

```json
{
  "mcpServers": {
    "logo-mcp": {
      "command": "npx",
      "args": ["@lucianaib/logo-mcp"]
    }
  }
}
```

## 功能使用示例

### 1. 提取网站Logo

```json
{
  "tool": "extract_logo",
  "arguments": {
    "url": "https://www.google.com",
    "format": "png",
    "size": 256,
    "enhance": true
  }
}
```

**参数说明：**
- `url`: 目标网站URL（必需）
- `format`: 输出格式，支持 `png`、`jpg`、`svg`（可选，默认png）
- `size`: 输出尺寸像素（可选，默认256）
- `enhance`: 是否启用图像增强（可选，默认true）

### 2. 转换为矢量图

```json
{
  "tool": "convert_to_vector",
  "arguments": {
    "imageUrl": "https://example.com/logo.png",
    "threshold": 128,
    "optimize": true
  }
}
```

**参数说明：**
- `imageUrl`: 图像URL或base64数据（必需）
- `threshold`: 矢量化阈值0-255（可选，默认128）
- `optimize`: 是否优化SVG输出（可选，默认true）

### 3. 分析Logo信息

```json
{
  "tool": "analyze_logo",
  "arguments": {
    "url": "https://www.github.com"
  }
}
```

**参数说明：**
- `url`: 要分析的网站URL（必需）

## 支持的网站类型

### 主流网站
- ✅ Google、GitHub、Facebook等大型网站
- ✅ 电商网站（Amazon、淘宝等）
- ✅ 新闻媒体网站
- ✅ 企业官网

### Logo识别方式
- 🔍 Favicon链接 (`<link rel="icon">`)
- 🍎 Apple Touch图标 (`<link rel="apple-touch-icon">`)
- 📱 OpenGraph图像 (`<meta property="og:image">`)
- 🎨 CSS类名识别 (`.logo`, `#logo`, `.brand`等)
- 🏢 品牌相关图像

## 输出格式

### PNG格式
- 支持透明背景
- 高质量输出
- 适合大多数用途

### JPG格式
- 较小文件大小
- 适合网络传输
- 不支持透明背景

### SVG格式
- 矢量格式，无限缩放
- 文件大小小
- 适合图标使用

## 高级功能

### 图像增强
当检测到Logo尺寸较小时，系统会自动：
- 🔍 超分辨率放大
- ✨ 锐化处理
- 🎨 色彩优化
- 🧹 噪点减少

### 智能选择
系统会自动评估多个Logo候选：
- 📏 尺寸适中性
- 🔲 长宽比合理性
- 🎯 类型权重
- ✅ 图像质量

### 错误处理
- 🌐 网络超时重试
- 🖼️ 损坏图像过滤
- 📝 友好错误提示
- 🔄 自动降级处理

## 常见问题

### Q: 为什么某些网站无法提取Logo？
A: 可能的原因：
- 网站没有设置标准的Logo标签
- 网站使用了反爬虫机制
- Logo是通过JavaScript动态加载的
- 网络连接问题

### Q: 如何提高Logo提取成功率？
A: 建议：
- 使用完整的URL（包含https://）
- 尝试不同的参数组合
- 检查网站是否可正常访问
- 对于复杂网站，可能需要多次尝试

### Q: 矢量转换效果不理想怎么办？
A: 可以调整参数：
- 降低`threshold`值（如100）获得更多细节
- 提高`threshold`值（如180）获得更简洁的效果
- 启用`optimize`选项压缩文件大小

### Q: 支持批量处理吗？
A: 当前版本不直接支持批量处理，但可以通过脚本调用多次实现。

## 性能优化建议

### 1. 合理设置参数
- 根据用途选择合适的尺寸
- 小图标使用128px，大Logo使用512px
- 网络传输优先选择JPG格式

### 2. 缓存机制
- 相同URL的Logo会被缓存
- 避免短时间内重复请求

### 3. 超时设置
- 默认10秒超时
- 网络较慢时可能需要重试

## 开发者集成

### Node.js项目集成

```javascript
import { spawn } from 'child_process';

function extractLogo(url) {
  return new Promise((resolve, reject) => {
    const mcp = spawn('logo-mcp');
    
    const request = {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'extract_logo',
        arguments: { url }
      }
    };
    
    mcp.stdin.write(JSON.stringify(request) + '\n');
    
    mcp.stdout.on('data', (data) => {
      const response = JSON.parse(data.toString());
      resolve(response.result);
    });
    
    mcp.stderr.on('data', (data) => {
      reject(new Error(data.toString()));
    });
  });
}
```

### Python项目集成

```python
import subprocess
import json

def extract_logo(url):
    process = subprocess.Popen(
        ['logo-mcp'],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )
    
    request = {
        'jsonrpc': '2.0',
        'id': 1,
        'method': 'tools/call',
        'params': {
            'name': 'extract_logo',
            'arguments': {'url': url}
        }
    }
    
    stdout, stderr = process.communicate(json.dumps(request))
    
    if stderr:
        raise Exception(stderr)
    
    return json.loads(stdout)
```

## 更新日志

### v1.0.0
- ✨ 初始版本发布
- 🎯 支持多种Logo提取方式
- 🖼️ 图像处理和格式转换
- ⚡ 矢量转换功能
- 📝 完整的错误处理

## 贡献与支持

- 📝 [GitHub仓库](https://github.com/lfrbmw/Logo-MCP)
- 🐛 [问题反馈](https://github.com/lfrbmw/Logo-MCP/issues)
- 💡 [功能建议](https://github.com/lfrbmw/Logo-MCP/discussions)

---

**Logo MCP** - 让Logo提取变得简单智能 🚀