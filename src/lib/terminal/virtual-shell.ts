
import { IDEState } from "@/store/ide-store";

type FileSystem = {
    files: Map<string, string>;
    folders: string[];
    updateFile: (path: string, content: string) => void;
};

export class VirtualShell {
    private cwd: string = "/";
    private fs: FileSystem;

    constructor(fs: FileSystem) {
        this.fs = fs;
    }

    setFileSystem(fs: FileSystem) {
        this.fs = fs;
    }

    formatOutput(text: string, color?: string): string {
        if (!color) return text;
        const colors: Record<string, string> = {
            green: '\x1b[32m',
            blue: '\x1b[34m',
            yellow: '\x1b[33m',
            red: '\x1b[31m',
            cyan: '\x1b[36m',
            reset: '\x1b[0m'
        };
        return `${colors[color] || ''}${text}${colors.reset}`;
    }

    async execute(commandStr: string): Promise<string> {
        const args = commandStr.trim().split(/\s+/);
        const cmd = args[0];
        const params = args.slice(1);

        switch (cmd) {
            case 'ls':
                return this.ls(params);
            case 'cd':
                return this.cd(params);
            case 'pwd':
                return this.cwd;
            case 'cat':
                return this.cat(params);
            case 'echo':
                return params.join(' ');
            case 'npm':
                return this.npm(params);
            case 'node':
                return this.node(params);
            case 'whoami':
                return 'dev';
            default:
                throw new Error(`command not found: ${cmd}`);
        }
    }

    private ls(args: string[]): string {
        // Simple ls implementation
        // Filter files/folders in current cwd
        // cwd is like "/" or "/src"
        
        const pathPrefix = this.cwd === "/" ? "" : this.cwd.slice(1) + "/";
        const entries = new Set<string>();

        // Check files
        for (const path of this.fs.files.keys()) {
            if (path.startsWith(pathPrefix)) {
                const relative = path.slice(pathPrefix.length);
                const firstPart = relative.split('/')[0];
                entries.add(firstPart);
            }
        }

        // Check explicit folders
        for (const folder of this.fs.folders) {
             if (folder.startsWith(pathPrefix)) {
                const relative = folder.slice(pathPrefix.length);
                const firstPart = relative.split('/')[0];
                if (firstPart) entries.add(firstPart);
            }
        }

        const sorted = Array.from(entries).sort();
        if (sorted.length === 0) return "";
        
        // Colorize output (directories blue, files white)
        return sorted.map(entry => {
            const fullPath = pathPrefix + entry;
            const isDir = this.fs.folders.includes(fullPath) || Array.from(this.fs.files.keys()).some(k => k.startsWith(fullPath + "/"));
            return isDir ? this.formatOutput(entry, 'blue') : entry;
        }).join('  ');
    }

    private cd(args: string[]): string {
        if (!args[0] || args[0] === "~") {
            this.cwd = "/";
            return "";
        }
        
        const target = args[0];
        // Handle ..
        if (target === "..") {
            if (this.cwd === "/") return "";
            const parts = this.cwd.split('/');
            parts.pop();
            this.cwd = parts.join('/') || "/";
            return "";
        }
        
        // Handle relative path
        const newPath = target.startsWith('/')
          ? target
          : this.cwd === "/" ? `/${target}` : `${this.cwd}/${target}`;

        // Validate existence (is it a folder?)
        const pathToCheck = newPath === "/" ? "" : newPath.slice(1);
        const isDir = this.fs.folders.includes(pathToCheck) || Array.from(this.fs.files.keys()).some(k => k.startsWith(pathToCheck + "/"));
        
        if (isDir || newPath === "/") {
            this.cwd = newPath;
            return "";
        } else {
            return `cd: no such file or directory: ${target}`;
        }
    }

    private cat(args: string[]): string {
        if (!args[0]) return "cat: missing argument";
        
        const filename = args[0];
        // Resolve path
        const pathPrefix = this.cwd === "/" ? "" : this.cwd.slice(1) + "/";
        const fullPath = pathPrefix + filename;

        if (this.fs.files.has(fullPath)) {
            return this.fs.files.get(fullPath) || "";
        } else {
            return `cat: ${filename}: No such file`;
        }
    }

    private npm(args: string[]): string {
        const subcmd = args[0];
        
        if (subcmd === "install" || subcmd === "i") {
             const pkg = args[1];
             if (pkg) {
                 // Install specific package
                 const pkgJsonPath = "package.json";
                 if (this.fs.files.has(pkgJsonPath)) {
                     try {
                         const content = JSON.parse(this.fs.files.get(pkgJsonPath)!);
                         content.dependencies = content.dependencies || {};
                         content.dependencies[pkg] = "latest";
                         this.fs.updateFile(pkgJsonPath, JSON.stringify(content, null, 2));
                         return this.formatOutput(`added 1 package: ${pkg}`, 'green');
                     } catch (e) {
                         return `npm ERR! Failed to parse package.json`;
                     }
                 } else {
                     return `npm ERR! No package.json found`;
                 }
             } else {
                 return this.formatOutput("audited 142 packages in 1s\nfound 0 vulnerabilities", 'green');
             }
        }

        if (subcmd === "run") {
            const script = args[1];
            if (!script) return "npm ERR! Missing script name";
            
            const pkgJsonPath = "package.json";
            if (this.fs.files.has(pkgJsonPath)) {
                 try {
                     const content = JSON.parse(this.fs.files.get(pkgJsonPath)!);
                     const command = content.scripts?.[script];
                     if (command) {
                         return `> ${content.name}@${content.version} ${script}\n> ${command}\n\n[Mock Output] Executed: ${command}`;
                     } else {
                         return `npm ERR! missing script: ${script}`;
                     }
                 } catch (e) {
                     return `npm ERR! Failed to parse package.json`;
                 }
             } else {
                 return `npm ERR! No package.json found`;
             }
        }

        return `npm: command not found or not implemented: ${subcmd}`;
    }
    
    private node(args: string[]): string {
        if (args.length === 0) return "Welcome to Node.js v20.0.0.\nType \".help\" for more information.";
        const file = args[0];
        // naive check
        if (file) {
             const pathPrefix = this.cwd === "/" ? "" : this.cwd.slice(1) + "/";
             const fullPath = pathPrefix + file;
             if (this.fs.files.has(fullPath)) {
                 return `[Node.js Mock] Executing ${file}...\n(Real execution requires a JS runtime container)`;
             }
             return `Error: Cannot find module '${file}'`;
        }
        return "";
    }
}
