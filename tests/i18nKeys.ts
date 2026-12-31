import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { EN } from '@/i18n/en';

export const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && /\.tsx?$/.test(f.name)).map((f) => `${f.parentPath}/${f.name}`);
const TURKISH = /[çğıöşüÇĞİÖŞÜ]/;

/** Koddaki t('…') anahtarları, ve t() dışında kalmış Türkçe metinler. */
export function scan() {
  const keys = new Map<string, string>();
  const loose: string[] = [];
  const dynamic: string[] = [];
  for (const file of files('src')) {
    const data = /i18n\/|exerciseNames|exerciseAliases|exerciseWords|foodNames|foodWords|markerNames|umlauts|LanguagePicker|generated|src\/import\/|domain\/(foods|markers|foodPhoto|exerciseMatch|text|dates)\.ts|\.web\.ts/.test(file);
    const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (n: ts.Node, inside: boolean) => {
      let wrapped = inside;
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        if (n.expression.text === 't' || n.expression.text === 'tr') {
          const a = n.arguments[0];
          if (a && ts.isStringLiteralLike(a)) keys.set(a.text, file);
          else if (a) dynamic.push(`${file}: ${a.getText()}`);
          // argümanlar ayrıca denetlenir; yalnızca anahtarın kendisi sarılıdır
          n.arguments.forEach((x, i) => visit(x, i === 0));
          return;
        }
        if (n.expression.text === 'byLang') wrapped = true;
      }
      if (ts.isNewExpression(n) && n.expression.getText() === 'Error') wrapped = wrapped || /eksik'/.test(n.getText());
      const text = ts.isStringLiteralLike(n) ? n.text : ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) ? (n as ts.JsxText).text : null;
      if (text && !wrapped && !data && (TURKISH.test(text) || (text.trim() in EN && EN[text.trim()] !== text.trim())) && !/console\./.test(n.parent?.getText() ?? '')) loose.push(`${file}: ${text.trim().slice(0, 80)}`);
      ts.forEachChild(n, (c) => visit(c, wrapped));
    };
    visit(src, false);
  }
  return { keys, loose, dynamic };
}
