# [@mantine/dates] Calendar: ArrowLeft/ArrowRight are not mirrored in RTL

### Dependencies check up

- [x] I have verified that I use latest version of all @mantine/* packages

### What version of @mantine/* packages do you have in package.json?

9.7.4

### What package has an issue?

@mantine/dates

### What framework do you use?

Vite

### In which browsers you can reproduce the issue?

All

### Describe the bug

Keyboard navigation in `Calendar` and every picker built on it ignores text direction, the same bug #9285 fixed for `Cascader` and #9300 fixed for `Menu`. In RTL the day, month and year grids render right to left, but `ArrowRight` still moves focus to the next control and `ArrowLeft` to the previous one:

- `ArrowRight` on the 15th focuses the 16th, which sits to the **left** of it.
- `ArrowLeft` on the 15th focuses the 14th, which sits to the **right**.

So the arrows point away from where focus moves. The visuals already handle RTL: the header's previous and next chevrons flip under `rtl`. Only the key handling was missed. It affects `Calendar`, `DatePicker`, `MonthPicker`, `YearPicker` and their input versions, in all three levels (days, months, years), including across months with `numberOfColumns`.

Steps to reproduce:

1. Wrap the app in `<DirectionProvider initialDirection="rtl">` (with `dir="rtl"` on a parent element).
2. Render a `DatePicker` and focus any day.
3. Press `ArrowRight`: focus moves one cell to the left. Press `ArrowLeft`: focus moves one cell to the right.

Expected: in RTL, `ArrowLeft` moves focus to the cell on the left and `ArrowRight` to the cell on the right, mirroring LTR.

I confirmed this in Storybook with the direction toggle, and in Jest tests with `<DirectionProvider initialDirection="rtl">`.

### If possible, include a link to a codesandbox with a minimal reproduction

_No response_

### Self-service

- [x] I would be willing to implement a fix for this issue
