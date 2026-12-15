const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** Rows as CSV, with a BOM so Excel reads it as UTF-8 (®, →). */
export const csv = (rows: string[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
