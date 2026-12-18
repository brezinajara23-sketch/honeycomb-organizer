# Changelog

## 0.0.25

- Choose None, Stacking pins, Sliding dovetail or Butterfly connector per cell and face selection.
- Flag mismatched edges, offset pins and short overlaps. Include butterfly keys in assembled grid and ZIP exports.
- Experimental tracks require standard frames and walls of at least 2.4 mm. Flat panels support None and pins. Test a pair before printing a grid.

## 0.0.24

- Preview actual Flat parts laid out or assembled for a selected cell or the full grid.
- Allow open backs in standard and Flat frames.
- Simplify divider settings and add integer ratio pairs, percentage steps and precise numeric inputs.

## 0.0.23

- Adjust divider height from 40% to 100% in 1% steps with a live millimetre readout.

## 0.0.22

- Size tray compartments with sliders or numeric inputs in percentages, relative weights or millimetres. Remember the preferred unit.

## 0.0.21

- Round the divider transitions around the finger grip with adaptive fillets up to 6 mm.

## 0.0.20

- Lower tray dividers locally around the finger grip. Improve divider editor touch targets and focus handling.

## 0.0.19

- Add integrated tray dividers with weighted rows and columns, individually removable walls, perforation patterns and reinforced floor strips.

## 0.0.18

- Replace rear snap hooks with sliding dovetails on both sides. Reprint the back and both side panels together. Existing decks and shelves still fit.
- Update Flat assembly instructions and 3MF labels. Short frames use one centered joint per side when two would overlap.

## 0.0.17

- Rename single-file panel exports to Flat. Restore per-cell perforations on the back and localize reinforcement around joints and pin sockets.
- Use flush rear dovetails and corner snap hooks. Reprint mating panels together because the joints have moved.

## 0.0.16

- Add reinforced pin sockets on exposed faces to flat frame exports. Panel frames use their own socket spacing to clear the inset back and joints. Export pins separately.
- Label the shared snap-hook back panel in combined 3MF files and check tray clearance.

## 0.0.15

- Group exports by grid, selected cell and individual parts under 3MF, STL and ZIP controls.
- Remember the archive preference and offer both 3MF and STL inside ZIPs.

## 0.0.14

- Export a flat cell or shared grid in a single file alongside the existing ZIP options.
- Include every copy as a named 3MF object or a spaced STL shell for splitting in a slicer.

## 0.0.13

- Add experimental STL and 3MF flat panel ZIPs for selected cells and continuous grids.
- Use sliding dovetails, integral rear clips and shared cross-lap dividers. Include assembly notes, part counts and printer fit checks.


## 0.0.12

- Center horizontal pin reinforcements on existing bore axes.
- Preserve the tray clearance envelope and verify side-socket fit.

## 0.0.11

- Select any combination of top, bottom, left, and right pin sockets.
- Add horizontal pins between matching side sockets and migrate older saved configurations.

## 0.0.10

- Place stacking sockets on the top, bottom, or both faces.
- Export assembled pins only where opposite sockets align.

## 0.0.9

- Make stacking pins and tray guides optional, per cell or across the grid.
- Match previews, tray clearance and exports to the selected hardware.

## 0.0.8

- Set case and tray colors globally or per cell.
- Export color 3MF models and ZIP archives of individual 3MF parts. Retain STL and OpenSCAD exports.
- Add a format switch and an assembled selected-cell export.
- Center dialogs in the viewport.

## 0.0.7

- Move row, column, split, and merge controls into the top toolbar.
- Select cells directly in the preview, with a fallback picker for keyboard access.
- Add configurable printer build volume and per-part fit warnings.
- Use labeled tooltips on icon buttons and hide grid sizing after a split or merge.

## 0.0.6

- Move settings and edit scope into a top toolbar with icons and labels.

## 0.0.4

- Double-click a cell for a focused view with a back button.
- Move exports to the preview toolbar and explain each format on hover or focus.
- Reorder the preview controls and separate split and merge from cell selection.
- Disable reset buttons when there are no applicable changes.
- Use flag icons for Czech and English.
- List grid exports first and show contextual descriptions beside the menu.

## 0.0.3

- Highlight cells on hover and select them directly in the 3D grid preview.
- Keep camera position when selecting a cell and preserve orbit and pinch gestures.
- Reclaim unused grid tracks when cells merge.

## 0.0.2

- Split a selected cell horizontally or vertically, or merge it with an adjacent cell.
- Keep the grid footprint and add pins only where sockets align.
## 0.0.1

- Initial version of the grid configurator with customizable modules and trays.
- Live 3D preview, eight perforation patterns, and Czech and English interfaces.
- Individual STL, assembled STL, ZIP, and OpenSCAD exports.
- Six automated tests for the core functionality.
