/**
 * Admin report exports.
 *
 * CSV is dependency-free. PDF and Word are loaded on demand so the admin
 * bundle does not pay for them until someone actually exports.
 */

const BRAND = {
  deep: [6, 78, 59],
  emerald: [16, 185, 129],
  mint: [240, 253, 244],
  ink: [15, 23, 42],
  slate: [71, 85, 105],
  faint: [148, 163, 184],
  line: [226, 232, 240],
};

let logoDataUrl = null;
let logoBytes = null;

async function loadLogo() {
  if (logoDataUrl) return logoDataUrl;

  const response = await fetch('/icon-192x192_192x192.png');
  const blob = await response.blob();

  logoDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  return logoDataUrl;
}

async function loadLogoBytes() {
  if (logoBytes) return logoBytes;

  const response = await fetch('/icon-192x192_192x192.png');
  logoBytes = new Uint8Array(await response.arrayBuffer());
  return logoBytes;
}

export function stamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function prettyStamp(date = new Date()) {
  return date.toLocaleString('en-PH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function slug(value) {
  return String(value || 'report')
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '');
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportCsv({ filename, columns, rows, sections }) {
  const blocks = sections?.length ? sections : [{ columns, rows }];
  const lines = [];

  blocks.forEach((section, index) => {
    if (index > 0) lines.push('');
    if (section.title) lines.push(section.title);

    lines.push(section.columns.map((column) => csvCell(column.header)).join(','));
    (section.rows || []).forEach((row) => {
      lines.push(
        section.columns.map((column) => csvCell(row[column.key])).join(',')
      );
    });
  });

  // BOM keeps Excel from mangling the en dash and accented names.
  const csv = `\uFEFF${lines.join('\r\n')}`;
  download(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `${slug(filename)}_${stamp()}.csv`
  );
}

/* ------------------------------------------------------------------ */
/* PDF                                                                 */
/* ------------------------------------------------------------------ */

export async function exportPdf({
  filename,
  title,
  subtitle,
  columns,
  rows,
  sections,
  summary = [],
}) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const logo = await loadLogo();

  const blocks = sections?.length ? sections : [{ columns, rows }];
  const widest = Math.max(...blocks.map((block) => block.columns.length));
  const landscape = widest > 5;
  const doc = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const bandHeight = 26;

  const drawBand = () => {
    doc.setFillColor(...BRAND.deep);
    doc.rect(0, 0, pageWidth, bandHeight, 'F');

    doc.setFillColor(236, 253, 245);
    doc.roundedRect(margin, 7, 12, 12, 3, 3, 'F');
    doc.addImage(logo, 'PNG', margin + 1.6, 8.6, 8.8, 8.8, undefined, 'FAST');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('BioSight', margin + 16, 12.4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(110, 231, 183);
    doc.text('ADMIN CONSOLE', margin + 16, 16.3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(209, 250, 229);
    doc.text(`Generated ${prettyStamp()}`, pageWidth - margin, 11.6, {
      align: 'right',
    });
    doc.setTextColor(110, 231, 183);
    doc.setFontSize(6.4);
    doc.text('CONFIDENTIAL', pageWidth - margin, 16, { align: 'right' });
  };

  // Header and title block are page-one only; the table repeats its head.
  drawBand();

  doc.setTextColor(...BRAND.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(title, margin, 36);

  let headerBottom = 42;

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...BRAND.slate);
    const subtitleLines = doc.splitTextToSize(subtitle, pageWidth - margin * 2);
    doc.text(subtitleLines, margin, 42);
    headerBottom = 42 + Math.max(0, subtitleLines.length - 1) * 4.6;
  }

  let chipX = margin;
  let chipY = Math.max(47, headerBottom + 5);
  const chipMaxX = pageWidth - margin;

  summary.slice(0, 5).forEach((chip) => {
    const label = `${chip.label}: ${chip.value}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    const width = doc.getTextWidth(label) + 8;

    // Wrap the chips instead of letting the last one run off the page.
    if (chipX > margin && chipX + width > chipMaxX) {
      chipX = margin;
      chipY += 9;
    }

    doc.setFillColor(...BRAND.mint);
    doc.setDrawColor(...BRAND.line);
    doc.roundedRect(chipX, chipY, width, 7, 2, 2, 'FD');
    doc.setTextColor(...BRAND.deep);
    doc.text(label, chipX + 4, chipY + 4.7);
    chipX += width + 4;
  });

  let cursorY = Math.max(60, chipY + 13);

  blocks.forEach((block, index) => {
    if (index > 0) cursorY += 12;

    if (block.title) {
      // Keep a section heading together with at least the top of its table.
      if (cursorY > pageHeight - 45) {
        doc.addPage();
        drawBand();
        cursorY = 36;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...BRAND.deep);
      doc.text(block.title, margin, cursorY);
      cursorY += 6.5;
    }

    autoTable(doc, {
      startY: cursorY,
      margin: { top: 34, left: margin, right: margin, bottom: 20 },
      head: [block.columns.map((column) => column.header)],
      body: (block.rows || []).map((row) =>
        block.columns.map((column) => (row[column.key] ?? '').toString())
      ),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.2,
        cellPadding: { top: 2.3, bottom: 2.3, left: 2.6, right: 2.6 },
        textColor: [51, 65, 85],
        lineColor: BRAND.line,
        lineWidth: 0.15,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: BRAND.deep,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.4,
        minCellHeight: 9,
        halign: 'left',
      },
      alternateRowStyles: { fillColor: BRAND.mint },
      columnStyles: Object.fromEntries(
        block.columns.map((column, columnIndex) => [
          columnIndex,
          { cellWidth: column.width || 'auto' },
        ])
      ),
      didDrawPage: (data) => {
        if (data.pageNumber === 1) return;
        drawBand();
      },
    });

    cursorY = doc.lastAutoTable?.finalY ?? cursorY + 20;
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...BRAND.line);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...BRAND.faint);
    doc.text(
      'BioSight - community biodiversity monitoring for Mindoro',
      margin,
      pageHeight - 9
    );
    doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 9, {
      align: 'right',
    });
  }

  doc.save(`${slug(filename)}_${stamp()}.pdf`);
}

/* ------------------------------------------------------------------ */
/* Word                                                               */
/* ------------------------------------------------------------------ */

export async function exportDocx({
  filename,
  title,
  subtitle,
  columns,
  rows,
  sections,
  summary = [],
}) {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    AlignmentType,
    BorderStyle,
    ShadingType,
    Header,
    Footer,
    ImageRun,
    PageNumber,
    VerticalAlign,
  } = await import('docx');

  const bytes = await loadLogoBytes();

  const border = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'E2E8F0',
  };

  const cellBorders = {
    top: border,
    bottom: border,
    left: border,
    right: border,
  };

  const cell = (content, options = {}) =>
    new TableCell({
      ...options,
      borders: cellBorders,
      shading: options.shading,
      margins: { top: 80, bottom: 80, left: 110, right: 110 },
      verticalAlign: VerticalAlign.CENTER,
      children: [
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [
            new TextRun({
              text: String(content ?? ''),
              bold: options.bold,
              color: options.color,
              size: options.size || 17,
              font: 'Arial',
            }),
          ],
        }),
      ],
    });

  const blocks = sections?.length ? sections : [{ columns, rows }];

  const buildTable = (block) => {
    const headerRow = new TableRow({
      tableHeader: true,
      children: block.columns.map((column) =>
        cell(column.header, {
          bold: true,
          color: 'FFFFFF',
          size: 15,
          shading: { type: ShadingType.CLEAR, fill: '064E3B', color: 'auto' },
        })
      ),
    });

    const bodyRows = (block.rows || []).map(
      (row, rowIndex) =>
        new TableRow({
          children: block.columns.map((column) =>
            cell(row[column.key] ?? '', {
              size: 16,
              color: '334155',
              shading:
                rowIndex % 2 === 1
                  ? { type: ShadingType.CLEAR, fill: 'F0FDF4', color: 'auto' }
                  : undefined,
            })
          ),
        })
    );

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [headerRow, ...bodyRows],
      borders: {
        top: border,
        bottom: border,
        left: border,
        right: border,
        insideHorizontal: border,
        insideVertical: border,
      },
    });
  };

  const blockChildren = blocks.flatMap((block, blockIndex) => [
    ...(block.title
      ? [
          new Paragraph({
            spacing: { before: blockIndex === 0 ? 0 : 260, after: 100 },
            children: [
              new TextRun({
                text: block.title,
                bold: true,
                size: 22,
                color: '064E3B',
                font: 'Arial',
              }),
            ],
          }),
        ]
      : []),
    buildTable(block),
  ]);

  const summaryLine = summary.length
    ? [
        new Paragraph({
          spacing: { before: 0, after: 180 },
          children: summary.flatMap((chip, index) => [
            new TextRun({
              text: `${chip.label}: ${chip.value}`,
              bold: true,
              size: 17,
              color: '064E3B',
              font: 'Arial',
            }),
            new TextRun({
              text: index === summary.length - 1 ? '' : '     |     ',
              size: 17,
              color: 'CBD5E1',
              font: 'Arial',
            }),
          ]),
        }),
      ]
    : [];

  const doc = new Document({
    creator: 'BioSight Admin Console',
    title,
    description: subtitle,
    styles: {
      default: {
        document: { run: { font: 'Arial', size: 20 } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, right: 800, bottom: 900, left: 800 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        borders: {
                          top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                          bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                          left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                          right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                        },
                        children: [
                          new Paragraph({
                            children: [
                              new ImageRun({
                                data: bytes,
                                type: 'png',
                                transformation: { width: 26, height: 26 },
                              }),
                              new TextRun({
                                text: '  BioSight',
                                bold: true,
                                size: 24,
                                color: '064E3B',
                                font: 'Arial',
                              }),
                              new TextRun({
                                text: '   ADMIN CONSOLE',
                                bold: true,
                                size: 13,
                                color: '10B981',
                                font: 'Arial',
                              }),
                            ],
                          }),
                        ],
                      }),
                      new TableCell({
                        borders: {
                          top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                          bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                          left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                          right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                        },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.RIGHT,
                            children: [
                              new TextRun({
                                text: 'CONFIDENTIAL',
                                bold: true,
                                size: 13,
                                color: '94A3B8',
                                font: 'Arial',
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 120, after: 220 },
                border: {
                  bottom: {
                    style: BorderStyle.SINGLE,
                    size: 6,
                    color: 'D1FAE5',
                  },
                },
                children: [],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                spacing: { before: 120 },
                border: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                },
                children: [
                  new TextRun({
                    text: 'BioSight - community biodiversity monitoring for Mindoro',
                    size: 13,
                    color: '94A3B8',
                    font: 'Arial',
                  }),
                  new TextRun({
                    text: '        Page ',
                    size: 13,
                    color: '94A3B8',
                    font: 'Arial',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 13,
                    color: '94A3B8',
                    font: 'Arial',
                  }),
                  new TextRun({
                    text: ' of ',
                    size: 13,
                    color: '94A3B8',
                    font: 'Arial',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 13,
                    color: '94A3B8',
                    font: 'Arial',
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            spacing: { before: 0, after: 80 },
            children: [
              new TextRun({
                text: title,
                bold: true,
                size: 40,
                color: '0F172A',
                font: 'Arial',
              }),
            ],
          }),
          ...(subtitle
            ? [
                new Paragraph({
                  spacing: { before: 0, after: 160 },
                  children: [
                    new TextRun({
                      text: subtitle,
                      size: 19,
                      color: '64748B',
                      font: 'Arial',
                    }),
                  ],
                }),
              ]
            : []),
          ...summaryLine,
          ...blockChildren,
          new Paragraph({
            spacing: { before: 220 },
            children: [
              new TextRun({
                text: `Generated ${prettyStamp()} by the BioSight Admin Console.`,
                size: 15,
                color: '94A3B8',
                italics: true,
                font: 'Arial',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  download(blob, `${slug(filename)}_${stamp()}.docx`);
}
