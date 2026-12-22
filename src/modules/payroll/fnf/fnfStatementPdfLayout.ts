import type { jsPDF } from 'jspdf';

type DocumentContext = {
  employee: string;
  valueDate: string;
  revision: number;
  fingerprint: string;
};

export const createFnfPdfLayout = (pdf: jsPDF, context: DocumentContext) => {
  const bottom = 272;
  let y = 0;
  let bodyStart = 0;
  const wrap = (text: string) => pdf.splitTextToSize(text.replace(/₹/g, 'INR '), 175) as string[];
  const header = () => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('Full and final settlement statement', 16, 15);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    let headerY = 21;
    for (const line of wrap(`Employee: ${context.employee}`)) {
      pdf.text(line, 16, headerY);
      headerY += 4;
    }
    pdf.text(`Value date ${context.valueDate} | Revision ${context.revision}`, 16, headerY + 1);
    pdf.setDrawColor(180);
    pdf.line(16, headerY + 5, 191, headerY + 5);
    bodyStart = headerY + 12;
    y = bodyStart;
  };
  const nextPage = () => {
    pdf.addPage();
    header();
  };
  header();
  const block = (title: string, details: string[]) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    const heading = wrap(title).map((text) => ({ text, bold: true, height: 6 }));
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const lines = [
      ...heading,
      ...details.flatMap((detail) =>
        wrap(detail).map((text) => ({ text, bold: false, height: 5 }))
      ),
    ];
    const height = lines.reduce((total, line) => total + line.height, 3);
    if (height <= bottom - bodyStart && y + height > bottom) nextPage();
    for (const line of lines) {
      if (y + line.height > bottom) nextPage();
      pdf.setFont('helvetica', line.bold ? 'bold' : 'normal');
      pdf.setFontSize(line.bold ? 11 : 10);
      pdf.text(line.text, 16, y);
      y += line.height;
    }
    y += 3;
  };
  const finish = () => {
    const pages = pdf.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
      pdf.setPage(page);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text(`Revision ${context.revision} | ${context.fingerprint.slice(0, 12)}`, 16, 286);
      pdf.text(`Page ${page} of ${pages}`, 191, 286, { align: 'right' });
    }
  };
  return { block, finish };
};
