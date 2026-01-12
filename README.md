# Code Quality Analyzer

A VS Code extension that provides real-time code quality analysis with GitHub repository integration.

## Features

- **Real-time Code Analysis**: Detects code quality issues as you type
- **Multiple Language Support**: JavaScript, TypeScript, and Python
- **GitHub Integration**: Fetch and display repository metrics (stars, forks, issues)
- **Status Bar Integration**: Quick overview of code quality at a glance
- **Configurable Rules**: Customize analysis thresholds and behavior

## Detected Issues

- **Variable Declarations**: Warns about `var` usage (recommends `const`/`let`)
- **Console Statements**: Flags `console.log()` for production code
- **Equality Operators**: Suggests `===` instead of `==`
- **TODO Comments**: Highlights TODO comments for tracking
- **Line Length**: Warns when lines exceed 120 characters
- **Function Length**: Flags functions longer than 50 lines
- **Unused Variables**: Detects variables starting with `_`

## Usage

### Code Analysis

1. Open any `.js`, `.ts`, or `.py` file
2. Issues appear automatically with yellow squiggly lines
3. Hover over issues to see detailed descriptions
4. Check the status bar (bottom-right) for issue count

### Commands

- **Analyze Code Quality**: Manually trigger analysis on current file
- **Show Quality Report**: Display summary of all issues
- **Fetch GitHub Repository Metrics**: Show repository statistics

### GitHub Integration

1. Get a GitHub Personal Access Token:
   - Go to https://github.com/settings/tokens
   - Generate new token with `repo` scope
   
2. Configure in VS Code:
   - Open Settings (`Cmd+,`)
   - Search for "Code Quality Analyzer"
   - Paste token in "Github Token" field

3. Use the command:
   - Open a GitHub repository
   - Run "Fetch GitHub Repository Metrics"
   - View stats in a webview panel

## Extension Settings

- `codeQualityAnalyzer.githubToken`: GitHub Personal Access Token
- `codeQualityAnalyzer.maxFunctionLength`: Maximum lines for functions (default: 50)
- `codeQualityAnalyzer.enableRealTimeAnalysis`: Enable/disable real-time analysis (default: true)

## Installation

### From Source
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/code-quality-analyzer.git
cd code-quality-analyzer

# Install dependencies
npm install

# Compile
npm run compile

# Run in VS Code
# Press F5 to launch Extension Development Host
```

### From VSIX (Future)
```bash
code --install-extension code-quality-analyzer-0.0.1.vsix
```

## Tech Stack

- **TypeScript**: Core extension logic
- **VS Code Extension API**: Integration with VS Code
- **GitHub REST API**: Repository metrics
- **Axios**: HTTP requests

## Project Structure
```
src/
├── extension.ts       # Main extension entry point
├── analyzer.ts        # Code analysis logic
└── githubService.ts   # GitHub API integration
```

## Development
```bash
# Compile TypeScript
npm run compile

# Watch mode (auto-recompile on changes)
npm run watch

# Run tests
npm test

# Lint code
npm run lint
```

## Future Enhancements

- [ ] Python script integration for advanced analysis
- [ ] Support for more languages (Java, C++, etc.)
- [ ] Custom rule configuration via JSON
- [ ] Integration with other CI/CD platforms
- [ ] Code fix suggestions (Quick Fixes)
- [ ] Export reports to file
- [ ] Team metrics aggregation

## License

MIT

## Author

Evan Bourgoine

## Contributing

Contributions welcome! Please open an issue or submit a pull request.
