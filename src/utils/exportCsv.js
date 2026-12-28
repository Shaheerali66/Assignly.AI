/**
 * Escapes a single CSV cell value per RFC 4180.
 * Wraps values containing commas, quotes, or newlines in double quotes,
 * and doubles any internal double quotes.
 */
export function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Resolves a human-readable assignee label for a task row.
 */
function resolveAssigneeName(task, employees) {
  if (task.assignedTo) {
    const match = Array.isArray(employees)
      ? employees.find((e) => e.id === task.assignedTo)
      : null;
    if (match?.name) return match.name;
    return String(task.assignedTo);
  }
  if (Array.isArray(task.teamMembers) && task.teamMembers.length > 0) {
    return `Team (${task.teamMembers.length})`;
  }
  if (task.assigneeName) return task.assigneeName;
  if (task.assignee) return task.assignee;
  return 'Unassigned';
}

/**
 * Builds the CSV string for an array of tasks.
 * Columns: Title, Priority, Status, Assignee, Deadline, Progress
 */
export function buildTasksCsv(tasks = [], employees = []) {
  const headers = ['Title', 'Priority', 'Status', 'Assignee', 'Deadline', 'Progress'];
  const headerLine = headers.map(escapeCsvCell).join(',');

  const rows = tasks.map((task) => {
    const progressNum = Number.isFinite(Number(task.progress)) ? Math.round(Number(task.progress)) : 0;
    const values = [
      task.title ?? '',
      task.priority ?? '',
      task.status ?? '',
      resolveAssigneeName(task, employees),
      task.deadline ?? '',
      `${progressNum}%`,
    ];
    return values.map(escapeCsvCell).join(',');
  });

  return [headerLine, ...rows].join('\r\n');
}

/**
 * Generates and downloads a .csv file for the given tasks array using the Blob API.
 */
export function exportTasksToCsv(tasks = [], employees = [], filename) {
  const csvContent = buildTasksCsv(tasks, employees);
  const dateStamp = new Date().toISOString().split('T')[0];
  const targetName = filename || `assignly-tasks-${dateStamp}.csv`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', targetName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return csvContent;
}
