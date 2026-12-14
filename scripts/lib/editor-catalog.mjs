import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export function editorCatalog(root) {
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const context = vm.createContext({ window: { addEventListener() {} }, document: { addEventListener() {} }, localStorage: storage, sessionStorage: storage, URL, Intl, console });
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const match of index.matchAll(/<script src="\.\/([^"?]+)(?:\?[^\"]*)?"/g)) {
    const file = path.resolve(root, match[1]);
    if (!file.startsWith(path.resolve(root) + path.sep)) throw new Error('Invalid local script');
    new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file }).runInContext(context);
  }
  return JSON.parse(vm.runInContext('JSON.stringify(Array.from(nodeIndex.values(), n => ({id:n.id,label:n.label,summary:n.summary,body:n.body})))', context));
}
