# AGENTS.md

This file contains guidelines for agentic coding operations in this repository.

## Build Commands

### Core Commands
- `npm run build` - Compile TypeScript to `dist/` directory
- `npm run dev` - Run TypeScript directly with ts-node (development mode)
- `npm run start` - Execute compiled JavaScript from `dist/index.js`
- `npm run watch` - Watch mode: auto-recompile on file changes

### Testing
**No test framework is configured.** This project has no test files.
- No `npm test` command available
- No `.test.ts`, `.spec.ts`, or `test/` directory exists
- Manual verification required after changes

## Project Configuration

### TypeScript Configuration (`tsconfig.json`)
- **Target**: ES2022
- **Module**: ES2022 (ESM modules)
- **Strict Mode**: `false` - Type checking is relaxed
- **Output Directory**: `./dist`
- **Source Directory**: `./src`
- **Declaration files**: Generated (`.d.ts`)
- **Source maps**: Generated

### Code Style Guidelines

### 1. Import Statements
```typescript
// Always use .js extensions for ES modules (even when importing .ts files)
import { Command } from 'commander';
import { StorageService } from '../services/storage.js';
import { RepoData } from '../types/index.js';
```

### 2. Naming Conventions
- **Classes**: PascalCase - `FetchCommand`, `StorageService`
- **Methods**: camelCase - `execute()`, `read()`, `write()`
- **Private Fields**: camelCase with `this.` prefix - `this.storage`, `this.github`
- **Constants**: UPPER_SNAKE_CASE - `CONFIG_DIR`, `CONFIG_FILE`
- **Interfaces**: PascalCase - `RepoData`, `AppConfig`, `SearchOptions`

### 3. Comments and Documentation
```typescript
/**
 * Brief description in Chinese
 * More detailed explanation in Chinese/English
 * @param paramName Parameter description
 * @returns Return value description
 */
export class ExampleClass {
  // Single-line comments in English or Chinese
}
```
- Use JSDoc style (`/** */`) for classes and public methods
- Bilingual comments (Chinese and English) are acceptable
- Include parameter and return value documentation

### 4. File Organization
```
src/
├── index.ts              # CLI entry point (Commander setup)
├── types/
│   └── index.ts         # All TypeScript interfaces
├── commands/            # Command handlers (CLI actions)
├── services/           # Service layer (GitHub, Storage)
└── utils/              # Utility functions (format, search)
```

### 5. Error Handling Patterns
```typescript
async execute(options: CommandOptions): Promise<void> {
  try {
    // Main logic
  } catch (error) {
    FormatService.error(`操作失败: ${error}`);
    throw new Error(`Detailed error message: ${error}`);
  }
}
```
- Wrap operations in try-catch blocks
- Use descriptive error messages in Chinese or English
- Re-throw with context when appropriate

### 6. Type Annotations
```typescript
// Always annotate function parameters and return types
async getData(id: string): Promise<RepoData> { }

// Use interfaces for complex objects
interface AppConfig {
  repos: Record<string, RepoData>;
  tags: TagsConfig;
}

// Use optional properties when needed
interface RepoData {
  id: number;
  description: string | null;  // Can be null
  tags?: string[];             // Optional
}
```

### 7. Service Class Pattern
```typescript
export class ServiceName {
  private dependency: DependencyType;

  constructor(param?: string) {
    this.dependency = new DependencyType(param);
  }

  async execute(options: OptionsType): Promise<void> {
    try {
      // Implementation
    } catch (error) {
      // Error handling
    }
  }
}
```

### 8. CLI Command Pattern (Commander.js)
```typescript
program
  .command('command-name')
  .description('Command description in Chinese')
  .argument('<required-arg>', 'Description')
  .option('-o, --option <value>', 'Option description')
  .action(async (arg, options) => {
    await storage.init();
    const cmd = new Command();
    await cmd.execute(arg, options);
  });
```

### 9. Static Utility Methods
```typescript
export class UtilityService {
  static method(params: Type): ReturnType {
    // Static method implementation
  }

  static formatData(data: Data[]): void {
    // No return, direct output
    console.log(JSON.stringify(data, null, 2));
  }
}
```

### 10. Async/Await Best Practices
```typescript
// Always use await with async operations
const config = await this.storage.read();

// Chain multiple async operations
await this.storage.init();
const data = await this.storage.read();
await this.storage.write(updatedConfig);
```

## Development Workflow

### Before Making Changes
1. Read existing files in the same directory to understand patterns
2. Follow the file organization structure
3. Use existing interfaces from `src/types/index.ts`

### When Adding New Commands
1. Create file in `src/commands/`
2. Export a class named `XxxCommand`
3. Implement `execute()` method with proper typing
4. Register in `src/index.ts` using Commander.js

### When Adding New Services
1. Create file in `src/services/`
2. Export a class with private dependencies
3. Use async/await for I/O operations
4. Handle errors gracefully

### When Adding Types
1. Add interfaces to `src/types/index.ts`
2. Use descriptive names (e.g., `FetchOptions`, `ListOptions`)
3. Document each property with JSDoc

## Code Quality Notes

- **No Linting**: This project does not use ESLint or similar tools
- **No Formatter**: No Prettier configuration present
- **Type Safety**: Disabled (`strict: false` in tsconfig)
- **No Tests**: Manual testing only

## Common Libraries Used
- `commander` - CLI framework
- `chalk` - Terminal colors
- `inquirer` - Interactive prompts
- `ora` - Loading spinners
- `@octokit/rest` - GitHub API client
- `typescript` + `ts-node` - TypeScript compilation and execution

## Platform-Specific Notes
- Configuration directory: `~/.star-manager/` (Linux/macOS) or `C:\Users\<user>\.star-manager\` (Windows)
- All data stored in JSON format
- ES modules with `.js` extensions required (TypeScript 5.x)
