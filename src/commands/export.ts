import fs from 'fs/promises';
import path from 'path';
import { StorageService } from '../services/storage.js';
import { FormatService } from '../utils/format.js';
import { RepoData } from '../types/index.js';

/**
 * Export 命令处理器
 * 导出仓库为 Markdown 格式
 */
export class ExportCommand {
  private storage: StorageService;

  constructor(configPath?: string) {
    this.storage = new StorageService(configPath);
  }

  /**
   * 执行 export 命令
   * @param outputFile 输出文件路径
   * @param tagFilter 标签过滤
   * @param sortBy 排序方式
   */
  async execute(outputFile?: string, tagFilter?: string, sortBy: 'name' | 'stars' | 'date' = 'date'): Promise<void> {
    try {
      await this.storage.init();
      const config = await this.storage.read();

      let repos = Object.values(config.repos);

      if (repos.length === 0) {
        FormatService.warn('还没有任何仓库');
        FormatService.info('使用 "star fetch" 命令从 GitHub 获取标星仓库');
        return;
      }

      // 标签过滤
      if (tagFilter) {
        repos = repos.filter((repo) =>
          repo.tags && repo.tags.includes(tagFilter)
        );

        if (repos.length === 0) {
          FormatService.warn(`没有找到标签为 "${tagFilter}" 的仓库`);
          return;
        }
      }

      // 排序
      repos = this.sortRepos(repos, sortBy);

      // 生成 Markdown 内容
      const markdown = this.generateMarkdown(repos, tagFilter);

      // 确定输出文件
      let filePath: string;
      if (outputFile) {
        filePath = outputFile;
      } else {
        const fileName = tagFilter
          ? `starred-repos-${tagFilter}.md`
          : 'starred-repos.md';
        filePath = path.join(process.cwd(), fileName);
      }

      // 写入文件
      await fs.writeFile(filePath, markdown, 'utf-8');
      FormatService.success(`已导出到: ${filePath}`);
      FormatService.info(`共 ${repos.length} 个仓库`);
    } catch (error) {
      FormatService.error(`执行失败: ${error}`);
    }
  }

  /**
   * 排序仓库
   * @param repos 仓库列表
   * @param sortBy 排序方式
   * @returns 排序后的仓库列表
   */
  private sortRepos(repos: RepoData[], sortBy: string): RepoData[] {
    const sorted = [...repos];

    switch (sortBy) {
      case 'name':
        sorted.sort((a, b) => a.fullName.localeCompare(b.fullName));
        break;
      case 'stars':
        sorted.sort((a, b) => b.stargazersCount - a.stargazersCount);
        break;
      case 'date':
      default:
        sorted.sort((a, b) =>
          new Date(b.starredAt).getTime() - new Date(a.starredAt).getTime()
        );
        break;
    }

    return sorted;
  }

  /**
   * 生成 Markdown 内容
   * @param repos 仓库列表
   * @param tagFilter 标签过滤
   * @returns Markdown 字符串
   */
  private generateMarkdown(repos: RepoData[], tagFilter?: string): string {
    let markdown = `# GitHub 标星仓库\n\n`;

    if (tagFilter) {
      markdown += `> 标签: ${tagFilter}\n\n`;
    }

    markdown += `更新时间: ${new Date().toLocaleString('zh-CN')}\n\n`;
    markdown += `---\n\n`;

    // 按标签分组
    const grouped = this.groupByTags(repos);

    // 未标签的仓库
    const untagged = repos.filter((repo) => !repo.tags || repo.tags.length === 0);

    if (grouped.size > 0) {
      for (const [tag, tagRepos] of grouped.entries()) {
        markdown += `## ${tag}\n\n`;

        for (const repo of tagRepos) {
          markdown += this.repoToMarkdown(repo);
          markdown += '\n';
        }

        markdown += '---\n\n';
      }
    }

    // 添加未标签的仓库
    if (untagged.length > 0) {
      markdown += '## 未分类\n\n';

      for (const repo of untagged) {
        markdown += this.repoToMarkdown(repo);
        markdown += '\n';
      }

      markdown += '---\n\n';
    }

    // 统计信息
    markdown += `## 统计\n\n`;
    markdown += `- 总数: ${repos.length}\n`;
    markdown += `- 标签数: ${grouped.size}\n`;
    markdown += `- 未分类: ${untagged.length}\n\n`;

    return markdown;
  }

  /**
   * 将仓库转换为 Markdown 格式
   * @param repo 仓库信息
   * @returns Markdown 字符串
   */
  private repoToMarkdown(repo: RepoData): string {
    let md = `### [${repo.fullName}](${repo.url})\n\n`;

    if (repo.description) {
      md += `${repo.description}\n\n`;
    }

    md += `- ⭐ Stars: ${repo.stargazersCount}\n`;
    if (repo.language) {
      md += `- 📝 Language: ${repo.language}\n`;
    }
    md += `- 📅 Starred: ${new Date(repo.starredAt).toLocaleDateString('zh-CN')}\n`;

    if (repo.tags && repo.tags.length > 0) {
      md += `- 🏷️ Tags: ${repo.tags.join(', ')}\n`;
    }

    if (repo.note) {
      md += `\n> **备注:** ${repo.note}\n`;
    }

    return md;
  }

  /**
   * 按标签分组仓库
   * @param repos 仓库列表
   * @returns 按标签分组的仓库
   */
  private groupByTags(repos: RepoData[]): Map<string, RepoData[]> {
    const grouped = new Map<string, RepoData[]>();

    for (const repo of repos) {
      if (repo.tags && repo.tags.length > 0) {
        for (const tag of repo.tags) {
          if (!grouped.has(tag)) {
            grouped.set(tag, []);
          }
          grouped.get(tag)!.push(repo);
        }
      }
    }

    return grouped;
  }
}
