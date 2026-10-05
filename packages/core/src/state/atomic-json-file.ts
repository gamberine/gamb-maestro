import * as fs from 'node:fs';
import * as path from 'node:path';

export function sanitizeStorageId(value: string): string {
  const sanitized = value.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!sanitized) throw new Error('storage_identifier_invalid');
  return sanitized;
}

export async function writeJsonAtomic(filePath: string, value: unknown): Promise<void> {
  await fs.promises.mkdir(path.dirname(filePath), {recursive: true});
  const temporaryPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  const backupPath = `${filePath}.bak`;
  await fs.promises.writeFile(temporaryPath, JSON.stringify(value, null, 2), 'utf8');
  if (fs.existsSync(filePath)) await fs.promises.copyFile(filePath, backupPath);
  await fs.promises.rename(temporaryPath, filePath);
}

export async function readJsonWithRecovery<T>(
  filePath: string,
  validate: (value: unknown) => T,
): Promise<T | null> {
  const candidates = [filePath, `${filePath}.bak`];
  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const parsed = JSON.parse(await fs.promises.readFile(candidate, 'utf8')) as unknown;
      const validated = validate(parsed);
      if (candidate !== filePath) await fs.promises.copyFile(candidate, filePath);
      return validated;
    } catch {
      // Tenta a copia de seguranca quando o arquivo principal esta invalido.
    }
  }
  return null;
}
