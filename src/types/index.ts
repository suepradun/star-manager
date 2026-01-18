/**
 * 仓库数据结构
 * 仓库的完整信息，包括基本信息和用户添加的标签、备注
 */
export interface RepoData {
  /** GitHub 仓库 ID */
  id: number;
  /** 仓库全名 owner/repo */
  fullName: string;
  /** 仓库名称 */
  name: string;
  /** 仓库所有者 */
  owner: string;
  /** 仓库描述 */
  description: string | null;
  /** 仓库 URL */
  url: string;
  /** 语言 */
  language: string | null;
  /** Star 数量 */
  stargazersCount: number;
  /** 标星时间（ISO 8601 字符串） */
  starredAt: string;
  /** 用户添加的标签 */
  tags?: string[];
  /** 用户备注 */
  note?: string;
  /** 主题（从 GitHub 获取） */
  topics?: string[];
}

/**
 * 标签配置
 * 包含标签名称和颜色配置
 */
export interface TagsConfig {
  [tagName: string]: string; // 标签名 -> 颜色（如 "#ff6b6b"）
}

/**
 * 应用配置
 * 整体应用的配置数据结构
 */
export interface AppConfig {
  /** GitHub Personal Access Token */
  githubToken?: string;
  /** 所有仓库数据，键为 owner/repo */
  repos: {
    [key: string]: RepoData;
  };
  /** 标签配置 */
  tags: TagsConfig;
  /** 最后更新时间 */
  lastUpdated?: string;
}

/**
 * GitHub API 返回的标星仓库信息
 */
export interface StarredRepo {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
  };
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  starred_at: string;
  topics?: string[];
}

/**
 * 搜索过滤选项
 */
export interface SearchOptions {
  query: string;
  tags?: string[];
  language?: string;
  minStars?: number;
}

/**
 * 命令选项基类
 */
export interface CommandOptions {
  verbose?: boolean;
  json?: boolean;
}

/**
 * Fetch 命令选项
 */
export interface FetchOptions extends CommandOptions {
  force?: boolean;
  perPage?: number;
}

/**
 * List 命令选项
 */
export interface ListOptions extends CommandOptions {
  tag?: string;
  language?: string;
  format?: 'table' | 'json' | 'list';
}

/**
 * Tag 命令选项
 */
export interface TagOptions extends CommandOptions {
  add?: string;
  remove?: string;
  clear?: boolean;
}

/**
 * Note 命令选项
 */
export interface NoteOptions extends CommandOptions {
  clear?: boolean;
  append?: boolean;
}
