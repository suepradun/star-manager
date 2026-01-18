# Star Manager

本地 GitHub 标星项目管理工具，类似 Remu。

## 特性

- 🌟 从 GitHub 获取并管理标星仓库
- 🏷️ 为仓库添加标签和备注
- 🔍 强大的搜索功能（按名称、描述、标签、备注）
- 📊 多种输出格式（表格、列表、JSON）
- 📤 导出为 Markdown 格式
- 💾 本地 JSON 存储，文本编辑器友好
- ⚡ 简洁的 CLI 界面

## 安装

### 从源码安装

```bash
# 克隆仓库
git clone https://github.com/your-username/star-manager.git
cd star-manager

# 安装依赖
npm install

# 构建
npm run build

# 全局安装（可选）
npm link
```

### 直接使用

构建后，可以直接运行：

```bash
node dist/index.js <command>
```

如果已全局安装，可以使用：

```bash
star <command>
```

## 快速开始

### 1. 配置 GitHub Token

首次使用需要设置 GitHub Personal Access Token：

```bash
star config set
```

按照提示输入你的 GitHub Token。

**如何获取 GitHub Token：**
1. 访问 [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. 点击 "Generate new token (classic)"
3. 选择 `public_repo` 权限即可（如需访问私有仓库，选择 `repo`）
4. 复制生成的 token

### 2. 获取标星仓库

从 GitHub 获取所有标星仓库：

```bash
star fetch
```

### 3. 列出仓库

查看所有仓库：

```bash
star list
```

### 4. 添加标签

为仓库添加标签：

```bash
star tag octokit/rest.js --add "cli,github,api"
```

### 5. 添加备注

为仓库添加备注：

```bash
star note octokit/rest.js "GitHub REST API 的官方 JavaScript 客户端"
```

## 命令参考

### `config`

管理应用配置。

```bash
star config [action] [value]
```

**操作类型：**
- `set` - 设置 GitHub Token（交互式）
- `unset` - 清除 GitHub Token
- `reset` - 重置所有配置（清除所有数据）

**示例：**

```bash
# 设置 Token（交互式）
star config set

# 显示当前配置
star config

# 清除 Token
star config unset

# 重置所有配置
star config reset
```

### `fetch`

从 GitHub 获取标星仓库。

```bash
star fetch [options]
```

**选项：**
- `-f, --force` - 强制重新获取（覆盖现有数据）
- `-p, --per-page <number>` - 每页获取数量（默认：100）
- `-v, --verbose` - 显示详细输出

**示例：**

```bash
# 获取所有标星仓库
star fetch

# 获取并显示详细信息
star fetch --verbose

# 每次获取 50 个
star fetch --per-page 50
```

### `list` / `ls`

列出所有仓库。

```bash
star list [options]
```

**选项：**
- `-t, --tag <tag>` - 按标签过滤
- `-l, --language <language>` - 按语言过滤
- `-f, --format <format>` - 输出格式：table, list, json（默认：table）
- `-j, --json` - 以 JSON 格式输出
- `-v, --verbose` - 显示详细输出

**示例：**

```bash
# 列出所有仓库（表格格式）
star list

# 列出所有仓库（列表格式）
star list --format list

# 只看有 "cli" 标签的仓库
star list --tag cli

# 只看 TypeScript 仓库
star list --language TypeScript

# 以 JSON 格式输出
star list --json

# 显示统计信息
star list --verbose
```

### `search` / `s`

搜索仓库。

```bash
star search <query> [options]
```

**选项：**
- `-t, --tag <tag>` - 按标签过滤
- `-l, --language <language>` - 按语言过滤
- `-s, --min-stars <number>` - 最小 Star 数

**示例：**

```bash
# 搜索关键词
star search "api"

# 搜索并过滤标签
star search "github" --tag cli

# 搜索最少 1000 stars 的仓库
star search "framework" --min-stars 1000

# 搜索并过滤语言
star search "react" --language TypeScript
```

### `tag`

为仓库添加或删除标签。

```bash
star tag <repo> [options]
```

**选项：**
- `-a, --add <tags>` - 添加标签（逗号分隔）
- `-r, --remove <tags>` - 删除标签（逗号分隔）
- `-c, --clear` - 清除所有标签
- `-j, --json` - 以 JSON 格式输出

**示例：**

```bash
# 添加标签
star tag octokit/rest.js --add "cli,github,api"

# 删除标签
star tag octokit/rest.js --remove "cli"

# 清除所有标签
star tag octokit/rest.js --clear

# 交互式管理标签
star tag octokit/rest.js
```

### `note`

为仓库添加或修改备注。

```bash
star note <repo> [note] [options]
```

**选项：**
- `-c, --clear` - 清除备注
- `-a, --append` - 追加备注

**示例：**

```bash
# 设置备注
star note octokit/rest.js "GitHub REST API 的官方 JavaScript 客户端"

# 追加备注
star note octokit/rest.js "功能非常强大" --append

# 清除备注
star note octokit/rest.js --clear

# 交互式编辑备注
star note octokit/rest.js
```

### `export`

导出仓库为 Markdown 格式。

```bash
star export [output] [options]
```

**选项：**
- `-t, --tag <tag>` - 按标签导出
- `-s, --sort <sort>` - 排序方式：name, stars, date（默认：date）

**示例：**

```bash
# 导出所有仓库
star export

# 导出到指定文件
star export my-stars.md

# 只导出有 "cli" 标签的仓库
star export --tag cli

# 按 Star 数排序
star export --sort stars

# 导出指定标签并按名称排序
star export cli-tools.md --tag cli --sort name
```

## 数据存储

所有数据存储在本地 JSON 文件中，位置：

- **Windows:** `C:\Users\<用户名>\.star-manager\config.json`
- **macOS/Linux:** `~/.star-manager/config.json`

你可以直接用文本编辑器打开这个文件进行编辑。

### 数据结构

```json
{
  "githubToken": "ghp_xxxxxxxxxxxx",
  "repos": {
    "octokit/rest.js": {
      "id": 123456789,
      "fullName": "octokit/rest.js",
      "name": "rest.js",
      "owner": "octokit",
      "description": "GitHub REST API client for JavaScript",
      "url": "https://github.com/octokit/rest.js",
      "language": "TypeScript",
      "stargazersCount": 640,
      "starredAt": "2024-01-01T00:00:00.000Z",
      "topics": [],
      "tags": ["cli", "github", "api"],
      "note": "GitHub REST API 的官方 JavaScript 客户端"
    }
  },
  "tags": {
    "cli": "#ff6b6b",
    "github": "#4ecdc4"
  },
  "lastUpdated": "2024-01-01T00:00:00.000Z"
}
```

## 常见问题

### Q: GitHub Token 需要什么权限？

A: 最少需要 `public_repo` 权限。如果需要访问私有仓库，需要 `repo` 权限。

### Q: 如何更新标星仓库数据？

A: 重新运行 `star fetch` 命令。它会自动合并现有数据，保留你添加的标签和备注。

### Q: 可以手动编辑配置文件吗？

A: 可以！配置文件是标准的 JSON 格式，可以直接用任何文本编辑器编辑。但请注意：

- 保持 JSON 格式正确
- 仓库的 key 必须是完整的 `owner/repo` 格式
- 编辑后不需要重启，下次命令会自动加载新数据

### Q: 数据会丢失吗？

A: 不会，所有数据都存储在本地。但建议定期备份配置文件。

### Q: 支持私有仓库吗？

A: 支持，但需要配置具有 `repo` 权限的 GitHub Token。

## 开发

```bash
# 开发模式
npm run dev

# 构建
npm run build

# 监听模式
npm run watch
```

## 许可证

MIT

## 致谢

- [Remu](https://github.com/zenghongtu/Remu) - 设计灵感来源
- [Octokit](https://github.com/octokit/rest.js) - GitHub API 客户端
- [Commander.js](https://github.com/tj/commander.js) - CLI 框架

## 贡献

欢迎提交 Issue 和 Pull Request！
