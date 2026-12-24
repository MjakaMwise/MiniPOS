import { ShopError } from '@/lib/errors';

// Files, sharing and printing in the browser. For phones see files.ts.

export const canSaveToFolder = false;

/** The file goes to the downloads of the browser. */
export async function giveFile(name: string, text: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function saveToFolder(): Promise<boolean> {
  return false;
}

export function chooseFile(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(resolve, () => reject(new ShopError('errFile')));
    };
    input.click();
  });
}

/** The share menu of the browser, or the clipboard when it has none. */
export async function shareText(text: string): Promise<'shared' | 'copied'> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      // Closed without sharing
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}

/** Prints only the receipt, not the page around it. */
export async function printPage(html: string): Promise<void> {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.srcdoc = html;
  await new Promise((resolve) => {
    frame.onload = resolve;
    document.body.append(frame);
  });
  const page = frame.contentWindow;
  if (!page) throw new ShopError('errPrint');
  page.onafterprint = () => frame.remove();
  page.focus();
  page.print();
}
