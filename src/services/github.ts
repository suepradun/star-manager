import { Octokit } from '@octokit/rest';
import { RepoData, StarredRepo } from '../types/index.js';

/**
 * GitHub API 服务
 * 封装 Octokit，用于获取标星的仓库信息
 */
export class GitHubService {
  private octokit: Octokit;

  constructor(token?: string) {
    if (token) {
      this.octokit = new Octokit({ auth: token });
    } else {
      this.octokit = new Octokit();
    }
  }

  /**
   * 获取所有标星的仓库
   * @returns 标星仓库列表
   */
  async getStarredRepos(perPage = 100): Promise<RepoData[]> {
    const repos: RepoData[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      try {
        const response = await this.octokit.rest.activity.listReposStarredByAuthenticatedUser({
          per_page: perPage,
          page,
        });

        const starredRepos: StarredRepo[] = response.data as any;

        if (starredRepos.length === 0) {
          hasMore = false;
          break;
        }

        for (const repo of starredRepos) {
          repos.push(this.transformToRepoData(repo));
        }

        // 检查是否还有更多数据
        const linkHeader = response.headers.link;
        if (!linkHeader || !linkHeader.includes('rel="next"')) {
          hasMore = false;
        } else {
          page++;
        }

        // 遵守 GitHub API 速率限制
        if (page > 10) {
          console.log('警告：已获取前 1000 个仓库，请稍后继续获取更多。');
          break;
        }
      } catch (error) {
        throw new Error(`获取标星仓库失败: ${error}`);
      }
    }

    return repos;
  }

  /**
   * 获取单个仓库信息
   * @param owner 仓库所有者
   * @param repo 仓库名称
   * @returns 仓库信息
   */
  async getRepo(owner: string, repo: string): Promise<RepoData | null> {
    try {
      const response = await this.octokit.rest.repos.get({
        owner,
        repo,
      });

      const repoData: StarredRepo = response.data as any;
      return this.transformToRepoData(repoData);
    } catch (error) {
      if ((error as any).status === 404) {
        return null;
      }
      throw new Error(`获取仓库信息失败: ${error}`);
    }
  }

  /**
   * 测试 GitHub Token 是否有效
   * @returns Token 是否有效
   */
  async testAuth(): Promise<boolean> {
    try {
      await this.octokit.rest.users.getAuthenticated();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * 将 GitHub API 返回的仓库信息转换为 RepoData 格式
   * @param repo GitHub API 返回的仓库信息
   * @returns 转换后的仓库数据
   */
  private transformToRepoData(repo: StarredRepo): RepoData {
    return {
      id: repo.id,
      fullName: repo.full_name,
      name: repo.name,
      owner: repo.owner.login,
      description: repo.description,
      url: repo.html_url,
      language: repo.language,
      stargazersCount: repo.stargazers_count,
      starredAt: (repo as any).starred_at || new Date().toISOString(),
      topics: repo.topics || [],
      tags: [],
      note: '',
    };
  }

  /**
   * 搜索仓库
   * @param query 搜索关键词
   * @param perPage 每页结果数
   * @returns 搜索结果
   */
  async searchRepos(query: string, perPage = 10): Promise<RepoData[]> {
    try {
      const response = await this.octokit.rest.search.repos({
        q: query,
        per_page: perPage,
      });

      const items = (response.data as any).items || [];
      return items.map((item: any) => this.transformToRepoData(item));
    } catch (error) {
      throw new Error(`搜索仓库失败: ${error}`);
    }
  }
}
