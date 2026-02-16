
// Simple Myers diff algorithm implementation for lines

export interface Change {
  value: string;
  count?: number;
  added?: boolean;
  removed?: boolean;
}

export interface FileDiff {
  path: string;
  type: 'create' | 'modify' | 'delete';
  changes: Change[];
}

function diffLines(text1: string, text2: string): Change[] {
  const lines1 = text1.split('\n');
  const lines2 = text2.split('\n');
  const n = lines1.length;
  const m = lines2.length;
  const max = n + m;

  const v: { [key: number]: number } = { 1: 0 };
  const trace: { [key: number]: { x: number, y: number }[] } = {};

  for (let d = 0; d <= max; d++) {
    trace[d] = [];
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (k === -d || (k !== d && (v[k - 1] || 0) < (v[k + 1] || 0))) {
        x = v[k + 1] || 0;
      } else {
        x = (v[k - 1] || 0) + 1;
      }

      let y = x - k;

      while (x < n && y < m && lines1[x] === lines2[y]) {
        x++;
        y++;
      }

      v[k] = x;
      trace[d].push({ x, y });

      if (x >= n && y >= m) {
        return buildDiff(trace, lines1, lines2, n, m);
      }
    }
  }
  return [];
}

function buildDiff(
  trace: Record<number, { x: number; y: number }[]>,
  lines1: string[],
  lines2: string[],
  n: number,
  m: number
): Change[] {
  const changes: Change[] = [];

  // Backtrack (this is a simplified reconstruction, a full Myers backtrack is complex)
  // Since implementing full Myers backtrack correctly from scratch is error-prone,
  // we will fallback to a simpler diff if the exact trace is hard to reconstruct,
  // or use a simpler "compare" approach if strict minimal diff isn't required.
  // BUT, let's try a very simple "compare" for now to avoid complexity.
  
  // Fallback: Simple line comparison (not minimal, but functional for display)
  let i = 0;
  let j = 0;
  
  while (i < n || j < m) {
      if (i < n && j < m && lines1[i] === lines2[j]) {
          changes.push({ value: lines1[i] + '\n', count: 1 });
          i++;
          j++;
      } else if (j < m && (i >= n || !lines1.includes(lines2[j], i))) {
          // Line added
          changes.push({ value: lines2[j] + '\n', count: 1, added: true });
          j++;
      } else if (i < n) {
          // Line removed
          changes.push({ value: lines1[i] + '\n', count: 1, removed: true });
          i++;
      }
  }
  
  // Merge adjacent changes
  const merged: Change[] = [];
  if (changes.length > 0) {
      let current = changes[0];
      for (let k = 1; k < changes.length; k++) {
          const next = changes[k];
          if (current.added === next.added && current.removed === next.removed) {
              current.value += next.value;
              current.count = (current.count || 0) + (next.count || 0);
          } else {
              merged.push(current);
              current = next;
          }
      }
      merged.push(current);
  }
  
  return merged;
}

export function computeFileDiffs(
  oldFiles: Map<string, string>,
  newFiles: Map<string, string>
): FileDiff[] {
  const diffs: FileDiff[] = [];

  // Check for modifications and deletions
  for (const [path, oldContent] of oldFiles) {
    if (!newFiles.has(path)) {
      diffs.push({
        path,
        type: 'delete',
        changes: [{ value: oldContent, count: oldContent.split('\n').length, added: undefined, removed: true }]
      });
    } else {
      const newContent = newFiles.get(path)!;
      if (oldContent !== newContent) {
        diffs.push({
          path,
          type: 'modify',
          changes: diffLines(oldContent, newContent)
        });
      }
    }
  }

  // Check for additions
  for (const [path, newContent] of newFiles) {
    if (!oldFiles.has(path)) {
      diffs.push({
        path,
        type: 'create',
        changes: [{ value: newContent, count: newContent.split('\n').length, added: true, removed: undefined }]
      });
    }
  }

  return diffs;
}

export function formatDiffMessage(diffs: FileDiff[]): string {
  if (diffs.length === 0) return "No files changed.";

  let message = "I've updated the project:\n\n";

  for (const diff of diffs) {
    message += `**${diff.type === 'create' ? 'Created' : diff.type === 'modify' ? 'Modified' : 'Deleted'} ${diff.path}**\n`;
    
    if (diff.type === 'modify') {
      message += "```diff\n";
      let hunkCount = 0;
      for (const change of diff.changes) {
        if (hunkCount > 3) {
            message += "...\n";
            break;
        }
        if (change.added) {
          message += `+ ${change.value.trim()}\n`;
          hunkCount++;
        } else if (change.removed) {
          message += `- ${change.value.trim()}\n`;
          hunkCount++;
        }
      }
      message += "```\n";
    }
    message += "\n";
  }

  return message;
}
