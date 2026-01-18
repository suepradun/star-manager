import inquirer from 'inquirer';
import { StorageService } from '../services/storage.js';
import { GitHubService } from '../services/github.js';
import { FormatService } from '../utils/format.js';

/**
 * Config 命令处理器
 * 管理应用配置（如 GitHub Token）
 */
export class ConfigCommand {
  private storage: StorageService;
  private github?: GitHubService;

  constructor(configPath?: string, githubToken?: string) {
    this.storage = new StorageService(configPath);
    if (githubToken) {
      this.github = new GitHubService(githubToken);
    }
  }

  /**
   * 执行 config 命令
   * @param action 操作类型
   * @param value 配置值
   */
  async execute(action?: string, value?: string): Promise<void> {
    try {
      await this.storage.init();
      const config = await this.storage.read();

      // 显示当前配置
      if (!action) {
        this.displayConfig(config);
        return;
      }

      // 设置 GitHub Token
      if (action === 'set') {
        if (value) {
          config.githubToken = value;

          // 验证 Token
          const github = new GitHubService(value);
          const isValid = await github.testAuth();

          if (isValid) {
            await this.storage.write(config);
            FormatService.success('GitHub Token 设置成功');
          } else {
            FormatService.error('GitHub Token 无效，请检查后重试');
          }

          return;
        }

        // 交互式设置 Token
        const answers = await inquirer.prompt([
          {
            type: 'password',
            name: 'token',
            message: '输入 GitHub Personal Access Token:',
            validate: (input) => input.length > 0 || 'Token 不能为空',
          },
        ]);

        config.githubToken = answers.token;

        // 验证 Token
        const github = new GitHubService(answers.token);
        const isValid = await github.testAuth();

        if (isValid) {
          await this.storage.write(config);
          FormatService.success('GitHub Token 设置成功');
          FormatService.info('Token 保存在: ' + this.storage.getConfigPath());
        } else {
          FormatService.error('GitHub Token 无效，请检查后重试');
        }

        return;
      }

      // 清除 GitHub Token
      if (action === 'unset') {
        config.githubToken = undefined;
        await this.storage.write(config);
        FormatService.success('GitHub Token 已清除');
        return;
      }

      // 重置配置
      if (action === 'reset') {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: '确定要重置所有配置吗？这将清除所有仓库数据！',
            default: false,
          },
        ]);

        if (answers.confirm) {
          config.repos = {};
          config.tags = {};
          config.lastUpdated = undefined;
          await this.storage.write(config);
          FormatService.success('配置已重置');
        } else {
          FormatService.info('已取消');
        }

        return;
      }

      FormatService.error(`未知操作: ${action}`);
      FormatService.info('可用操作: set, unset, reset');
    } catch (error) {
      FormatService.error(`执行失败: ${error}`);
    }
  }

  /**
   * 显示当前配置
   * @param config 应用配置
   */
  private displayConfig(config: any): void {
    console.log();
    console.log(FormatService.info('当前配置:'));
    console.log();

    console.log(`配置文件: ${this.storage.getConfigPath()}`);

    if (config.githubToken) {
      const masked = config.githubToken.substring(0, 4) + '****' + config.githubToken.substring(config.githubToken.length - 4);
      console.log(`GitHub Token: ${masked}`);
    } else {
      console.log(`GitHub Token: ${FormatService.warn('未设置')}`);
    }

    console.log(`仓库数量: ${Object.keys(config.repos).length}`);
    console.log(`标签数量: ${Object.keys(config.tags).length}`);

    if (config.lastUpdated) {
      console.log(`最后更新: ${new Date(config.lastUpdated).toLocaleString('zh-CN')}`);
    }

    console.log();
  }
}
