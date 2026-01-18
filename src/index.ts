#!/usr/bin/env node

import { Command } from 'commander';
import { StorageService } from './services/storage.js';
import { FetchCommand } from './commands/fetch.js';
import { ListCommand } from './commands/list.js';
import { TagCommand } from './commands/tag.js';
import { NoteCommand } from './commands/note.js';
import { SearchCommand } from './commands/search.js';
import { ExportCommand } from './commands/export.js';
import { ConfigCommand } from './commands/config.js';

const program = new Command();

// 创建全局 storage 实例以获取配置
const storage = new StorageService();

program
  .name('star')
  .description('本地 GitHub 标星项目管理工具，类似 Remu')
  .version('1.0.0');

// Config 命令
program
  .command('config')
  .description('管理应用配置（如 GitHub Token）')
  .argument('[action]', '操作类型: set, unset, reset')
  .argument('[value]', '配置值（如 GitHub Token）')
  .action(async (action, value) => {
    await storage.init();
    const config = await storage.read();
    const cmd = new ConfigCommand(undefined, config.githubToken);
    await cmd.execute(action, value);
  });

// Fetch 命令
program
  .command('fetch')
  .description('从 GitHub 获取标星仓库')
  .option('-f, --force', '强制重新获取（覆盖现有数据）')
  .option('-p, --per-page <number>', '每页获取数量', '100')
  .option('-v, --verbose', '显示详细输出')
  .action(async (options) => {
    const config = await storage.read();
    const cmd = new FetchCommand(config.githubToken);
    await cmd.execute(options);
  });

// List 命令
program
  .command('list')
  .alias('ls')
  .description('列出所有仓库')
  .option('-t, --tag <tag>', '按标签过滤')
  .option('-l, --language <language>', '按语言过滤')
  .option('-f, --format <format>', '输出格式: table, list, json', 'table')
  .option('-j, --json', '以 JSON 格式输出')
  .option('-v, --verbose', '显示详细输出')
  .action(async (options) => {
    const cmd = new ListCommand();
    await cmd.execute(options);
  });

// Search 命令
program
  .command('search')
  .alias('s')
  .description('搜索仓库')
  .argument('<query>', '搜索关键词')
  .option('-t, --tag <tag>', '按标签过滤')
  .option('-l, --language <language>', '按语言过滤')
  .option('-s, --min-stars <number>', '最小 Star 数')
  .action(async (query, options) => {
    const cmd = new SearchCommand();
    await cmd.execute({
      query,
      tags: options.tag ? [options.tag] : undefined,
      language: options.language,
      minStars: options.minStars ? parseInt(options.minStars) : undefined,
    });
  });

// Tag 命令
program
  .command('tag')
  .description('为仓库添加/删除标签')
  .argument('<repo>', '仓库全名 (如: octokit/rest.js)')
  .option('-a, --add <tags>', '添加标签（逗号分隔）')
  .option('-r, --remove <tags>', '删除标签（逗号分隔）')
  .option('-c, --clear', '清除所有标签')
  .option('-j, --json', '以 JSON 格式输出')
  .action(async (repo, options) => {
    const cmd = new TagCommand();
    await cmd.execute(repo, options);
  });

// Note 命令
program
  .command('note')
  .description('为仓库添加/修改备注')
  .argument('<repo>', '仓库全名 (如: octokit/rest.js)')
  .argument('[note]', '备注内容')
  .option('-c, --clear', '清除备注')
  .option('-a, --append', '追加备注')
  .action(async (repo, note, options) => {
    const cmd = new NoteCommand();
    await cmd.execute(repo, note, options);
  });

// Export 命令
program
  .command('export')
  .description('导出仓库为 Markdown 格式')
  .argument('[output]', '输出文件路径')
  .option('-t, --tag <tag>', '按标签导出')
  .option('-s, --sort <sort>', '排序方式: name, stars, date', 'date')
  .action(async (output, options) => {
    const cmd = new ExportCommand();
    await cmd.execute(output, options.tag, options.sort);
  });

// 解析命令行参数
program.parse();

// 如果没有提供命令，显示帮助信息
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
