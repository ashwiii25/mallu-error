# Changelog

All notable changes to the Mallu Error extension are documented in this file.

## [0.0.1] - 2026-05-27

### Added

- Initial release of Mallu Error.
- Meme popup display on new diagnostics.
- Trigger conditions for syntax errors (`Error`) and logical warnings (`Warning`).
- Exception-like diagnostic triggers, including:
  - `IOException`
  - `FileNotFoundException`
  - `SQLException`
  - `ClassNotFoundException`
  - `ArithmeticException`
  - `NullPointerException`
  - `ArrayIndexOutOfBoundsException`
  - `NumberFormatException`
  - `ZeroDivisionException`
  - `IllegalArgumentException`
  - `OutOfMemoryError`
  - `StackOverflowError`
  - `VirtualMachineError`
- Fallback meme loading from bundled `media/` when workspace `media/` is not present.
- Manual command: `Mallu Error: Show Random Meme`.
