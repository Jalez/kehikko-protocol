import ts from 'typescript';
/** Bind only this source, without loading its dependencies or running the code being checked. */
function calls(path, text, visit) {
    const options = { allowJs: true, noResolve: true, noLib: true, types: [] };
    const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    const host = ts.createCompilerHost(options);
    host.getSourceFile = (name) => name === path ? file : undefined;
    const checker = ts.createProgram([path], options, host).getTypeChecker();
    function walk(node) {
        if (ts.isCallExpression(node))
            visit(node, checker);
        ts.forEachChild(node, walk);
    }
    walk(file);
}
/** Bun's fast scanner treats even a call to a local Node loader as a CommonJS dependency.
 * Mask only the callee bound to that factory. A free require of the very same path still counts. */
export function pageSource(path, text) {
    if (!text.includes('createRequire') || !text.includes('getBuiltinModule'))
        return text;
    const offsets = [];
    calls(path, text, (call, checker) => {
        if (!ts.isIdentifier(call.expression) || call.expression.text !== 'require')
            return;
        const declaration = checker.getSymbolAtLocation(call.expression)?.valueDeclaration;
        if (!declaration || !ts.isVariableDeclaration(declaration))
            return;
        if (!(declaration.parent.flags & ts.NodeFlags.Const))
            return;
        if (!ts.isBlock(declaration.parent.parent.parent))
            return;
        const factory = declaration.initializer?.getText();
        if (factory && /^process\.getBuiltinModule\(\s*['"](?:node:)?module['"]\s*\)\.createRequire\(import\.meta\.url\)$/.test(factory)) {
            offsets.push(call.expression.getStart());
        }
    });
    for (const at of offsets.reverse())
        text = text.slice(0, at) + 'loadDep' + text.slice(at + 'require'.length);
    return text;
}
/** Only the own, literal entries of the object enumerated into tool descriptors. */
export function mappedTools(path, text) {
    if (!text.includes('Object.keys'))
        return [];
    const names = [];
    calls(path, text, (call, checker) => {
        if (!ts.isPropertyAccessExpression(call.expression) || call.expression.name.text !== 'map')
            return;
        const keys = call.expression.expression;
        if (!ts.isCallExpression(keys) || keys.expression.getText() !== 'Object.keys')
            return;
        const registry = keys.arguments[0];
        const map = call.arguments[0];
        if (!registry || !map || !ts.isArrowFunction(map))
            return;
        const parameter = map.parameters[0]?.name.getText();
        const body = ts.isParenthesizedExpression(map.body) ? map.body.expression : map.body;
        if (!ts.isObjectLiteralExpression(body) || !body.properties.some((p) => p.name?.getText() === 'inputSchema'))
            return;
        const name = body.properties.find((p) => p.name?.getText() === 'name');
        if (!name || (ts.isPropertyAssignment(name) ? name.initializer.getText() : name.getText()) !== parameter)
            return;
        const declaration = checker.getSymbolAtLocation(registry)?.valueDeclaration;
        if (!declaration || !ts.isVariableDeclaration(declaration) || !declaration.initializer)
            return;
        if (!(declaration.parent.flags & ts.NodeFlags.Const))
            return;
        if (!ts.isObjectLiteralExpression(declaration.initializer))
            return;
        for (const { name } of declaration.initializer.properties) {
            if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name)))
                names.push(name.text);
        }
    });
    return names;
}
