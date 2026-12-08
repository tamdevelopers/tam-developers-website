// Rows that share the same label (next to each other) are shown as one group.
// Each row is still saved as its own label and value pair, so the database does not change.

// Groups consecutive rows that have the same non-empty label
export function groupInfoRows(rows) {
  const groups = [];

  rows.forEach((row, index) => {
    const last = groups[groups.length - 1];
    if (last && row.label.trim() !== "" && last.label === row.label) {
      last.rows.push(row);
    } else {
      groups.push({ start: index, label: row.label, rows: [row] });
    }
  });

  return groups;
}

// Changes the label of every row in a group
export function renameGroup(rows, group, newLabel) {
  const next = [...rows];
  for (let i = group.start; i < group.start + group.rows.length; i++) {
    next[i] = { ...next[i], label: newLabel };
  }
  return next;
}

// Adds a new empty value under a group, using the same label
export function addValueToGroup(rows, group) {
  const next = [...rows];
  next.splice(group.start + group.rows.length, 0, { label: group.label, value: "" });
  return next;
}