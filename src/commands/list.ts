import { StorageService } from '../services/storage.js';
import { FormatService } from '../utils/format.js';
import { SearchService } from '../utils/search.js';
import { RepoData, ListOptions } from '../types/index.js';

/**
 * List 命令处理器
 * 列出所有仓库（支持标签过滤）
 */
export class ListCommand {
  private storage: StorageService;

  constructor(configPath?: string) {
    this.storage = new StorageService(configPath);
  }

  /**
   * 执行 list 命令
   * @param options 命令选项
   */
  async execute(options: ListOptions): Promise<void> {
    try {
      await this.storage.init();
      const config = await this.storage.read();

      const repos = Object.values(config.repos);

      if (repos.length === 0) {
        FormatService.warn('还没有任何仓库');
        FormatService.info('使用 "star fetch" 命令从 GitHub 获取标星仓库');
        return;
      }

      // 过滤仓库
      let filteredRepos = repos;

      if (options.tag) {
        filteredRepos = SearchService.search(repos, {
          query: '',
          tags: [options.tag],
        });

        if (filteredRepos.length === 0) {
          FormatService.warn(`没有找到标签为 "${options.tag}" 的仓库`);
          const allTags = SearchService.getAllTags(repos);
          if (allTags.length > 0) {
            FormatService.info(`可用标签: ${allTags.join(', ')}`);
          }
          return;
        }
      }

      if (options.language) {
        filteredRepos = filteredRepos.filter(
          (repo) => repo.language?.toLowerCase() === options.language!.toLowerCase()
        );

        if (filteredRepos.length === 0) {
          FormatService.warn(`没有找到语言为 "${options.language}" 的仓库`);
          const allLanguages = SearchService.getAllLanguages(repos);
          if (allLanguages.length > 0) {
            FormatService.info(`可用语言: ${allLanguages.join(', ')}`);
          }
          return;
        }
      }

      // 按标星时间排序
      filteredRepos.sort((a, b) =>
        new Date(b.starredAt).getTime() - new Date(a.starredAt).getTime()
      );

      // 输出
      if (options.json) {
        FormatService.formatJson(filteredRepos);
      } else if (options.format === 'list') {
        FormatService.formatList(filteredRepos);
      } else {
        FormatService.formatTable(filteredRepos);
      }

      // 显示统计信息
      if (options.verbose) {
        const allTags = SearchService.getAllTags(repos);
        const allLanguages = SearchService.getAllLanguages(repos);

        console.log();
        FormatService.info(`仓库总数: ${repos.length}`);
        FormatService.info(`已使用标签: ${allTags.length} (${allTags.join(', ') || '无'})`);
        FormatService.info(`编程语言: ${allLanguages.length} (${allLanguages.join(', ') || '无'})`);
      }
    } catch (error) {
      FormatService.error(`执行失败: ${error}`);
    }
  }
}
