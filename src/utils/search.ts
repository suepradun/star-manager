import { RepoData, SearchOptions } from '../types/index.js';

/**
 * 搜索和过滤服务
 * 提供仓库搜索和过滤功能
 */
export class SearchService {
  /**
   * 搜索仓库
   * @param repos 所有仓库
   * @param options 搜索选项
   * @returns 匹配的仓库列表
   */
  static search(repos: RepoData[], options: SearchOptions): RepoData[] {
    let results = repos;

    // 关键词搜索
    if (options.query) {
      const query = options.query.toLowerCase();
      results = results.filter(
        (repo) =>
          repo.fullName.toLowerCase().includes(query) ||
          repo.name.toLowerCase().includes(query) ||
          (repo.description && repo.description.toLowerCase().includes(query)) ||
          (repo.note && repo.note.toLowerCase().includes(query)) ||
          (repo.tags && repo.tags.some((tag) => tag.toLowerCase().includes(query)))
      );
    }

    // 标签过滤
    if (options.tags && options.tags.length > 0) {
      results = results.filter(
        (repo) =>
          repo.tags && options.tags!.every((tag) => repo.tags!.includes(tag))
      );
    }

    // 语言过滤
    if (options.language) {
      results = results.filter((repo) =>
        repo.language?.toLowerCase() === options.language!.toLowerCase()
      );
    }

    // 最小 Star 数过滤
    if (options.minStars !== undefined) {
      results = results.filter(
        (repo) => repo.stargazersCount >= options.minStars!
      );
    }

    return results;
  }

  /**
   * 按标签分组仓库
   * @param repos 所有仓库
   * @returns 按标签分组的仓库
   */
  static groupByTags(repos: RepoData[]): Map<string, RepoData[]> {
    const groups = new Map<string, RepoData[]>();

    for (const repo of repos) {
      if (repo.tags && repo.tags.length > 0) {
        for (const tag of repo.tags) {
          if (!groups.has(tag)) {
            groups.set(tag, []);
          }
          groups.get(tag)!.push(repo);
        }
      }
    }

    return groups;
  }

  /**
   * 按语言分组仓库
   * @param repos 所有仓库
   * @returns 按语言分组的仓库
   */
  static groupByLanguage(repos: RepoData[]): Map<string, RepoData[]> {
    const groups = new Map<string, RepoData[]>();

    for (const repo of repos) {
      const lang = repo.language || 'Other';
      if (!groups.has(lang)) {
        groups.set(lang, []);
      }
      groups.get(lang)!.push(repo);
    }

    return groups;
  }

  /**
   * 获取所有使用的标签
   * @param repos 所有仓库
   * @returns 标签列表
   */
  static getAllTags(repos: RepoData[]): string[] {
    const tags = new Set<string>();

    for (const repo of repos) {
      if (repo.tags) {
        repo.tags.forEach((tag) => tags.add(tag));
      }
    }

    return Array.from(tags).sort();
  }

  /**
   * 获取所有使用的语言
   * @param repos 所有仓库
   * @returns 语言列表
   */
  static getAllLanguages(repos: RepoData[]): string[] {
    const languages = new Set<string>();

    for (const repo of repos) {
      if (repo.language) {
        languages.add(repo.language);
      }
    }

    return Array.from(languages).sort();
  }
}
