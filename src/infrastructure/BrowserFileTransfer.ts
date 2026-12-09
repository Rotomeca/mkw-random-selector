import type { DownloadResult, FileTransfer } from '../application/ports';

const JSON_TYPE = 'application/json';

/** Fichiers via le navigateur : partage natif sur mobile si possible, sinon téléchargement ; import par `<input type="file">`. */
export class BrowserFileTransfer implements FileTransfer {
  async download(fileName: string, content: string): Promise<DownloadResult> {
    try {
      const file = new File([content], fileName, { type: JSON_TYPE });
      if (this.canShare(file)) return await this.share(file);
      this.save(file);
      return 'saved';
    } catch {
      return 'failed';
    }
  }

  pick(): Promise<string | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.hidden = true;
      const finish = (value: string | null): void => {
        input.remove();
        resolve(value);
      };
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return finish(null);
        file.text().then(finish, () => finish(null));
      });
      input.addEventListener('cancel', () => finish(null));
      document.body.append(input);
      input.click();
    });
  }

  private canShare(file: File): boolean {
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    return coarsePointer && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  }

  private async share(file: File): Promise<DownloadResult> {
    try {
      await navigator.share({ files: [file] });
      return 'saved';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }

  private save(file: File): void {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
