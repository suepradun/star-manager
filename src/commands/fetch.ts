import ora, { Ora } from 'ora';
import { StorageService } from '../services/storage.js';
import { GitHubService } from '../services/github.js';
import { FormatService } from '../utils/format.js';
import { RepoData, FetchOptions } from '../types/index.js';

/**
 * Fetch 命令处理器
 * 从 GitHub 获取标星项目并保存到本地
 */
export class FetchCommand {
  private storage: StorageService;
  private github: GitHubService;

  constructor(githubToken?: string, configPath?: string) {
    this.storage = new StorageService(configPath);
    this.github = new GitHubService(githubToken);
  }

  /**
   * 执行 fetch 命令
   * @param options 命令选项
   */
  async execute(options: FetchOptions): Promise<void> {
    const spinner = ora('正在从 GitHub 获取标星仓库...').start();

    try {
      // 读取现有配置
      await this.storage.init();
      const config = await this.storage.read();

      // 检查 GitHub Token
      if (!config.githubToken && !this.github) {
        spinner.stop();
        FormatService.error('请先设置 GitHub Token');
        FormatService.info('使用 "star config" 命令设置 Token');
        return;
      }

      // 获取所有标星仓库
      let repos: RepoData[];
      try {
        repos = await this.github.getStarredRepos(options.perPage || 100);
        spinner.text = `获取到 ${repos.length} 个标星仓库，正在合并数据...`;
      } catch (error) {
        spinner.stop();
        FormatService.error(`获取标星仓库失败: ${error}`);
        FormatService.info('请检查 GitHub Token 是否有效');
        return;
      }

      // 合并现有数据（保留用户添加的标签和备注）
      const existingRepos = config.repos;
      const mergedRepos: Record<string, RepoData> = {};

      for (const repo of repos) {
        const key = repo.fullName;
        const existing = existingRepos[key];

        if (existing) {
          // 保留标签和备注
          repo.tags = existing.tags || [];
          repo.note = existing.note || '';
        }

        mergedRepos[key] = repo;
      }

      // 更新配置
      config.repos = mergedRepos;
      config.lastUpdated = new Date().toISOString();

      await this.storage.write(config);

      spinner.stop();
      FormatService.success(`成功获取并保存 ${repos.length} 个标星仓库`);
      FormatService.info(`配置文件位置: ${this.storage.getConfigPath()}`);

      if (options.verbose) {
        const newCount = repos.length - Object.keys(existingRepos).length;
        const updatedCount = Object.keys(existingRepos).filter(key =>
          repos.some(r => r.fullName === key)
        ).length;

        console.log();
        FormatService.info(`新增: ${newCount}`);
        FormatService.info(`更新: ${updatedCount}`);
      }
    } catch (error) {
      spinner.stop();
      FormatService.error(`执行失败: ${error}`);
    }
  }
}
