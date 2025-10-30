const { jsPDF } = window.jspdf;
const form = document.getElementById("billForm");
const billTable = document.querySelector("#billTable tbody");
const addItemBtn = document.getElementById("addItem");

// Add new item row
addItemBtn.addEventListener("click", () => {
  const div = document.createElement("div");
  div.className = "item";
  div.innerHTML = `
    <input type="text" class="desc" placeholder="Description" required>
    <input type="number" class="meter" placeholder="Meter" required>
    <input type="number" class="rate" placeholder="Rate" required>
  `;
  document.getElementById("items").appendChild(div);
});

// Save Bill
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("customerName").value;
  const mobile = document.getElementById("customerMobile").value;
  const date = document.getElementById("billDate").value;

  const items = [...document.querySelectorAll("#items .item")].map(div => {
    const desc = div.querySelector(".desc").value;
    const meter = parseFloat(div.querySelector(".meter").value);
    const rate = parseFloat(div.querySelector(".rate").value);
    const amount = meter * rate;
    return { desc, meter, rate, amount };
  });

  const total = items.reduce((sum, i) => sum + i.amount, 0);
  const bill = { id: Date.now(), name, mobile, date, items, total };
  
  const bills = JSON.parse(localStorage.getItem("bills") || "[]");
  bills.push(bill);
  localStorage.setItem("bills", JSON.stringify(bills));

  renderTable();
  alert("✅ Bill saved successfully!");
  form.reset();
});

// Render Bills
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

// Generate PDF
window.generatePDF = async function(billId) {
  const bills = JSON.parse(localStorage.getItem("bills") || "[]");
  const bill = bills.find(b => b.id === billId);
  if (!bill) return alert("Bill not found");

  const pdf = new jsPDF();
  pdf.text("Krishna Creation - Embroidery Bill", 20, 20);
  pdf.text(`Customer: ${bill.name}`, 20, 30);
  pdf.text(`Mobile: ${bill.mobile}`, 20, 40);
  pdf.text(`Date: ${bill.date}`, 20, 50);
  
  let y = 70;
  bill.items.forEach(item => {
    pdf.text(`${item.desc} | ${item.meter}m | ₹${item.rate} | ₹${item.amount}`, 20, y);
    y += 10;
  });
  pdf.text(`Total: ₹${bill.total}`, 20, y + 10);

  pdf.save(`Bill_${bill.name}_${bill.date}.pdf`);
};

renderTable();
