import inquirer from 'inquirer';
import chalk from 'chalk';
import { StorageService } from '../services/storage.js';
import { FormatService } from '../utils/format.js';
import { RepoData, TagOptions } from '../types/index.js';

/**
 * Tag 命令处理器
 * 为仓库添加或删除标签
 */
export class TagCommand {
  private storage: StorageService;

  constructor(configPath?: string) {
    this.storage = new StorageService(configPath);
  }

  /**
   * 执行 tag 命令
   * @param repoFullName 仓库全名
   * @param options 命令选项
   */
  async execute(repoFullName: string, options: TagOptions): Promise<void> {
    try {
      await this.storage.init();
      const config = await this.storage.read();

      const repo = config.repos[repoFullName];

      if (!repo) {
        FormatService.error(`未找到仓库: ${repoFullName}`);
        FormatService.info('使用 "star list" 查看所有仓库');
        return;
      }

      // 显示当前仓库信息
      if (!options.json) {
        FormatService.formatRepoDetail(repo);
      }

      // 清除所有标签
      if (options.clear) {
        repo.tags = [];
        await this.storage.write(config);
        FormatService.success(`已清除 ${repoFullName} 的所有标签`);
        return;
      }

      // 添加标签
      if (options.add) {
        const tags = options.add.split(',').map((t) => t.trim());

        if (!repo.tags) {
          repo.tags = [];
        }

        for (const tag of tags) {
          if (!repo.tags.includes(tag)) {
            repo.tags.push(tag);
          }
        }

        await this.storage.write(config);
        FormatService.success(`已添加标签: ${tags.join(', ')}`);
        this.displayTags(repo);
        return;
      }

      // 删除标签
      if (options.remove) {
        const tags = options.remove.split(',').map((t) => t.trim());

        if (!repo.tags) {
          FormatService.warn('该仓库没有标签');
          return;
        }

        repo.tags = repo.tags.filter((tag) => !tags.includes(tag));
        await this.storage.write(config);
        FormatService.success(`已删除标签: ${tags.join(', ')}`);
        this.displayTags(repo);
        return;
      }

      // 交互式标签管理
      await this.interactiveTag(repo, config);
    } catch (error) {
      FormatService.error(`执行失败: ${error}`);
    }
  }

  /**
   * 交互式标签管理
   * @param repo 仓库信息
   * @param config 应用配置
   */
  private async interactiveTag(repo: RepoData, config: any): Promise<void> {
    if (!repo.tags) {
      repo.tags = [];
    }

    const answers = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'tags',
        message: '选择标签 (空格选择/取消，回车确认):',
        choices: this.getAvailableTags(config),
        default: repo.tags,
      },
    ]);

    repo.tags = answers.tags;
    await this.storage.write(config);
    FormatService.success('标签已更新');
    this.displayTags(repo);
  }

  /**
   * 获取可用的标签列表
   * @param config 应用配置
   * @returns 可用标签列表
   */
  private getAvailableTags(config: any): string[] {
    const tags = new Set<string>(Object.keys(config.tags));

    for (const repo of Object.values(config.repos) as RepoData[]) {
      if (repo.tags) {
        repo.tags.forEach((tag) => tags.add(tag));
      }
    }

    return Array.from(tags).sort();
  }

  /**
   * 显示仓库的标签
   * @param repo 仓库信息
   */
  private displayTags(repo: RepoData): void {
    if (repo.tags && repo.tags.length > 0) {
      console.log();
      console.log(`${chalk.magenta.bold('当前标签:')}`);
      console.log(`  ${repo.tags.join(chalk.magenta(', '))}`);
      console.log();
    }
  }
}
