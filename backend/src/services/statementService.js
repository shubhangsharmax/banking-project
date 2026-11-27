import PDFKit from 'pdfkit';
import { findUserById } from './authService.js';
import { getTransactionsForStatement } from './transactionService.js';
import { money } from '../utils/money.js';

const TYPE_LABEL = {
  deposit: 'Deposit',
  withdrawal: 'Withdrawal',
  transfer: 'Transfer',
};

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function csvEscape(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function buildCsv(transactions, user) {
  const headers = [
    'Date',
    'Reference ID',
    'Type',
    'Direction',
    'Counterparty',
    'Description',
    'Amount (INR)',
    'Status',
    'Balance After (INR)',
  ];
  const lines = [headers.join(',')];
  for (const txn of transactions) {
    lines.push(
      [
        formatDateTime(txn.date),
        txn.referenceId,
        TYPE_LABEL[txn.type] || txn.type,
        txn.direction === 'credit' ? 'Credit' : 'Debit',
        txn.counterparty ? `${txn.counterparty.name} <${txn.counterparty.email}>` : 'Self',
        txn.description || '',
        txn.signedAmount,
        txn.status,
        txn.balanceAfter || '',
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

function drawFooter(doc, pageNumber) {
  // Keep the footer inside the printable area; text placed at the very bottom
  // can make PDFKit auto-add another page, which would recurse via pageAdded.
  const bottom = doc.page.height - 60;
  doc
    .fontSize(8)
    .fillColor('#7A8699')
    .font('Helvetica')
    .text(
      'This is a computer-generated statement from Bankers. Please report any discrepancy within 30 days.',
      40,
      bottom,
      { width: doc.page.width - 80, align: 'left', lineBreak: false },
    );
  doc.text(`Page ${pageNumber}`, 40, bottom, {
    width: doc.page.width - 80,
    align: 'right',
    lineBreak: false,
  });
}

function drawTableHeader(doc, y) {
  const columns = [
    { label: 'Date', x: 40, width: 68 },
    { label: 'Reference', x: 108, width: 100 },
    { label: 'Type', x: 208, width: 58 },
    { label: 'Details', x: 266, width: 145 },
    { label: 'Amount (INR)', x: 411, width: 80, align: 'right' },
    { label: 'Status', x: 491, width: 64 },
  ];

  doc.rect(40, y, doc.page.width - 80, 24).fill('#0B1B3A');
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#FFFFFF');
  for (const column of columns) {
    doc.text(column.label, column.x + 4, y + 8, {
      width: column.width - 8,
      align: column.align || 'left',
      lineBreak: false,
    });
  }
  doc.fillColor('#1B2537');
  return y + 24;
}

function buildPdf(transactions, user, filters) {
  return new Promise((resolve, reject) => {
    const doc = new PDFKit({
      size: 'A4',
      margin: 40,
      info: {
        Title: `Bankers account statement - ${user.account_number}`,
        Author: 'Bankers',
        Subject: 'Account statement',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    let pageNumber = 1;
    doc.on('pageAdded', () => {
      pageNumber += 1;
      drawFooter(doc, pageNumber);
    });

    const credits = transactions
      .filter((txn) => txn.direction === 'credit')
      .reduce((sum, txn) => sum + Number(txn.amount), 0);
    const debits = transactions
      .filter((txn) => txn.direction === 'debit')
      .reduce((sum, txn) => sum + Number(txn.amount), 0);
    const net = credits - debits;
    const period =
      filters.from || filters.to
        ? `${filters.from || 'Beginning'} to ${filters.to || formatDate(new Date())}`
        : 'All transactions';

    // Brand header
    doc.rect(0, 0, doc.page.width, 112).fill('#0B1B3A');
    doc.circle(doc.page.width - 60, 20, 70).fillOpacity(0.12).fill('#3B82F6').fillOpacity(1);
    doc.circle(doc.page.width - 10, 100, 50).fillOpacity(0.08).fill('#60A5FA').fillOpacity(1);
    doc.font('Helvetica-Bold').fontSize(24).fillColor('#FFFFFF').text('BANKERS', 40, 36);
    doc.font('Helvetica').fontSize(10).fillColor('#B9C6DA').text('Modern banking, made simple.', 40, 66);
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#FFFFFF').text('Account Statement', 40, 84);
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#B9C6DA')
      .text(`Generated ${formatDateTime(new Date())}`, doc.page.width - 240, 38, {
        width: 200,
        align: 'right',
      });
    doc.text(`Period: ${period}`, doc.page.width - 240, 54, { width: 200, align: 'right' });

    let y = 136;
    doc.fillColor('#1B2537').font('Helvetica-Bold').fontSize(11).text(user.name, 40, y);
    y += 16;
    doc.font('Helvetica').fontSize(9).fillColor('#5B677A');
    doc.text(`${user.email}  •  Account ${user.account_number}`, 40, y);
    y += 24;

    // Summary boxes
    const boxWidth = (doc.page.width - 80 - 16) / 3;
    const boxes = [
      { label: 'Total Credits', value: money(credits), color: '#0E9F6E' },
      { label: 'Total Debits', value: money(debits), color: '#D92D20' },
      { label: 'Net Movement', value: money(net), color: net >= 0 ? '#0E9F6E' : '#D92D20' },
    ];
    boxes.forEach((box, index) => {
      const x = 40 + index * (boxWidth + 8);
      doc.roundedRect(x, y, boxWidth, 52, 6).fill('#F3F6FB');
      doc.font('Helvetica').fontSize(8).fillColor('#6B778C').text(box.label.toUpperCase(), x + 10, y + 10);
      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor(box.color)
        .text(`INR ${box.value}`, x + 10, y + 26);
    });
    y += 70;

    doc.font('Helvetica-Bold').fontSize(10).fillColor('#1B2537').text('Transaction details', 40, y);
    y += 18;
    y = drawTableHeader(doc, y);

    if (!transactions.length) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#6B778C')
        .text('No transactions were recorded for the selected period.', 40, y + 20, {
          width: doc.page.width - 80,
          align: 'center',
        });
    }

    let rowIndex = 0;
    for (const txn of transactions) {
      if (y > 730) {
        doc.addPage();
        y = 60;
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#1B2537').text('Transaction details (continued)', 40, y);
        y += 18;
        y = drawTableHeader(doc, y);
      }

      const rowHeight = 22;
      if (rowIndex % 2 === 1) {
        doc.rect(40, y, doc.page.width - 80, rowHeight).fill('#F7F9FC');
      }
      doc.font('Helvetica').fontSize(7.6).fillColor('#39465B');
      const details = txn.counterparty
        ? `${txn.direction === 'credit' ? 'From' : 'To'} ${txn.counterparty.name}`
        : txn.description || TYPE_LABEL[txn.type] || 'Self';
      const status = txn.status === 'completed' ? 'Completed' : txn.status;
      doc.text(formatDate(txn.date), 44, y + 7, { width: 60, lineBreak: false });
      doc.text(txn.referenceId || '-', 112, y + 7, { width: 92, lineBreak: false });
      doc.text(TYPE_LABEL[txn.type] || txn.type, 212, y + 7, { width: 52, lineBreak: false });
      doc.text(details.slice(0, 38), 270, y + 7, { width: 137, lineBreak: false });
      doc
        .fillColor(txn.direction === 'credit' ? '#0E9F6E' : '#D92D20')
        .font('Helvetica-Bold')
        .text(`${txn.direction === 'credit' ? '+' : '-'}${txn.amount}`, 415, y + 7, {
          width: 72,
          align: 'right',
          lineBreak: false,
        });
      doc.fillColor('#39465B').font('Helvetica').text(status, 495, y + 7, { width: 60, lineBreak: false });

      y += rowHeight;
      rowIndex += 1;
    }

    drawFooter(doc, pageNumber);
    doc.end();
  });
}

export async function generateStatement(userId, filters) {
  const user = await findUserById(userId);
  if (!user) throw new Error('Account not found.');
  const transactions = await getTransactionsForStatement(userId, filters);
  const stamp = formatDate(new Date()).replace(/-/g, '');
  const filename = `bankers-statement-${user.account_number}-${stamp}.${filters.format}`;

  if (filters.format === 'csv') {
    return {
      buffer: Buffer.from(buildCsv(transactions, user), 'utf8'),
      contentType: 'text/csv; charset=utf-8',
      filename,
    };
  }

  return {
    buffer: await buildPdf(transactions, user, filters),
    contentType: 'application/pdf',
    filename,
  };
}
