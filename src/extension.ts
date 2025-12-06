// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import * as path from "path";

// Interface to hold parsed parameter information
interface ParameterInfo {
    name: string;
    type: string | null;
    defaultValue: string | null;
}

// Interface to hold parsed function information
interface FunctionInfo {
    name: string;
    params: ParameterInfo[];
    returnType: string | null;
    body: string;
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
    console.log('Congratulations, your extension "fuzzslicer" is now active!');

    // Hello World command
    const helloWorldDisposable = vscode.commands.registerCommand(
        "fuzzslicer.helloWorld",
        () => {
            vscode.window.showInformationMessage(
                "Hello World from FuzzSlicer!"
            );
        }
    );

    // Extract Python function command
    const extractFunctionDisposable = vscode.commands.registerCommand(
        "fuzzslicer.extractFunction",
        async () => {
            const editor = vscode.window.activeTextEditor;

            if (!editor) {
                vscode.window.showErrorMessage("No active editor found");
                return;
            }

            if (editor.document.languageId !== "python") {
                vscode.window.showErrorMessage(
                    "This command only works with Python files"
                );
                return;
            }

            const document = editor.document;
            const position = editor.selection.active;

            try {
                // Get document symbols using VS Code's built-in symbol provider
                const symbols = await vscode.commands.executeCommand<
                    vscode.DocumentSymbol[]
                >("vscode.executeDocumentSymbolProvider", document.uri);

                if (!symbols || symbols.length === 0) {
                    vscode.window.showErrorMessage(
                        "No symbols found. Make sure the Python extension is installed and active."
                    );
                    return;
                }

                // Find the function containing the cursor
                const functionSymbol = findFunctionAtPosition(
                    symbols,
                    position
                );

                if (!functionSymbol) {
                    vscode.window.showErrorMessage(
                        "No function found at cursor position"
                    );
                    return;
                }

                // Extract the function text
                const functionText = document.getText(functionSymbol.range);
                const functionName = functionSymbol.name;

                // Extract imports from the original file (they might be needed)
                const imports = extractImports(document);

                // Generate the new file content
                const newFileContent = generateExtractedFile(
                    functionText,
                    functionName,
                    imports
                );

                // Create a new untitled document with the extracted function
                const newDocument = await vscode.workspace.openTextDocument({
                    language: "python",
                    content: newFileContent,
                });

                await vscode.window.showTextDocument(
                    newDocument,
                    vscode.ViewColumn.Beside
                );
                vscode.window.showInformationMessage(
                    `Function '${functionName}' extracted successfully!`
                );
            } catch (error) {
                vscode.window.showErrorMessage(
                    `Error extracting function: ${error}`
                );
            }
        }
    );

    // Generate Atheris fuzzing harness command
    const generateFuzzHarnessDisposable = vscode.commands.registerCommand(
        "fuzzslicer.generateFuzzHarness",
        async () => {
            const editor = vscode.window.activeTextEditor;

            if (!editor) {
                vscode.window.showErrorMessage("No active editor found");
                return;
            }

            if (editor.document.languageId !== "python") {
                vscode.window.showErrorMessage(
                    "This command only works with Python files"
                );
                return;
            }

            const document = editor.document;
            const position = editor.selection.active;

            try {
                const symbols = await vscode.commands.executeCommand<
                    vscode.DocumentSymbol[]
                >("vscode.executeDocumentSymbolProvider", document.uri);

                if (!symbols || symbols.length === 0) {
                    vscode.window.showErrorMessage(
                        "No symbols found. Make sure the Python extension is installed and active."
                    );
                    return;
                }

                const functionSymbol = findFunctionAtPosition(
                    symbols,
                    position
                );

                if (!functionSymbol) {
                    vscode.window.showErrorMessage(
                        "No function found at cursor position"
                    );
                    return;
                }

                const functionText = document.getText(functionSymbol.range);
                const functionInfo = parseFunctionSignature(functionText);

                if (!functionInfo) {
                    vscode.window.showErrorMessage(
                        "Could not parse function signature"
                    );
                    return;
                }

                // Check if function has type hints - warn but allow continuing
                const hasTypeHints = functionInfo.params.some(
                    (p) => p.type !== null
                );
                if (!hasTypeHints && functionInfo.params.length > 0) {
                    const proceed = await vscode.window.showWarningMessage(
                        "This function has no type hints. Parameters will default to 'bytes'. Continue?",
                        "Yes",
                        "No"
                    );
                    if (proceed !== "Yes") {
                        return;
                    }
                }

                const imports = extractImports(document);
                const fuzzHarness = generateAtherisFuzzHarness(
                    functionText,
                    functionInfo,
                    imports
                );

                const newDocument = await vscode.workspace.openTextDocument({
                    language: "python",
                    content: fuzzHarness,
                });

                await vscode.window.showTextDocument(
                    newDocument,
                    vscode.ViewColumn.Beside
                );
                vscode.window.showInformationMessage(
                    `Atheris fuzz harness for '${functionInfo.name}' generated!`
                );
            } catch (error) {
                vscode.window.showErrorMessage(
                    `Error generating fuzz harness: ${error}`
                );
            }
        }
    );

    context.subscriptions.push(
        helloWorldDisposable,
        extractFunctionDisposable,
        generateFuzzHarnessDisposable
    );
}

/**
 * Recursively find a function symbol that contains the given position
 */
function findFunctionAtPosition(
    symbols: vscode.DocumentSymbol[],
    position: vscode.Position
): vscode.DocumentSymbol | undefined {
    for (const symbol of symbols) {
        // Check if this symbol contains the position
        if (symbol.range.contains(position)) {
            // If it's a function, check if there's a nested function that's more specific
            if (
                symbol.kind === vscode.SymbolKind.Function ||
                symbol.kind === vscode.SymbolKind.Method
            ) {
                // Check children for a more specific match
                if (symbol.children && symbol.children.length > 0) {
                    const nestedFunction = findFunctionAtPosition(
                        symbol.children,
                        position
                    );
                    if (nestedFunction) {
                        return nestedFunction;
                    }
                }
                return symbol;
            }

            // If it's a class, search within it for methods
            if (symbol.kind === vscode.SymbolKind.Class && symbol.children) {
                const methodInClass = findFunctionAtPosition(
                    symbol.children,
                    position
                );
                if (methodInClass) {
                    return methodInClass;
                }
            }

            // Check children for any other container types
            if (symbol.children && symbol.children.length > 0) {
                const childResult = findFunctionAtPosition(
                    symbol.children,
                    position
                );
                if (childResult) {
                    return childResult;
                }
            }
        }
    }
    return undefined;
}

/**
 * Extract import statements from the document
 */
function extractImports(document: vscode.TextDocument): string[] {
    const imports: string[] = [];
    const text = document.getText();
    const lines = text.split("\n");

    for (const line of lines) {
        const trimmedLine = line.trim();
        if (
            trimmedLine.startsWith("import ") ||
            trimmedLine.startsWith("from ")
        ) {
            imports.push(line);
        }
        // Stop looking for imports after we hit non-import code (excluding comments and blank lines)
        if (
            trimmedLine &&
            !trimmedLine.startsWith("#") &&
            !trimmedLine.startsWith("import ") &&
            !trimmedLine.startsWith("from ") &&
            !trimmedLine.startsWith('"""') &&
            !trimmedLine.startsWith("'''")
        ) {
            // Check if we're past the import section
            if (imports.length > 0) {
                break;
            }
        }
    }

    return imports;
}

/**
 * Extract function parameters for the test call template
 */
function extractFunctionParams(functionText: string): string[] {
    const match = functionText.match(/def\s+\w+\s*\(([^)]*)\)/);
    if (!match) {
        return [];
    }

    const paramsString = match[1];
    if (!paramsString.trim()) {
        return [];
    }

    // Parse parameters (simplified - handles basic cases)
    const params: string[] = [];
    let depth = 0;
    let currentParam = "";

    for (const char of paramsString) {
        if (char === "[" || char === "(" || char === "{") {
            depth++;
            currentParam += char;
        } else if (char === "]" || char === ")" || char === "}") {
            depth--;
            currentParam += char;
        } else if (char === "," && depth === 0) {
            if (currentParam.trim()) {
                params.push(currentParam.trim());
            }
            currentParam = "";
        } else {
            currentParam += char;
        }
    }
    if (currentParam.trim()) {
        params.push(currentParam.trim());
    }

    // Extract just the parameter names (remove type hints and defaults)
    return params
        .map((param) => {
            // Remove 'self' and 'cls' parameters
            const name = param.split(":")[0].split("=")[0].trim();
            if (name === "self" || name === "cls") {
                return "";
            }
            return name;
        })
        .filter((name) => name && !name.startsWith("*"));
}

/**
 * Generate the content for the extracted function file
 */
function generateExtractedFile(
    functionText: string,
    functionName: string,
    imports: string[]
): string {
    const params = extractFunctionParams(functionText);
    
    // Check if function has type hints
    const hasTypeHints = functionText.match(/def\s+\w+\s*\([^)]*:[^)]+\)/) !== null;

    let content = `# Extracted function: ${functionName}\n`;
    content += `# Generated by FuzzSlicer\n\n`;

    // Add imports
    if (imports.length > 0) {
        content += `# Original imports (uncomment as needed)\n`;
        for (const imp of imports) {
            content += `# ${imp}\n`;
        }
        content += "\n";
    }

    // Add the function
    content += functionText;
    content += "\n\n";

    // Add a section to test/run the function
    content += `# ${"=".repeat(50)}\n`;
    content += `# Test/Run the function with your own arguments below\n`;
    content += `# ${"=".repeat(50)}\n\n`;
    content += `if __name__ == "__main__":\n`;

    if (params.length > 0) {
        content += `    # TODO: Set your argument values here\n`;
        for (const param of params) {
            content += `    ${param} = None  # Set your value\n`;
        }
        content += `\n`;
        content += `    # Call the function\n`;
        content += `    result = ${functionName}(${params.join(", ")})\n`;
    } else {
        content += `    # Call the function\n`;
        content += `    result = ${functionName}()\n`;
    }

    content += `    print(f"Result: {result}")\n`;

    // Add MonkeyType instructions for untyped functions
    if (!hasTypeHints && params.length > 0) {
        content += `\n\n# ${"=".repeat(50)}\n`;
        content += `# INFER TYPES WITH MONKEYTYPE (for untyped functions)\n`;
        content += `# ${"=".repeat(50)}\n`;
        content += `# This function has no type hints. You can infer types by running:\n`;
        content += `#\n`;
        content += `#   pip install monkeytype\n`;
        content += `#   monkeytype run this_file.py\n`;
        content += `#   monkeytype stub __main__\n`;
        content += `#\n`;
        content += `# This will output inferred types like:\n`;
        content += `#   def ${functionName}(${params.map(p => p + ': <inferred_type>').join(', ')}) -> <return_type>: ...\n`;
        content += `#\n`;
        content += `# Then use those types when generating your Atheris fuzz harness.\n`;
    }

    return content;
}

/**
 * Parse a function signature to extract detailed type information
 */
function parseFunctionSignature(functionText: string): FunctionInfo | null {
    // Match function definition with optional return type
    const defMatch = functionText.match(
        /def\s+(\w+)\s*\(([^)]*)\)\s*(?:->\s*([^:]+))?:/
    );
    if (!defMatch) {
        return null;
    }

    const name = defMatch[1];
    const paramsString = defMatch[2];
    const returnType = defMatch[3]?.trim() || null;

    const params = parseParameters(paramsString);

    return {
        name,
        params,
        returnType,
        body: functionText,
    };
}

/**
 * Parse parameter string into structured parameter info with types
 */
function parseParameters(paramsString: string): ParameterInfo[] {
    if (!paramsString.trim()) {
        return [];
    }

    const params: ParameterInfo[] = [];
    let depth = 0;
    let currentParam = "";

    // Split by comma, respecting nested brackets
    for (const char of paramsString) {
        if (char === "[" || char === "(" || char === "{") {
            depth++;
            currentParam += char;
        } else if (char === "]" || char === ")" || char === "}") {
            depth--;
            currentParam += char;
        } else if (char === "," && depth === 0) {
            if (currentParam.trim()) {
                const parsed = parseOneParameter(currentParam.trim());
                if (parsed) {
                    params.push(parsed);
                }
            }
            currentParam = "";
        } else {
            currentParam += char;
        }
    }

    if (currentParam.trim()) {
        const parsed = parseOneParameter(currentParam.trim());
        if (parsed) {
            params.push(parsed);
        }
    }

    return params;
}

/**
 * Parse a single parameter string like "name: Type = default"
 */
function parseOneParameter(param: string): ParameterInfo | null {
    // Skip self, cls, *args, **kwargs
    const trimmed = param.trim();
    if (
        trimmed === "self" ||
        trimmed === "cls" ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("**")
    ) {
        return null;
    }

    let name: string;
    let type: string | null = null;
    let defaultValue: string | null = null;

    // Check for type annotation
    const colonIndex = trimmed.indexOf(":");
    if (colonIndex !== -1) {
        name = trimmed.substring(0, colonIndex).trim();
        const rest = trimmed.substring(colonIndex + 1).trim();

        // Check for default value
        const equalsIndex = findEqualsOutsideBrackets(rest);
        if (equalsIndex !== -1) {
            type = rest.substring(0, equalsIndex).trim();
            defaultValue = rest.substring(equalsIndex + 1).trim();
        } else {
            type = rest;
        }
    } else {
        // No type annotation, check for default value
        const equalsIndex = trimmed.indexOf("=");
        if (equalsIndex !== -1) {
            name = trimmed.substring(0, equalsIndex).trim();
            defaultValue = trimmed.substring(equalsIndex + 1).trim();
        } else {
            name = trimmed;
        }
    }

    return { name, type, defaultValue };
}

/**
 * Find the index of '=' that's not inside brackets
 */
function findEqualsOutsideBrackets(s: string): number {
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
        const char = s[i];
        if (char === "[" || char === "(" || char === "{") {
            depth++;
        } else if (char === "]" || char === ")" || char === "}") {
            depth--;
        } else if (char === "=" && depth === 0) {
            return i;
        }
    }
    return -1;
}

/**
 * Generate Atheris fuzz harness for a typed function
 */
function generateAtherisFuzzHarness(
    functionText: string,
    functionInfo: FunctionInfo,
    imports: string[]
): string {
    let content = `#!/usr/bin/env python3
"""
Atheris Fuzz Harness for: ${functionInfo.name}
Generated by FuzzSlicer

To run:
    pip install atheris
    python this_file.py

Options:
    -atheris_runs=<N>      Run N iterations then exit
    -max_len=<N>           Maximum input length
    -seed=<N>              Random seed for reproducibility
    -help=1                Show all Atheris/libFuzzer options
"""

import atheris

# Enable instrumentation for coverage-guided fuzzing
# This MUST be done before importing the target module
with atheris.instrument_imports():
    import sys
    from typing import Any, Union, get_origin, get_args

`;

    // Add original imports (inside instrumentation block)
    if (imports.length > 0) {
        content += `    # Original imports from source file (instrumented)\n`;
        for (const imp of imports) {
            // Indent imports to be inside the with block
            content += `    ${imp.trim()}\n`;
        }
    }

    content += `\n`;

    // Add the function
    content += `# Target function to fuzz\n`;
    content += functionText;
    content += "\n\n";

    // Generate type-aware fuzz data consumers
    content += generateFuzzDataConsumers();
    content += "\n";

    // Generate the TestOneInput function
    content += generateTestOneInput(functionInfo);
    content += "\n";

    // Add main entry point
    content += `def main():
    # Configure Atheris with instrumentation
    # You can add command line args like: -atheris_runs=10000
    atheris.Setup(sys.argv, TestOneInput)
    
    # Run the fuzzer - will continue until crash or Ctrl+C
    atheris.Fuzz()


if __name__ == "__main__":
    main()
`;

    return content;
}

/**
 * Generate helper functions for consuming fuzz data by type
 */
function generateFuzzDataConsumers(): string {
    return `
# =============================================================================
# Fuzz Data Consumers - Generate typed values from fuzzer data
# =============================================================================

class FuzzDataProvider:
    """Helper class to consume fuzz data and produce typed values."""
    
    def __init__(self, fdp: atheris.FuzzedDataProvider):
        self.fdp = fdp
    
    def consume_int(self, min_val: int = -2**31, max_val: int = 2**31 - 1) -> int:
        """Consume an integer within range."""
        return self.fdp.ConsumeIntInRange(min_val, max_val)
    
    def consume_float(self) -> float:
        """Consume a float value."""
        return self.fdp.ConsumeRegularFloat()
    
    def consume_bool(self) -> bool:
        """Consume a boolean value."""
        return self.fdp.ConsumeBool()
    
    def consume_str(self, max_length: int = 100) -> str:
        """Consume a unicode string."""
        return self.fdp.ConsumeUnicodeNoSurrogates(
            self.fdp.ConsumeIntInRange(0, max_length)
        )
    
    def consume_bytes(self, max_length: int = 100) -> bytes:
        """Consume raw bytes."""
        return self.fdp.ConsumeBytes(
            self.fdp.ConsumeIntInRange(0, max_length)
        )
    
    def consume_list(self, element_type: str, max_length: int = 10) -> list:
        """Consume a list of elements of the given type."""
        length = self.fdp.ConsumeIntInRange(0, max_length)
        return [self.consume_by_type(element_type) for _ in range(length)]
    
    def consume_dict(self, key_type: str, value_type: str, max_length: int = 10) -> dict:
        """Consume a dictionary with given key/value types."""
        length = self.fdp.ConsumeIntInRange(0, max_length)
        return {
            self.consume_by_type(key_type): self.consume_by_type(value_type) 
            for _ in range(length)
        }
    
    def consume_by_type(self, type_hint: str) -> Any:
        """Consume a value based on type hint string."""
        type_hint = type_hint.strip()
        
        # Handle None type
        if type_hint in ('None', 'NoneType'):
            return None
        
        # Handle basic types
        if type_hint in ('int', 'integer'):
            return self.consume_int()
        elif type_hint in ('float', 'double'):
            return self.consume_float()
        elif type_hint in ('bool', 'boolean'):
            return self.consume_bool()
        elif type_hint in ('str', 'string'):
            return self.consume_str()
        elif type_hint == 'bytes':
            return self.consume_bytes()
        
        # Handle Optional[X]
        elif type_hint.startswith('Optional['):
            inner = type_hint[9:-1]
            if self.fdp.ConsumeBool():
                return None
            return self.consume_by_type(inner)
        
        # Handle Union[X, Y, Z]
        elif type_hint.startswith('Union['):
            inner = type_hint[6:-1]
            types = [t.strip() for t in inner.split(',')]
            chosen_type = types[self.fdp.ConsumeIntInRange(0, len(types) - 1)]
            return self.consume_by_type(chosen_type)
        
        # Handle X | Y | Z (Python 3.10+ union syntax)
        elif '|' in type_hint:
            types = [t.strip() for t in type_hint.split('|')]
            chosen_type = types[self.fdp.ConsumeIntInRange(0, len(types) - 1)]
            return self.consume_by_type(chosen_type)
        
        # Handle List[X]
        elif type_hint.startswith('List[') or type_hint.startswith('list['):
            inner = type_hint[5:-1]
            return self.consume_list(inner)
        
        # Handle Dict[K, V]
        elif type_hint.startswith('Dict[') or type_hint.startswith('dict['):
            inner = type_hint[5:-1]
            parts = inner.split(',', 1)
            if len(parts) == 2:
                return self.consume_dict(parts[0].strip(), parts[1].strip())
            return {}
        
        # Handle Tuple[X, Y, ...]
        elif type_hint.startswith('Tuple[') or type_hint.startswith('tuple['):
            inner = type_hint[6:-1]
            types = [t.strip() for t in inner.split(',')]
            return tuple(self.consume_by_type(t) for t in types)
        
        # Handle Set[X]
        elif type_hint.startswith('Set[') or type_hint.startswith('set['):
            inner = type_hint[4:-1]
            return set(self.consume_list(inner))
        
        # Default: return a string
        else:
            return self.consume_str()
`;
}

/**
 * Generate the TestOneInput function for Atheris
 */
function generateTestOneInput(functionInfo: FunctionInfo): string {
    const params = functionInfo.params;

    let content = `
# =============================================================================
# Atheris Test Function
# =============================================================================

def TestOneInput(data: bytes) -> None:
    """Main fuzzing entry point called by Atheris."""
    fdp = atheris.FuzzedDataProvider(data)
    provider = FuzzDataProvider(fdp)
    
    try:
`;

    // Generate parameter consumption
    if (params.length > 0) {
        content += `        # Generate fuzzed parameters based on type hints\n`;
        for (const param of params) {
            if (param.type) {
                content += `        ${param.name} = provider.consume_by_type("${param.type}")  # Type: ${param.type}\n`;
            } else {
                // No type hint - provide multiple options for user to choose
                content += `        # No type hint for '${param.name}' - using bytes (change as needed: str, int, bytes)\n`;
                content += `        ${param.name} = provider.consume_bytes(100)\n`;
            }
        }
        content += `\n`;

        // Call the function
        const paramNames = params.map((p) => p.name).join(", ");
        content += `        # Call the target function with fuzzed inputs\n`;
        content += `        result = ${functionInfo.name}(${paramNames})\n`;
    } else {
        content += `        # Call the target function (no parameters)\n`;
        content += `        result = ${functionInfo.name}()\n`;
    }

    content += `        
    except Exception as e:
        # Catch and re-raise to let Atheris report the crash
        # Remove this try/except entirely if you want raw crashes
        raise
`;

    return content;
}

// This method is called when your extension is deactivated
export function deactivate() {}
