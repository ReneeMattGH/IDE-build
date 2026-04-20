import { WebContainer } from '@webcontainer/api';
import { FileSystemTree } from '@webcontainer/api';

let webcontainerPromise: Promise<WebContainer> | null = null;

export const getWebContainerInstance = async (): Promise<WebContainer> => {
  if (!webcontainerPromise) {
    webcontainerPromise = WebContainer.boot();
  }
  return webcontainerPromise;
};

export const mapToFileSystemTree = (files: Map<string, string>): FileSystemTree => {
  const tree: FileSystemTree = {};

  for (const [path, content] of files) {
    const parts = path.split('/');
    let currentLevel = tree;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;

      if (isFile) {
        currentLevel[part] = {
          file: {
            contents: content,
          },
        };
      } else {
        if (!currentLevel[part]) {
          currentLevel[part] = {
            directory: {},
          };
        }
        currentLevel = (currentLevel[part] as { directory: FileSystemTree }).directory;
      }
    }
  }

  return tree;
};

export const readFileTree = async (instance: WebContainer, path = '.', visited = new Set<string>()): Promise<Map<string, string>> => {
    const files = new Map<string, string>();
    
    // Simple circular reference check
    if (visited.has(path)) return files;
    visited.add(path);

    const entries = await instance.fs.readdir(path, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path === '.' ? entry.name : `${path}/${entry.name}`;
        
        // Skip node_modules and other heavy/hidden dirs for performance
        if (['node_modules', '.git', '.next', 'dist', '.cache', '.turbo'].includes(entry.name)) {
            continue;
        }

        if (entry.isFile()) {
            try {
                const content = await instance.fs.readFile(fullPath, 'utf-8');
                files.set(fullPath, content);
            } catch (e) {
                console.warn(`Failed to read file ${fullPath}`, e);
            }
        } else if (entry.isDirectory()) {
            try {
                const subFiles = await readFileTree(instance, fullPath, visited);
                for (const [subPath, subContent] of subFiles) {
                    files.set(subPath, subContent);
                }
            } catch (e) {
                console.warn(`Failed to read directory ${fullPath}`, e);
            }
        }
    }
    return files;
};
