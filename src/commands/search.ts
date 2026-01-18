import chalk from 'chalk';
import { StorageService } from '../services/storage.js';
import { FormatService } from '../utils/format.js';
import { SearchService } from '../utils/search.js';
import { SearchOptions } from '../types/index.js';

/**
 * Search 命令处理器
 * 搜索仓库（按名称、描述、标签、备注）
 */
export class SearchCommand {
  private storage: StorageService;

  constructor(configPath?: string) {
    this.storage = new StorageService(configPath);
  }

  /**
   * 执行 search 命令
   * @param options 搜索选项
   */
  async execute(options: SearchOptions): Promise<void> {
    try {
      await this.storage.init();
      const config = await this.storage.read();

      const repos = Object.values(config.repos);

      if (repos.length === 0) {
        FormatService.warn('还没有任何仓库');
        FormatService.info('使用 "star fetch" 命令从 GitHub 获取标星仓库');
        return;
      }

      // 执行搜索
      const results = SearchService.search(repos, options);

      if (results.length === 0) {
        FormatService.warn('没有找到匹配的仓库');

        // 显示可用标签和语言作为提示
        if (options.tags || options.language) {
          const allTags = SearchService.getAllTags(repos);
          const allLanguages = SearchService.getAllLanguages(repos);

          if (allTags.length > 0) {
            FormatService.info(`可用标签: ${allTags.join(', ')}`);
          }
          if (allLanguages.length > 0) {
            FormatService.info(`可用语言: ${allLanguages.join(', ')}`);
          }
        }

        return;
      }

      // 显示搜索结果
      console.log();
      FormatService.info(`找到 ${results.length} 个匹配的仓库`);
      console.log();

      for (const repo of results) {
        console.log(chalk.cyan.bold(`• ${repo.fullName}`));
        if (repo.description) {
          console.log(`  ${chalk.gray(repo.description)}`);
        }
        console.log(`  ${chalk.yellow('★')} ${repo.stargazersCount} ${repo.language ? chalk.green(repo.language) : ''}`);
        if (repo.tags && repo.tags.length > 0) {
          console.log(`  ${chalk.magenta('Tags:')} ${repo.tags.join(', ')}`);
        }
        if (repo.note) {
          console.log(`  ${chalk.blue('Note:')} ${repo.note.substring(0, 100)}${repo.note.length > 100 ? '...' : ''}`);
        }
        console.log(`  ${chalk.gray(repo.url)}`);
        console.log();
      }
    } catch (error) {
      FormatService.error(`执行失败: ${error}`);
    }
  }
}
