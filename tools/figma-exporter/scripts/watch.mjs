import {watchFile, unwatchFile} from 'node:fs';
import path from 'node:path';

/** Small fixed-input project: polling avoids OS watcher limits and works with atomic saves. */
export function watchInputs(root, onChange, {interval = 500} = {}) {
  const inputs = ['src/code.ts', 'src/ui.html', 'manifest.json', 'tsconfig.json'];
  const subscriptions = inputs.map(name => {
    const file = path.join(root, name);
    const listener = (current, previous) => {
      if (current.mtimeMs !== previous.mtimeMs || current.size !== previous.size) onChange(name);
    };
    watchFile(file, {interval}, listener);
    return {file, listener};
  });
  return () => {for (const {file, listener} of subscriptions) unwatchFile(file, listener);};
}
