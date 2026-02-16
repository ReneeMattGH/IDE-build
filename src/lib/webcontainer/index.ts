import { WebContainer } from '@webcontainer/api';
import { FileSystemTree } from '@webcontainer/api';

let webcontainerInstance: WebContainer | null = null;

export const getWebContainerInstance = async (): Promise<WebContainer> => {
  if (!webcontainerInstance) {
    webcontainerInstance = await WebContainer.boot();
  }
  return webcontainerInstance;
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

export const readFileTree = async (instance: WebContainer, path = '.'): Promise<Map<string, string>> => {
    const files = new Map<string, string>();
    const entries = await instance.fs.readdir(path, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path === '.' ? entry.name : `${path}/${entry.name}`;
        
        // Skip node_modules and hidden files for performance
        if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.next' || entry.name === 'dist') {
            continue;
        }

        if (entry.isFile()) {
            const content = await instance.fs.readFile(fullPath, 'utf-8');
            files.set(fullPath, content);
        } else if (entry.isDirectory()) {
            const subFiles = await readFileTree(instance, fullPath);
            for (const [subPath, subContent] of subFiles) {
                files.set(subPath, subContent);
            }
        }
    }
    return files;
};
