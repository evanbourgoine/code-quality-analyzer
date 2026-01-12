export interface CodeIssue {
    line: number;
    column: number;
    length: number;
    message: string;
    severity: 'error' | 'warning';
    code: string;
}

export function analyzeCode(code: string, language: string): CodeIssue[] {
    const issues: CodeIssue[] = [];
    const lines = code.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Check for common issues
        issues.push(...checkLineLength(line, i));
        issues.push(...checkUnusedVariables(line, i, language));
        issues.push(...checkConsoleLog(line, i, language));
        issues.push(...checkTodoComments(line, i));
        
        // Language-specific checks
        if (language === 'javascript' || language === 'typescript') {
            issues.push(...checkVarUsage(line, i));
            issues.push(...checkEqualityOperator(line, i));
        }
    }

    // Check function length
    issues.push(...checkFunctionLength(lines, language));

    return issues;
}

function checkLineLength(line: string, lineNum: number): CodeIssue[] {
    const MAX_LENGTH = 120;
    if (line.length > MAX_LENGTH) {
        return [{
            line: lineNum,
            column: MAX_LENGTH,
            length: line.length - MAX_LENGTH,
            message: `Line exceeds ${MAX_LENGTH} characters (${line.length})`,
            severity: 'warning',
            code: 'line-length'
        }];
    }
    return [];
}

function checkUnusedVariables(line: string, lineNum: number, language: string): CodeIssue[] {
    const issues: CodeIssue[] = [];
    
    // Simple check for declared but potentially unused variables
    const varPattern = /\b(const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=/g;
    let match;
    
    while ((match = varPattern.exec(line)) !== null) {
        const varName = match[2];
        // This is simplified - in real implementation, would check entire scope
        if (varName.startsWith('_')) {
            issues.push({
                line: lineNum,
                column: match.index,
                length: varName.length,
                message: `Variable '${varName}' starts with underscore (possibly unused)`,
                severity: 'warning',
                code: 'unused-variable'
            });
        }
    }
    
    return issues;
}

function checkConsoleLog(line: string, lineNum: number, language: string): CodeIssue[] {
    if (language === 'javascript' || language === 'typescript') {
        const match = line.match(/console\.(log|warn|error|debug)/);
        if (match) {
            return [{
                line: lineNum,
                column: line.indexOf(match[0]),
                length: match[0].length,
                message: 'Remove console statement before production',
                severity: 'warning',
                code: 'no-console'
            }];
        }
    }
    return [];
}

function checkTodoComments(line: string, lineNum: number): CodeIssue[] {
    const match = line.match(/\/\/\s*TODO:|#\s*TODO:/i);
    if (match) {
        return [{
            line: lineNum,
            column: line.indexOf(match[0]),
            length: match[0].length,
            message: 'TODO comment found',
            severity: 'warning',
            code: 'todo-comment'
        }];
    }
    return [];
}

function checkVarUsage(line: string, lineNum: number): CodeIssue[] {
    const match = line.match(/\bvar\s+/);
    if (match) {
        return [{
            line: lineNum,
            column: line.indexOf(match[0]),
            length: 3,
            message: "Use 'const' or 'let' instead of 'var'",
            severity: 'warning',
            code: 'no-var'
        }];
    }
    return [];
}

function checkEqualityOperator(line: string, lineNum: number): CodeIssue[] {
    const issues: CodeIssue[] = [];
    const pattern = /([^=!])={2}([^=])/g;
    let match;
    
    while ((match = pattern.exec(line)) !== null) {
        issues.push({
            line: lineNum,
            column: match.index + 1,
            length: 2,
            message: "Use '===' instead of '==' for comparison",
            severity: 'warning',
            code: 'strict-equality'
        });
    }
    
    return issues;
}

function checkFunctionLength(lines: string[], language: string): CodeIssue[] {
    const issues: CodeIssue[] = [];
    const MAX_FUNCTION_LENGTH = 50;
    
    let functionStart = -1;
    let braceCount = 0;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Detect function start (simplified)
        if (line.match(/function\s+\w+|=>\s*{|^\s*\w+\s*\([^)]*\)\s*{/)) {
            functionStart = i;
            braceCount = 0;
        }
        
        // Count braces
        braceCount += (line.match(/{/g) || []).length;
        braceCount -= (line.match(/}/g) || []).length;
        
        // Function end detected
        if (functionStart >= 0 && braceCount === 0 && line.includes('}')) {
            const functionLength = i - functionStart + 1;
            if (functionLength > MAX_FUNCTION_LENGTH) {
                issues.push({
                    line: functionStart,
                    column: 0,
                    length: 8,
                    message: `Function is ${functionLength} lines long (max ${MAX_FUNCTION_LENGTH})`,
                    severity: 'warning',
                    code: 'max-function-length'
                });
            }
            functionStart = -1;
        }
    }
    
    return issues;
}