const { jsPDF } = window.jspdf;
const form = document.getElementById("billForm");
const billTable = document.querySelector("#billTable tbody");
const addItemBtn = document.getElementById("addItem");

// ===================== Signature Upload =====================
let signatureBase64 = localStorage.getItem("signatureBase64") || null;
const sigInput = document.getElementById("signatureInput");

if (sigInput) {
  sigInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) { signatureBase64 = null; return; }
    signatureBase64 = await fileToDataURL(file);
    try { localStorage.setItem("signatureBase64", signatureBase64); } catch(e){}
    alert("✅ Signature saved! It will be used in all future bills.");
  });
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

// ===================== Add/Delete Item Rows =====================
addItemBtn.addEventListener("click", () => {
  const div = document.createElement("div");
  div.className = "item";
  div.innerHTML = `
    <input type="text" class="desc" placeholder="Description" required>
    <input type="number" class="meter" placeholder="Meter" required>
    <input type="number" class="rate" placeholder="Rate" required>
    <button type="button" class="deleteItem">❌</button>
  `;
  document.getElementById("items").appendChild(div);
});

// delete specific item row
document.getElementById("items").addEventListener("click", (e) => {
  if (e.target.classList.contains("deleteItem")) {
    e.target.parentElement.remove();
  }
});

// ===================== Save Bill =====================
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("customerName").value;
  const mobile = document.getElementById("customerMobile").value;
  const date = document.getElementById("billDate").value;
  const discountPercent = parseFloat(document.getElementById("discount")?.value || 0);

  // Collect items
  const items = [...document.querySelectorAll("#items .item")].map(div => {
    const desc = div.querySelector(".desc").value;
    const meter = parseFloat(div.querySelector(".meter").value);
    const rate = parseFloat(div.querySelector(".rate").value);
    const amount = meter * rate;
    return { desc, meter, rate, amount };
  });

  const subtotal = items.reduce((sum, i) => sum + i.amount, 0);
  const discountAmount = (subtotal * discountPercent) / 100;
  const total = subtotal - discountAmount;

  const bill = {
    id: Date.now(),
    name,
    mobile,
    date,
    items,
    subtotal,
    discountPercent,
    discountAmount,
    total
  };

  const bills = JSON.parse(localStorage.getItem("bills") || "[]");
  bills.push(bill);
  localStorage.setItem("bills", JSON.stringify(bills));

  renderTable();
  alert("✅ Bill saved successfully!");
  form.reset();
});

// ===================== Render Table =====================
function renderTable() {
  billTable.innerHTML = "";
  const bills = JSON.parse(localStorage.getItem("bills") || "[]");
  bills.forEach(bill => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${bill.name}</td>
      <td>${bill.date}</td>
      <td>₹${bill.total.toFixed(2)}</td>
      <td><button onclick="generatePDF(${bill.id})">🧾 PDF</button></td>
    `;
    billTable.appendChild(tr);
  });
}

// ===================== Generate PDF =====================
window.generatePDF = async function (billId) {
  const bills = JSON.parse(localStorage.getItem("bills") || "[]");
  const bill = bills.find((b) => b.id === billId);
  if (!bill) return alert("Bill not found");

  const pdf = new jsPDF();

  // ===== HEADER =====
  pdf.setFontSize(12);
  pdf.setTextColor(255, 0, 0);
  pdf.setFont("helvetica", "bold");
  pdf.text("|| Shree Ganeshay Namah ||", 105, 12, { align: "center" });

  pdf.setFontSize(11);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Mo.: 99131 35057 / 98797 05612", 195, 12, { align: "right" });

  pdf.setFontSize(10);
  pdf.setTextColor(255, 102, 0);
  pdf.text("DELIVERY CHALLAN", 14, 20);

  pdf.setFontSize(22);
  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "bold");
  pdf.text("Krishna Creation", 105, 30, { align: "center" });

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.text("56/57, 3rd Floor, Tapi Industries,", 105, 37, { align: "center" });
  pdf.text("Opp. Akhand Anand College, Ved Road, Surat.", 105, 42, { align: "center" });

  pdf.setDrawColor(255, 102, 0);
  pdf.setLineWidth(0.8);
  pdf.line(14, 47, 195, 47);

  // ===== CUSTOMER DETAILS =====
  pdf.setFontSize(11);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`Customer: ${bill.name}`, 14, 57);
  pdf.text(`Mobile: ${bill.mobile || "-"}`, 14, 64);
  pdf.text(`Date: ${bill.date}`, 14, 71);

  // ===== TABLE =====
  const tableData = bill.items.map((item, i) => [
    i + 1,
    item.desc,
    item.meter,
    item.rate,
    item.amount.toFixed(2)
  ]);

  pdf.autoTable({
    startY: 80,
    head: [['#', 'Description', 'Meter', 'Rate', 'Amount']],
    body: tableData,
    theme: 'grid',
    styles: { fontSize: 10, halign: 'center' },
    headStyles: { fillColor: [255, 102, 0] },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 80, halign: 'left' },
      2: { cellWidth: 25 },
      3: { cellWidth: 25 },
      4: { cellWidth: 30 },
    },
  });

  // ===== TOTALS =====
  const finalY = pdf.lastAutoTable.finalY + 10;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);

  let y = finalY;

  if (bill.discountPercent && bill.discountPercent > 0) {
    pdf.text(`Subtotal: ${bill.subtotal.toFixed(2)}`, 195, y, { align: "right" });
    y += 7;
    pdf.text(`Discount (${bill.discountPercent}%): -${bill.discountAmount.toFixed(2)}`, 195, y, { align: "right" });
    y += 7;
  }
  pdf.text(`Total: ${bill.total.toFixed(2)}`, 195, y, { align: "right" });

  // ===== SIGNATURE =====
  const signatureY = y + 25;
  pdf.setFontSize(12);
  pdf.setFont("helvetica", "bold");
  pdf.text("For Krishna Signature", 195, signatureY + 30, { align: "right" });

  if (signatureBase64) {
    try {
      pdf.addImage(signatureBase64, "PNG", 146, signatureY, 50, 25);
    } catch (err) {
      console.error("pdf.addImage failed:", err);
    }
  }

  pdf.save(`Bill_${bill.name}_${bill.date}.pdf`);
};

renderTable();
