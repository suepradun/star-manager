import chalk from 'chalk';
import { RepoData } from '../types/index.js';

/**
 * 格式化输出服务
 * 提供各种格式的输出功能
 */
export class FormatService {
  /**
   * 以表格格式显示仓库列表
   * @param repos 仓库列表
   */
  static formatTable(repos: RepoData[]): void {
    if (repos.length === 0) {
      console.log(chalk.yellow('没有找到任何仓库'));
      return;
    }

    // 计算各列的最大宽度
    const maxName = Math.max(
      ...repos.map((r) => r.fullName.length),
      30
    );
    const maxDesc = Math.max(
      ...repos.map((r) => (r.description || '').length),
      40
    );

    console.log();
    for (const repo of repos) {
      const name = chalk.cyan(repo.fullName.padEnd(maxName));
      const desc = (repo.description || '').substring(0, maxDesc).padEnd(maxDesc);
      const stars = chalk.yellow(`★ ${repo.stargazersCount}`);
      const lang = repo.language ? chalk.green(repo.language) : chalk.gray('-');
      const tags = repo.tags && repo.tags.length > 0
        ? chalk.magenta(`[${repo.tags.join(', ')}]`)
        : '';

      console.log(`${name} ${desc} ${stars} ${lang} ${tags}`);
    }
    console.log();
    console.log(chalk.gray(`共 ${repos.length} 个仓库`));
    console.log();
  }

  /**
   * 以列表格式显示仓库列表
   * @param repos 仓库列表
   */
  static formatList(repos: RepoData[]): void {
    if (repos.length === 0) {
      console.log(chalk.yellow('没有找到任何仓库'));
      return;
    }

    console.log();
    for (const repo of repos) {
      console.log(chalk.cyan.bold(`• ${repo.fullName}`));
      if (repo.description) {
        console.log(`  ${chalk.gray(repo.description)}`);
      }
      console.log(`  ${chalk.yellow('★')} ${repo.stargazersCount} ${repo.language ? chalk.green(repo.language) : ''}`);
      if (repo.tags && repo.tags.length > 0) {
        console.log(`  ${chalk.magenta('Tags:')} ${repo.tags.join(', ')}`);
      }
      if (repo.note) {
        console.log(`  ${chalk.blue('Note:')} ${repo.note}`);
      }
      console.log(`  ${chalk.gray(repo.url)}`);
      console.log();
    }
    console.log(chalk.gray(`共 ${repos.length} 个仓库`));
    console.log();
  }

  /**
   * 以 JSON 格式输出
   * @param data 要输出的数据
   */
  static formatJson(data: any): void {
    console.log(JSON.stringify(data, null, 2));
  }

  /**
   * 显示单个仓库的详细信息
   * @param repo 仓库信息
   */
  static formatRepoDetail(repo: RepoData): void {
    console.log();
    console.log(chalk.cyan.bold(repo.fullName));
    console.log(chalk.gray('─'.repeat(repo.fullName.length)));
    console.log();

    if (repo.description) {
      console.log(`${chalk.blue('描述:')} ${repo.description}`);
      console.log();
    }

    console.log(`${chalk.yellow('URL:')} ${repo.url}`);
    console.log(`${chalk.yellow('Stars:')} ${repo.stargazersCount}`);
    console.log(`${chalk.yellow('语言:')} ${repo.language || '-'}`);
    console.log(`${chalk.yellow('标星时间:')} ${new Date(repo.starredAt).toLocaleString('zh-CN')}`);

    if (repo.tags && repo.tags.length > 0) {
      console.log(`${chalk.magenta('标签:')} ${repo.tags.join(', ')}`);
    }

    if (repo.topics && repo.topics.length > 0) {
      console.log(`${chalk.magenta('主题:')} ${repo.topics.join(', ')}`);
    }

    if (repo.note) {
      console.log(`${chalk.blue('备注:')} ${repo.note}`);
    }

    console.log();
  }

  /**
   * 显示成功消息
   * @param message 消息内容
   */
  static success(message: string): void {
    console.log(chalk.green.bold(`✓ ${message}`));
  }

  /**
   * 显示错误消息
   * @param message 消息内容
   */
  static error(message: string): void {
    console.error(chalk.red.bold(`✗ ${message}`));
  }

  /**
   * 显示警告消息
   * @param message 消息内容
   */
  static warn(message: string): void {
    console.warn(chalk.yellow(`⚠ ${message}`));
  }

  /**
   * 显示信息消息
   * @param message 消息内容
   */
  static info(message: string): void {
    console.log(chalk.blue(`ℹ ${message}`));
  }
}
