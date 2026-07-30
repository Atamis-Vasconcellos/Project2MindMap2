'use client';

import { useState } from 'react';
import { UploadCloud, Loader2, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  onFiles: (files: { name: string; path: string; content: string }[]) => void;
  loading: string | null;
}

/** Recursively read a FileSystemDirectoryEntry into a flat list of file entries. */
async function readDirEntries(
  entry: FileSystemEntry,
  prefix: string
): Promise<{ entry: FileSystemFileEntry; path: string }[]> {
  if (entry.isFile) {
    return [{ entry: entry as FileSystemFileEntry, path: prefix + entry.name }];
  }
  if (entry.isDirectory) {
    const dir = entry as FileSystemDirectoryEntry;
    return new Promise((resolve) => {
      const reader = dir.createReader();
      const all: { entry: FileSystemFileEntry; path: string }[] = [];
      const readBatch = () => {
        reader.readEntries(async (entries) => {
          if (entries.length === 0) {
            resolve(all);
            return;
          }
          for (const e of entries) {
            const sub = await readDirEntries(e, prefix + entry.name + '/');
            all.push(...sub);
          }
          readBatch(); // keep reading (readEntries returns in batches of ~100)
        });
      };
      readBatch();
    });
  }
  return [];
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function ImportDropzone({ onFiles, loading }: Props) {
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const items = e.dataTransfer.items;
    const collected: { name: string; path: string; content: string }[] = [];

    if (items && items.length > 0 && items[0].webkitGetAsEntry) {
      // Folder drop path
      const entries: FileSystemEntry[] = [];
      for (let i = 0; i < items.length; i++) {
        const entry = items[i].webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
      const fileEntries: { entry: FileSystemFileEntry; path: string }[] = [];
      for (const entry of entries) {
        const sub = await readDirEntries(entry, '');
        fileEntries.push(...sub);
      }
      // Filter to graph.json + .md (ignore graph.html, cache/, etc.)
      const relevant = fileEntries.filter(
        (f) => f.path.endsWith('.json') || f.path.endsWith('.md')
      );
      for (const f of relevant) {
        const file = await new Promise<File>((resolve) => f.entry.file(resolve));
        const content = await readFileAsText(file);
        collected.push({ name: file.name, path: f.path, content });
      }
    } else {
      // Plain file drop
      const files = Array.from(e.dataTransfer.files);
      for (const file of files) {
        if (!file.name.endsWith('.json') && !file.name.endsWith('.md')) continue;
        const content = await readFileAsText(file);
        collected.push({ name: file.name, path: file.name, content });
      }
    }

    if (collected.length > 0) onFiles(collected);
  };

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 cursor-pointer transition-colors',
        dragOver
          ? 'border-primary bg-primary/5'
          : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-accent/50'
      )}
    >
      <input
        type="file"
        accept=".json,.md,application/json"
        multiple
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          const collected: { name: string; path: string; content: string }[] = [];
          for (const file of files) {
            const content = await readFileAsText(file);
            collected.push({ name: file.name, path: file.name, content });
          }
          if (collected.length > 0) onFiles(collected);
          e.target.value = '';
        }}
      />
      {loading ? (
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      ) : (
        <div className="flex flex-col items-center gap-1">
          <UploadCloud className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <div className="text-center">
        <p className="text-sm font-medium">
          {loading ? `Carregando ${loading}…` : 'Arraste a pasta graphify-out/ ou os arquivos'}
        </p>
        <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
          <FolderOpen className="h-3 w-3" />
          graph.json (obrigatório) + .md (opcional) · clique para selecionar
        </p>
      </div>
    </label>
  );
}
