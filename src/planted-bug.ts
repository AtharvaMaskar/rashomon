import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import ts from "typescript";

const MAX_BUGS = 12;
const MAX_FILE_BUGS = 40;

const SWAPS: Partial<Record<ts.SyntaxKind, string>> = {
  [ts.SyntaxKind.GreaterThanToken]: ">=",
  [ts.SyntaxKind.GreaterThanEqualsToken]: ">",
  [ts.SyntaxKind.LessThanToken]: "<=",
  [ts.SyntaxKind.LessThanEqualsToken]: "<",
  [ts.SyntaxKind.PlusToken]: "-",
  [ts.SyntaxKind.MinusToken]: "+",
};

/** The body of a top-level `function fn` or `const fn = () =>`. */
function findBody(file: ts.SourceFile, fn: string): ts.ConciseBody | undefined {
  for (const statement of file.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === fn && statement.body) return statement.body;
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList.declarations) {
      if (!ts.isIdentifier(name) || name.text !== fn || !initializer) continue;
      if (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)) return initializer.body;
    }
  }
  return undefined;
}

/** The first expression the function itself returns; returns of nested functions do not count. */
function firstReturn(node: ts.Node): ts.Expression | undefined {
  if (ts.isReturnStatement(node)) return node.expression;
  if (ts.isFunctionLike(node) || ts.isClassLike(node)) return undefined;
  return ts.forEachChild(node, firstReturn);
}

/** The names of all top-level functions, in source order. */
function functionNames(file: ts.SourceFile): string[] {
  return file.statements.flatMap((statement) => {
    if (ts.isFunctionDeclaration(statement)) return statement.name && statement.body ? [statement.name.text] : [];
    if (!ts.isVariableStatement(statement)) return [];
    return statement.declarationList.declarations.flatMap(({ name }) =>
      ts.isIdentifier(name) && findBody(file, name.text) ? [name.text] : [],
    );
  });
}

export type Mutant = { targetDir: string; modulePath: string; sourceFile: string; source: string; into: string };

/**
 * Copies the target's built folder into `into`, rebuilds the one `sourceFile` there from `source`,
 * and returns the copy's path of `modulePath`.
 */
// ponytail: assumes <built>/x.js comes from <sources>/x.ts, and does not read the target's tsconfig.
export function buildMutant({ targetDir, modulePath, sourceFile, source, into }: Mutant): string {
  const module = relative(targetDir, resolve(targetDir, modulePath));
  const lib = module.split(sep)[0]!;
  if (lib === module || lib === "..") throw new Error("the built module is not in a folder of the target");
  rmSync(into, { recursive: true, force: true });
  cpSync(join(targetDir, lib), join(into, lib), { recursive: true });
  const built = join(into, lib, ...sourceFile.split(sep).slice(1)).replace(/\.tsx?$/, ".js");
  if (!existsSync(built)) throw new Error(`there is no built file for ${sourceFile}`);
  const commonJs = /\bexports\b|\brequire\(/.test(readFileSync(built, "utf8"));
  const compilerOptions = {
    module: commonJs ? ts.ModuleKind.CommonJS : ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  };
  writeFileSync(built, ts.transpileModule(source, { compilerOptions }).outputText);
  return join(into, module);
}

type Bug = { label: string; source: string };
const parse = (source: string) => ts.createSourceFile("target.ts", source, ts.ScriptTarget.Latest, true);

/** Up to 12 copies of `source`, each with one small bug in the body of `fn`, in source order. */
export function plantBugs(source: string, fn: string): Bug[] {
  const file = parse(source);
  const body = findBody(file, fn);
  return body ? bugsIn(source, file, body).slice(0, MAX_BUGS) : [];
}

/** Bugs inside `fn` first, then in the file's other top-level functions (its helpers), up to 40 in total. */
export function plantBugsInFile(source: string, fn: string): Bug[] {
  const file = parse(source);
  return [...new Set([fn, ...functionNames(file)])]
    .flatMap((name) => {
      const body = findBody(file, name);
      return body ? bugsIn(source, file, body) : [];
    })
    .slice(0, MAX_FILE_BUGS);
}

function bugsIn(source: string, file: ts.SourceFile, body: ts.ConciseBody): Bug[] {
  const edits: { start: number; end: number; text: string }[] = [];
  const replace = (node: ts.Node, text: string) =>
    edits.push({ start: node.getStart(file), end: node.end, text });

  const returned = ts.isBlock(body) ? firstReturn(body) : body;
  if (returned && returned.getText(file) !== "0") replace(returned, "0");

  const visit = (node: ts.Node): void => {
    if (ts.isTypeNode(node) || ts.isInterfaceDeclaration(node)) return;
    if (ts.isBinaryExpression(node)) {
      const swap = SWAPS[node.operatorToken.kind];
      if (swap) replace(node.operatorToken, swap);
    } else if (ts.isPropertyAccessExpression(node) && node.expression.getText(file) === "Math") {
      if (node.name.text === "max") replace(node.name, "min");
      if (node.name.text === "min") replace(node.name, "max");
    } else if (ts.isNumericLiteral(node) && (node.parent as ts.NamedDeclaration).name !== node) {
      const number = Number(node.text);
      // A trailing dot matters in `1..toString()`.
      const dot = node.getText(file).endsWith(".") ? "." : "";
      if (number + 1 !== number) replace(node, `${number + 1}${dot}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(body);

  return edits
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .map(({ start, end, text }) => {
      const before = source.slice(0, start);
      const after = source.slice(end);
      const original = source.slice(start, end);
      // Keep tokens apart: `a+-b` must not become `a--b`, nor `return(x)` become `return0`.
      const left = (text === "0" && /[\w$]$/.test(before)) || ((text === "+" || text === "-") && before.endsWith(text));
      const right = (text === "0" && /^[\w$]/.test(after)) || ((text === "+" || text === "-") && after.startsWith(text));
      const line = file.getLineAndCharacterOfPosition(start).line + 1;
      return {
        label: `line ${line}: ${original.replace(/\s+/g, " ").slice(0, 40)} -> ${text}`,
        source: `${before}${left ? " " : ""}${text}${right ? " " : ""}${after}`,
      };
    });
}
