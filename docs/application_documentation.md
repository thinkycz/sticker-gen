# Using Sticker Gen

## Start with a label

Choose a sample or use **New design** for a blank label. **Designer** reopens the current guest draft. Creating a replacement asks before overwriting it. Guests can print immediately. To keep designs across devices, register or log in and choose **Save to account** on the dashboard.

## Match the stock

Open **Sheet**. Choose a standard paper or edit its width and height. Enter the margins and gaps supplied with the sheet. Use **Fixed size** for pre-cut labels, then choose **Fit maximum labels**. Use **Fit grid** to divide the available area over a known number of rows and columns. Check the preview and unused space before applying.

## Edit

Select an element or layer. Drag the selection to move, its corner to resize and its top handle to rotate. Shift-click selects several layers. Toggle snapping with the magnet, or hold Alt while dragging. The hand pans the canvas. Click the percentage to see 100% CSS size.

Use Ctrl or Command with C, V, D, A, S or Z to copy, paste, duplicate, select all, save or undo. Shift plus undo redoes. Arrow keys move 0.1 mm, or 1 mm with Shift. Delete removes unlocked selections. Recent versions restores a prior design as a new edit. Save a copy if another tab has updated the same design.

## Print a batch

Paste a table with headers in **Batch data**, or select a UTF-8 CSV. Check the preview and rename columns as needed. Delimiters can be commas, semicolons, tabs or pipes. Headers must be unique. Place a field such as `{sku}` in a barcode or text. Values keep leading zeros.

- `{row}` and `{col}` are one-based positions on the physical page.
- `{index}` counts printed labels from 1.
- `{number}` uses your configured start and increment.
- A quantity column repeats each record before moving to the next. Copies repeat the selected print job.
- Spreadsheet records disappear when you leave the editor. Reimport the file when reopening a saved template. The document retains its field names.

## Calibrate

Print a calibration sheet on plain paper at actual size, with margins disabled. Overlay it on the label stock. If the output is 1 mm too far left, enter +1 mm for X. A positive Y offset moves content down. Verify the last row as well as the first. Growing error across the page indicates an incorrect scale or pitch.

Choose **Preview**, mark used positions on the first sheet, select the page range, and print or use the browser’s Save as PDF destination. Guides appear only on screen. Enable cut lines explicitly for plain stock. Test a barcode with the intended scanner before printing a large batch.
