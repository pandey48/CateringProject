import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const buildPurchasePDF = (booking, summary) => {
  if (!booking || !Array.isArray(summary) || summary.length === 0) {
    throw new Error("Booking and final material list are required.");
  }

  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("PANDEY CATERING", 14, 20);

  doc.setFontSize(12);
  doc.text(`Customer : ${booking.customerName}`, 14, 35);
  doc.text(`Phone : ${booking.phone}`, 14, 43);
  doc.text(`Event : ${booking.eventType}`, 14, 51);
  doc.text(`Persons : ${booking.persons}`, 14, 59);
  doc.text(`Date : ${new Date(booking.eventDate).toLocaleDateString()}`, 14, 67);

  const rows = summary.map((item) => [
    item.category || "Other",
    item.ingredient,
    Number(item.quantity).toString(),
    item.unit,
  ]);

  autoTable(doc, {
    startY: 75,
    head: [["Category", "Ingredient", "Quantity", "Unit"]],
    body: rows,
  });

  const safeCustomerName = String(booking.customerName || "Customer")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .trim();

  return {
    doc,
    filename: `Purchase-${safeCustomerName || "Customer"}.pdf`,
  };
};

export const createPurchasePDF = (booking, summary) => {
  const { doc, filename } = buildPurchasePDF(booking, summary);
  return new File([doc.output("blob")], filename, { type: "application/pdf" });
};

export const generatePurchasePDF = (booking, summary) => {
  const { doc, filename } = buildPurchasePDF(booking, summary);
  doc.save(filename);
};