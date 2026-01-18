import express, { Request, Response } from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { StorageService } from './services/storage.js';
import { FetchCommand } from './commands/fetch.js';
import { ExportCommand } from './commands/export.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3000;
const storage = new StorageService();

app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'web')));

// API 路由

// 获取配置
app.get('/api/config', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const maskedConfig = {
      ...config,
      githubToken: config.githubToken
        ? config.githubToken.substring(0, 4) + '****' + config.githubToken.substring(config.githubToken.length - 4)
        : undefined,
    };
    res.json({ success: true, data: maskedConfig });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 更新配置
app.post('/api/config', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    if (req.body.githubToken) {
      config.githubToken = req.body.githubToken;
    }
    await storage.write(config);
    res.json({ success: true, message: '配置已更新' });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 获取所有仓库
app.get('/api/repos', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const repos: any[] = Object.values(config.repos);

    // 过滤
    let filteredRepos: any[] = repos;
    if (req.query.tag) {
      filteredRepos = filteredRepos.filter((repo: any) =>
        repo.tags && (repo.tags as string[]).includes(req.query.tag as string)
      );
    }
    if (req.query.language) {
      filteredRepos = filteredRepos.filter((repo: any) =>
        repo.language?.toLowerCase() === req.query.language
      );
    }
    if (req.query.search) {
      const query = (req.query.search as string).toLowerCase();
      filteredRepos = filteredRepos.filter((repo: any) =>
        repo.fullName.toLowerCase().includes(query) ||
        (repo.description && repo.description.toLowerCase().includes(query)) ||
        (repo.note && repo.note.toLowerCase().includes(query)) ||
        (repo.tags && (repo.tags as string[]).some((tag: string) => tag.toLowerCase().includes(query)))
      );
    }

    // 排序
    const sortBy = req.query.sort || 'date-desc';
    filteredRepos.sort((a: any, b: any) => {
      switch (sortBy) {
        case 'name':
        case 'name-asc':
          return a.fullName.localeCompare(b.fullName);
        case 'name-desc':
          return b.fullName.localeCompare(a.fullName);
        case 'stars':
        case 'stars-desc':
          return b.stargazersCount - a.stargazersCount;
        case 'stars-asc':
          return a.stargazersCount - b.stargazersCount;
        case 'date-desc':
          return new Date(b.starredAt).getTime() - new Date(a.starredAt).getTime(); // 倒序：最新的在前
        case 'date-asc':
          return new Date(a.starredAt).getTime() - new Date(b.starredAt).getTime(); // 正序：最旧的在前
        default:
          return 0;
      }
    });

    // 分页
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const paginatedRepos = filteredRepos.slice(start, end);

    res.json({
      success: true,
      data: {
        repos: paginatedRepos,
        total: filteredRepos.length,
        page,
        pageSize,
        totalPages: Math.ceil(filteredRepos.length / pageSize),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 获取单个仓库
app.get('/api/repos/:fullName', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const fullName = req.params.fullName as string;
    const repo = (config.repos as any)[fullName];
    if (repo) {
      res.json({ success: true, data: repo });
    } else {
      res.status(404).json({ success: false, error: '仓库不存在' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 更新标签
app.put('/api/repos/:fullName/tags', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const fullName = req.params.fullName as string;
    const repo = (config.repos as any)[fullName];
    if (repo) {
      repo.tags = req.body.tags || [];
      await storage.write(config);
      res.json({ success: true, message: '标签已更新', data: repo.tags });
    } else {
      res.status(404).json({ success: false, error: '仓库不存在' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 重命名标签
app.put('/api/tags/:tagName', async (req: Request, res: Response) => {
  try {
    const oldName = req.params.tagName as string;
    const newName = req.body.newName;

    if (!newName) {
      return res.status(400).json({ success: false, error: '新标签名不能为空' });
    }

    await storage.init();
    const config = await storage.read();
    let updatedCount = 0;

    Object.values(config.repos).forEach((repo: any) => {
      if (repo.tags && repo.tags.includes(oldName)) {
        // 移除旧标签
        repo.tags = repo.tags.filter((t: string) => t !== oldName);
        // 添加新标签（如果不存在）
        if (!repo.tags.includes(newName)) {
          repo.tags.push(newName);
        }
        updatedCount++;
      }
    });

    // 更新标签颜色配置（如果有）
    if (config.tags && config.tags[oldName]) {
      config.tags[newName] = config.tags[oldName];
      delete config.tags[oldName];
    }

    await storage.write(config);
    res.json({ success: true, message: `已将标签 "${oldName}" 重命名为 "${newName}"，更新了 ${updatedCount} 个仓库` });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 删除标签
app.delete('/api/tags/:tagName', async (req: Request, res: Response) => {
  try {
    const tagName = req.params.tagName as string;
    await storage.init();
    const config = await storage.read();
    let updatedCount = 0;

    Object.values(config.repos).forEach((repo: any) => {
      if (repo.tags && repo.tags.includes(tagName)) {
        repo.tags = repo.tags.filter((t: string) => t !== tagName);
        updatedCount++;
      }
    });

    // 删除标签配置
    if (config.tags && config.tags[tagName]) {
      delete config.tags[tagName];
    }

    await storage.write(config);
    res.json({ success: true, message: `已删除标签 "${tagName}"，更新了 ${updatedCount} 个仓库` });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 更新备注
app.put('/api/repos/:fullName/note', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const fullName = req.params.fullName as string;
    const repo = (config.repos as any)[fullName];
    if (repo) {
      repo.note = req.body.note || '';
      await storage.write(config);
      res.json({ success: true, message: '备注已更新', data: repo.note });
    } else {
      res.status(404).json({ success: false, error: '仓库不存在' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 获取标星仓库
app.post('/api/fetch', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const cmd = new FetchCommand(config.githubToken);
    await cmd.execute({});
    res.json({ success: true, message: '获取成功' });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 导出
app.post('/api/export', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const cmd = new ExportCommand();
    const outputFile = `starred-repos-${Date.now()}.md`;
    await cmd.execute(outputFile, req.body.tag, req.body.sort);
    res.json({ success: true, message: '导出成功', data: { file: outputFile } });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 获取统计信息
app.get('/api/stats', async (req: Request, res: Response) => {
  try {
    await storage.init();
    const config = await storage.read();
    const repos = Object.values(config.repos);

    const tags: Record<string, number> = {};
    const languages = new Set<string>();
    let totalStars = 0;

    for (const repo of repos) {
      if (repo.tags) {
        (repo.tags as string[]).forEach((tag) => {
          tags[tag] = (tags[tag] || 0) + 1;
        });
      }
      if (repo.language) languages.add(repo.language);
      totalStars += repo.stargazersCount;
    }

    res.json({
      success: true,
      data: {
        totalRepos: repos.length,
        totalTags: Object.keys(tags).length,
        totalLanguages: languages.size,
        totalStars,
        tags: tags,
        languages: Array.from(languages).sort(),
        lastUpdated: config.lastUpdated,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                              ║
║         🚀 Star Manager Web 界面已启动！                      ║
║                                                              ║
╚════════════════════════════════════════════════════════════╝

📱 访问地址：http://localhost:${PORT}

功能说明：
  📋 查看所有标星仓库
  🔍 搜索和过滤仓库
  🏷️ 管理标签
  📝 编辑备注
  📤 导出 Markdown

按 Ctrl+C 停止服务器

  `);
});
