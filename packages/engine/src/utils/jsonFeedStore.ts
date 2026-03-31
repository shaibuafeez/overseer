import { access, readFile } from "node:fs/promises";

export class JsonFeedStore<T> {
  private postedValue: T | null = null;

  constructor(private readonly filePath: string) {}

  setPostedValue(value: T): void {
    this.postedValue = value;
  }

  async readOr(defaultValue: T): Promise<T> {
    if (this.postedValue !== null) {
      return this.postedValue;
    }

    try {
      await access(this.filePath);
      const content = await readFile(this.filePath, "utf8");
      return JSON.parse(content) as T;
    } catch {
      return defaultValue;
    }
  }
}
