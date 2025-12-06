# fuzzslicer README

This is the README for your extension "fuzzslicer". After writing up a brief description, we recommend including the following sections.

## Features

Describe specific features of your extension including screenshots of your extension in action. Image paths are relative to this README file.

For example if there is an image subfolder under your extension project workspace:

\!\[feature X\]\(images/feature-x.png\)

> Tip: Many popular extensions utilize animations. This is an excellent way to show off your extension! We recommend short, focused animations that are easy to follow.

## Requirements

If you have any requirements or dependencies, add a section describing those and how to install and configure them.

## Extension Settings

Include if your extension adds any VS Code settings through the `contributes.configuration` extension point.

For example:

This extension contributes the following settings:

* `myExtension.enable`: Enable/disable this extension.
* `myExtension.thing`: Set to `blah` to do something.

## Known Issues

Calling out known issues can help limit users opening duplicate issues against your extension.

## Release Notes

Users appreciate release notes as you update your extension.

### 1.0.0

Initial release of ...

### 1.0.1

Fixed issue #.

### 1.1.0

Added features X, Y, and Z.

---

## Following extension guidelines

Ensure that you've read through the extensions guidelines and follow the best practices for creating your extension.

* [Extension Guidelines](https://code.visualstudio.com/api/references/extension-guidelines)

## Working with Markdown

You can author your README using Visual Studio Code. Here are some useful editor keyboard shortcuts:

* Split the editor (`Cmd+\` on macOS or `Ctrl+\` on Windows and Linux).
* Toggle preview (`Shift+Cmd+V` on macOS or `Shift+Ctrl+V` on Windows and Linux).
* Press `Ctrl+Space` (Windows, Linux, macOS) to see a list of Markdown snippets.

## For more information

* [Visual Studio Code's Markdown Support](http://code.visualstudio.com/docs/languages/markdown)
* [Markdown Syntax Reference](https://help.github.com/articles/markdown-basics/)

**Enjoy!**


For the Right-click → "FuzzSlicer: Extract Python Function"


# Typing errors:
- On large repos - random crashes, not very useful typing no parameter any, -> any
- small files - works ok
- sometimes crashes on large files


# Code coverage / Code successfully identifies:
- 


# What next steps:
- Running typing on the slicing
- Trying to empiraclly test/evaluate on large codebases
- Improving the examples on fuzzslicer extension page
 - Try to run on more examples on repos

# Currently
- Works on small files and typed functions
- Needs to fix the bugs for imports for the larger codebases


# Future challenges:
- Untyped arguments (pyrefly, monkeytype, pytype)
- Classes, and mocking class arguments (https://tree-sitter.github.io/tree-sitter/ or ast module)

# Potential next steps:
- reverse guess types from the function body, try int, str, float, bool - check if the fuzzer crashes vs succeeds w/ coveerage (if it succeeds, we can assume the type is correct)
+ no type based error

- being able to pass an object, instead of a primitive type - fuzzer 
- seeing how fuzzing works on type generation -> if coverage imrpoves