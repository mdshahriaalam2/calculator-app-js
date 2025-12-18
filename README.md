# calculator-app-js

A modern **web-based calculator** built with **HTML, CSS, and Vanilla JavaScript**.  
It supports chaining operations, percentage calculations, keyboard input, clear/all-clear controls, backspace, error handling, and a clean responsive UI.

**Author:** Md Shahria Alam

## Features

- **Core operations**: Addition, subtraction, multiplication, division
- **Decimals**: Accurate decimal input and results (rounded safely for display)
- **Percentage (%)**: Works like common calculators
- **Keyboard support**: Type numbers/operators, press Enter for equals
- **Clear controls**:
  - **C**: Clear current entry
  - **AC**: All clear (reset)
  - **⌫**: Backspace (delete last digit)
- **Error handling**: e.g., division by zero shows `Error`
- **Continuous calculations**: Chain operations naturally
- **Theme toggle**: Light/Dark mode with saved preference

## Getting Started

### Option A: Run by opening the file

1. Download or clone this repository
2. Open `index.html` in your browser

### Option B: Run with a local server (recommended)

Using Node:

```bash
npx serve
```

Then open the local URL shown in the terminal.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `0–9` | Enter digits |
| `.` | Decimal point |
| `+ - * /` | Operators |
| `Enter` or `=` | Equals |
| `Backspace` | Delete last digit |
| `Delete` | Clear entry (C) |
| `Esc` | All clear (AC) |
| `%` | Percentage |
| `C` | Clear entry (C) |

## Project Structure

```
.
├── index.html
├── style.css
├── script.js
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
└── LICENSE
```

## Customization

- **Colors / theme**: edit CSS variables in `style.css` under `:root` and `[data-theme="light"]`
- **Button layout**: update the button grid in `index.html`
- **Logic**: see `script.js` for the calculator state machine and safe evaluator

## License

This project is licensed under the **MIT License** — see `LICENSE`.


