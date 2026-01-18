import chalk from 'chalk';
import inquirer from 'inquirer';
import { StorageService } from '../services/storage.js';
import { FormatService } from '../utils/format.js';
import { RepoData, NoteOptions } from '../types/index.js';

/**
 * Note 命令处理器
 * 为仓库添加或修改备注
 */
export class NoteCommand {
  private storage: StorageService;

  constructor(configPath?: string) {
    this.storage = new StorageService(configPath);
  }

  /**
   * 执行 note 命令
   * @param repoFullName 仓库全名
   * @param noteText 备注文本
   * @param options 命令选项
   */
  async execute(repoFullName: string, noteText?: string, options: NoteOptions = {}): Promise<void> {
    try {
      await this.storage.init();
      const config = await this.storage.read();

      const repo = config.repos[repoFullName];

      if (!repo) {
        FormatService.error(`未找到仓库: ${repoFullName}`);
        FormatService.info('使用 "star list" 查看所有仓库');
        return;
      }

      // 清除备注
      if (options.clear) {
        repo.note = '';
        await this.storage.write(config);
        FormatService.success(`已清除 ${repoFullName} 的备注`);
        return;
      }

      // 追加备注
      if (options.append && noteText) {
        repo.note = (repo.note || '') + '\n' + noteText;
        await this.storage.write(config);
        FormatService.success(`已追加备注到 ${repoFullName}`);
        this.displayNote(repo);
        return;
      }

      // 设置备注
      if (noteText) {
        repo.note = noteText;
        await this.storage.write(config);
        FormatService.success(`已设置 ${repoFullName} 的备注`);
        this.displayNote(repo);
        return;
      }

      // 交互式编辑备注
      await this.interactiveNote(repo, config);
    } catch (error) {
      FormatService.error(`执行失败: ${error}`);
    }
  }

  /**
   * 交互式编辑备注
   * @param repo 仓库信息
   * @param config 应用配置
   */
  private async interactiveNote(repo: RepoData, config: any): Promise<void> {
    const answers = await inquirer.prompt([
      {
        type: 'editor',
        name: 'note',
        message: '编辑备注:',
        default: repo.note || '',
      },
    ]);

    repo.note = answers.note || '';
    await this.storage.write(config);

    if (repo.note) {
      FormatService.success('备注已更新');
      this.displayNote(repo);
    } else {
      FormatService.success('备注已清除');
    }
  }

  /**
   * 显示仓库的备注
   * @param repo 仓库信息
   */
  private displayNote(repo: RepoData): void {
    if (repo.note) {
      console.log();
      console.log(`${chalk.blue.bold('当前备注:')}`);
      console.log(`  ${repo.note}`);
      console.log();
    }
  }
}
