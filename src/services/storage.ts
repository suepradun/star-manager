import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { AppConfig } from '../types/index.js';

/**
 * 配置目录路径
 * 在不同平台上使用不同的配置目录
 */
const CONFIG_DIR = path.join(os.homedir(), '.star-manager');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

/**
 * 文件存储服务
 * 负责读取和写入应用配置文件
 */
export class StorageService {
  private configPath: string;

  constructor(configPath?: string) {
    this.configPath = configPath || CONFIG_FILE;
  }

  /**
   * 初始化配置目录和文件
   * 如果不存在，则创建空的配置文件
   */
  async init(): Promise<void> {
    try {
      // 确保配置目录存在
      await fs.mkdir(path.dirname(this.configPath), { recursive: true });

      // 检查配置文件是否存在
      try {
        await fs.access(this.configPath);
      } catch {
        // 文件不存在，创建默认配置
        const defaultConfig: AppConfig = {
          repos: {},
          tags: {},
        };
        await this.write(defaultConfig);
      }
    } catch (error) {
      throw new Error(`初始化配置失败: ${error}`);
    }
  }

  /**
   * 读取配置文件
   * @returns 配置对象
   */
  async read(): Promise<AppConfig> {
    try {
      const data = await fs.readFile(this.configPath, 'utf-8');
      const config = JSON.parse(data) as AppConfig;
      return config;
    } catch (error) {
      throw new Error(`读取配置失败: ${error}`);
    }
  }

  /**
   * 写入配置文件
   * @param config 配置对象
   */
  async write(config: AppConfig): Promise<void> {
    try {
      const data = JSON.stringify(config, null, 2);
      await fs.writeFile(this.configPath, data, 'utf-8');
    } catch (error) {
      throw new Error(`写入配置失败: ${error}`);
    }
  }

  /**
   * 获取配置文件路径
   * @returns 配置文件的绝对路径
   */
  getConfigPath(): string {
    return this.configPath;
  }

  /**
   * 获取配置目录
   * @returns 配置目录的绝对路径
   */
  getConfigDir(): string {
    return path.dirname(this.configPath);
  }
}
