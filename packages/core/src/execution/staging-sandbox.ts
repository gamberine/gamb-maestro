import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import {
  FileDiff,
  StagedDiffSummary,
  TaskScope,
} from './delegated-types.js';

export class OutOfScopeError extends Error {
  constructor(
    message: string,
    public readonly targetPath: string,
    public readonly reason: 'forbidden_pattern' | 'not_allowed_path',
  ) {
    super(message);
    this.name = 'OutOfScopeError';
  }
}

export class StagingSandbox {
  private readonly stagingDir: string;
  private readonly deletedRelativePaths = new Set<string>();
  private initialized = false;

  constructor(
    public readonly workspacePath: string,
    public readonly taskId: string,
    public readonly scope: TaskScope,
    customStagingBaseDir?: string,
  ) {
    const base = customStagingBaseDir ?? path.join(os.tmpdir(), 'gamb-maestro-staging');
    const safeTaskId = taskId.replace(/[^a-zA-Z0-9_-]/g, '_');
    this.stagingDir = path.join(base, `${safeTaskId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  }

  get stagePath(): string {
    return this.stagingDir;
  }

  private normalizeRelative(relPath: string): string {
    return relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  validatePathInScope(relativePath: string): void {
    const normalized = this.normalizeRelative(relativePath);

    // Default forbidden patterns if none provided
    const forbidden = this.scope.forbiddenPatterns ?? [
      '.env*',
      '.git/**',
      '**/*.pem',
      '**/*.key',
      '**/secrets.*',
      '**/credentials.*',
    ];

    for (const pattern of forbidden) {
      if (this.matchPattern(normalized, pattern)) {
        throw new OutOfScopeError(
          `Path '${relativePath}' violates forbidden pattern '${pattern}'`,
          relativePath,
          'forbidden_pattern',
        );
      }
    }

    if (this.scope.allowedPaths && this.scope.allowedPaths.length > 0) {
      const allowed = this.scope.allowedPaths.some((allowedPattern) =>
        this.matchPattern(normalized, this.normalizeRelative(allowedPattern)),
      );

      if (!allowed) {
        throw new OutOfScopeError(
          `Path '${relativePath}' is not inside allowed paths: [${this.scope.allowedPaths.join(', ')}]`,
          relativePath,
          'not_allowed_path',
        );
      }
    }
  }

  private matchPattern(target: string, pattern: string): boolean {
    const targetNorm = target.toLowerCase();
    const patternNorm = pattern.toLowerCase();

    if (patternNorm.endsWith('/**')) {
      const prefix = patternNorm.slice(0, -3);
      return targetNorm === prefix || targetNorm.startsWith(prefix + '/');
    }
    if (patternNorm.startsWith('**/')) {
      const suffix = patternNorm.slice(3);
      return targetNorm.endsWith(suffix) || targetNorm.includes('/' + suffix);
    }
    if (patternNorm.includes('*')) {
      const regexStr = '^' + patternNorm.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$';
      return new RegExp(regexStr).test(targetNorm);
    }
    return targetNorm === patternNorm;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    await fs.promises.mkdir(this.stagingDir, { recursive: true });

    // Pre-populate staging with existing allowed files from workspace
    for (const allowed of this.scope.allowedPaths) {
      const origFile = path.join(this.workspacePath, allowed);
      if (fs.existsSync(origFile)) {
        const stat = await fs.promises.stat(origFile);
        if (stat.isFile()) {
          const targetInStage = path.join(this.stagingDir, allowed);
          await fs.promises.mkdir(path.dirname(targetInStage), { recursive: true });
          await fs.promises.copyFile(origFile, targetInStage);
        }
      }
    }

    this.initialized = true;
  }

  async writeStagedFile(relativePath: string, content: string): Promise<void> {
    this.validatePathInScope(relativePath);
    await this.init();

    const normalized = this.normalizeRelative(relativePath);
    this.deletedRelativePaths.delete(normalized);

    const fullStagePath = path.join(this.stagingDir, normalized);
    await fs.promises.mkdir(path.dirname(fullStagePath), { recursive: true });
    await fs.promises.writeFile(fullStagePath, content, 'utf8');
  }

  async readStagedFile(relativePath: string): Promise<string> {
    this.validatePathInScope(relativePath);
    await this.init();

    const normalized = this.normalizeRelative(relativePath);
    if (this.deletedRelativePaths.has(normalized)) {
      throw new Error(`File '${relativePath}' is marked as deleted in staging`);
    }

    const fullStagePath = path.join(this.stagingDir, normalized);
    if (fs.existsSync(fullStagePath)) {
      return await fs.promises.readFile(fullStagePath, 'utf8');
    }

    const origPath = path.join(this.workspacePath, normalized);
    if (fs.existsSync(origPath)) {
      return await fs.promises.readFile(origPath, 'utf8');
    }

    throw new Error(`File '${relativePath}' not found in staging or workspace`);
  }

  async deleteStagedFile(relativePath: string): Promise<void> {
    this.validatePathInScope(relativePath);
    await this.init();

    const normalized = this.normalizeRelative(relativePath);
    this.deletedRelativePaths.add(normalized);

    const fullStagePath = path.join(this.stagingDir, normalized);
    if (fs.existsSync(fullStagePath)) {
      await fs.promises.unlink(fullStagePath);
    }
  }

  async computeDiff(): Promise<StagedDiffSummary> {
    await this.init();
    const files: FileDiff[] = [];

    // Check all files in staging directory
    const stagedFiles = await this.listRelativeFiles(this.stagingDir);

    for (const rel of stagedFiles) {
      const stageFilePath = path.join(this.stagingDir, rel);
      const origFilePath = path.join(this.workspacePath, rel);

      const stagedContent = await fs.promises.readFile(stageFilePath, 'utf8');
      const origExists = fs.existsSync(origFilePath);

      if (!origExists) {
        const addedLines = stagedContent.split(/\r?\n/).length;
        files.push({
          relativePath: rel,
          kind: 'created',
          proposedContent: stagedContent,
          addedLines,
          deletedLines: 0,
        });
      } else {
        const origContent = await fs.promises.readFile(origFilePath, 'utf8');
        if (origContent !== stagedContent) {
          const origLines = origContent.split(/\r?\n/);
          const newLines = stagedContent.split(/\r?\n/);

          // Simple line diff count calculation
          const added = Math.max(0, newLines.length - origLines.length);
          const deleted = Math.max(0, origLines.length - newLines.length);
          const diffLines = Math.max(1, Math.abs(newLines.length - origLines.length));

          files.push({
            relativePath: rel,
            kind: 'modified',
            originalContent: origContent,
            proposedContent: stagedContent,
            addedLines: added > 0 ? added : diffLines,
            deletedLines: deleted > 0 ? deleted : 0,
          });
        }
      }
    }

    // Check deleted files
    for (const deletedRel of this.deletedRelativePaths) {
      const origFilePath = path.join(this.workspacePath, deletedRel);
      if (fs.existsSync(origFilePath)) {
        const origContent = await fs.promises.readFile(origFilePath, 'utf8');
        const deletedLines = origContent.split(/\r?\n/).length;
        files.push({
          relativePath: deletedRel,
          kind: 'deleted',
          originalContent: origContent,
          addedLines: 0,
          deletedLines,
        });
      }
    }

    const totalLinesAdded = files.reduce((acc, f) => acc + f.addedLines, 0);
    const totalLinesDeleted = files.reduce((acc, f) => acc + f.deletedLines, 0);

    return {
      files,
      totalFilesChanged: files.length,
      totalLinesAdded,
      totalLinesDeleted,
    };
  }

  async applyToWorkspace(): Promise<string[]> {
    const diff = await this.computeDiff();
    const modified: string[] = [];

    for (const file of diff.files) {
      const destPath = path.join(this.workspacePath, file.relativePath);

      if (file.kind === 'deleted') {
        if (fs.existsSync(destPath)) {
          await fs.promises.unlink(destPath);
          modified.push(file.relativePath);
        }
      } else if (file.kind === 'created' || file.kind === 'modified') {
        await fs.promises.mkdir(path.dirname(destPath), { recursive: true });
        const tmpDest = `${destPath}.tmp.${Date.now()}`;
        await fs.promises.writeFile(tmpDest, file.proposedContent ?? '', 'utf8');
        await fs.promises.rename(tmpDest, destPath);
        modified.push(file.relativePath);
      }
    }

    return modified;
  }

  async cleanup(): Promise<void> {
    if (fs.existsSync(this.stagingDir)) {
      await fs.promises.rm(this.stagingDir, { recursive: true, force: true });
    }
  }

  private async listRelativeFiles(dir: string, base: string = ''): Promise<string[]> {
    const results: string[] = [];
    if (!fs.existsSync(dir)) return results;

    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const rel = base ? `${base}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const sub = await this.listRelativeFiles(full, rel);
        results.push(...sub);
      } else if (entry.isFile()) {
        results.push(this.normalizeRelative(rel));
      }
    }
    return results;
  }
}

