if (localStorage.getItem("loggedIn") !== "true") {
  window.location.href = "index.html";
}
// LOGOUT
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
  logoutBtn.onclick = () => {
    // Clear login/session data
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("currentUser"); // if used

    // Optional: clear expenses (comment if not needed)
    // localStorage.removeItem("expenses");

    // Redirect to login page
    window.location.href = "index.html";
  };
}

console.log("Dashboard loaded");

/* Helpers */
const $ = id => document.getElementById(id);

/* State */
let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let monthlyBudget = +localStorage.getItem("monthlyBudget") || 20000;
let recognition, isListening = false;
let pieChart, lineChart;

/* INIT */
window.onload = () => {
  // Set initial budget
  $("sidebarBudgetVal").innerText = monthlyBudget.toLocaleString();

  // Add edit budget button
  const editBtn = document.createElement("button");
  editBtn.textContent = "Edit Budget";
  editBtn.onclick = () => {
    const newBudget = prompt("Enter new monthly budget:", monthlyBudget);
    if (newBudget && !isNaN(newBudget) && +newBudget > 0) {
      monthlyBudget = +newBudget;
      save();
    }
  };
  // Assuming sidebarBudgetVal is in a container, append the button after it
  const budgetContainer = $("sidebarBudgetVal").parentNode;
  budgetContainer.appendChild(editBtn);

  // Add Stats Button (assuming under home button, so append to sidebar)
  const statsBtn = document.createElement("button");
  statsBtn.textContent = "Stats";
  statsBtn.onclick = () => {
    const statsSection = $("statsSection");
    statsSection.style.display = statsSection.style.display === "none" ? "block" : "none";
  };
  budgetContainer.appendChild(statsBtn); // Assuming this is under home, adjust if needed

  // Add Stats Section (hidden by default)
  const statsSection = document.createElement("div");
  statsSection.id = "statsSection";
  statsSection.style.display = "none"; // Hidden initially
  statsSection.innerHTML = `
    <h3>Statistics</h3>
    <p>Total Expenses: <span id="statsTotal">₹0</span></p>
    <p>Average Daily: <span id="statsAvgDaily">₹0</span></p>
    <p>Largest Expense: <span id="statsLargest">₹0</span></p>
    <p>Remaining Budget: <span id="statsRemaining">₹0</span></p>
  `;
  // Append to sidebar
  const sidebar = budgetContainer.parentNode;
  sidebar.appendChild(statsSection);

  // Populate category select with categories and subcategories
  const categorySelect = $("categorySelect");
  categorySelect.innerHTML = ""; // Clear existing options

  const categories = {
    "Food": ["Maggie", "Pizza", "Snacks", "Other"],
    "Travel": ["Train", "Bus", "Taxi", "Flight", "Other"],
    "Entertainment": ["Movies", "Games", "Concerts", "Other"],
    "Shopping": ["Clothes", "Electronics", "Groceries", "Other"],
    "Bills": ["Electricity", "Water", "Internet", "Phone", "Other"],
    "Other": ["Miscellaneous"]
  };

  for (const [main, subs] of Object.entries(categories)) {
    const optgroup = document.createElement("optgroup");
    optgroup.label = main;
    subs.forEach(sub => {
      const option = document.createElement("option");
      option.value = sub;
      option.textContent = sub;
      optgroup.appendChild(option);
    });
    categorySelect.appendChild(optgroup);
  }

  renderAll();
  setupVoice();

  // Manual form submit
  const form = $("manualExpenseForm");
  form.onsubmit = e => {
    e.preventDefault();
    const amount = $("amountInput").value;
    const category = $("categorySelect").value;
    const note = $("descriptionInput").value;
    addExpense(amount, category, note);
    $("amountInput").value = "";
    $("categorySelect").value = "";
    $("descriptionInput").value = "";
  };

  // Clear form button
  $("clearForm").onclick = () => {
    $("amountInput").value = "";
    $("categorySelect").value = "";
    $("descriptionInput").value = "";
  };
};

/* Add Expense */
function addExpense(amount, category, note = "") {
  amount = Number(amount);
  if (!amount || !category) return alert("Invalid data");

  expenses.unshift({
    id: Date.now(),
    amount,
    category,
    note,
    date: new Date().toISOString()
  });

  save();
}

/* Delete */
function deleteExpense(id) {
  expenses = expenses.filter(e => e.id !== id);
  save();
}

/* Render Expenses */
function renderExpenses() {
  const expenseList = $("expenseList");
  if (!expenseList) return;
  expenseList.innerHTML = "";

  expenses.forEach(e => {
    const li = document.createElement("div");
    li.className = "expense-row";
    li.innerHTML = `
      <div>₹${e.amount} - ${e.category} ${e.note ? `(${e.note})` : ""}</div>
    `;

    const btn = document.createElement("button");
    btn.className = "delete-btn";
    btn.textContent = "🗑";
    btn.onclick = () => deleteExpense(e.id);

    li.appendChild(btn);
    expenseList.appendChild(li);
  });
}

/* Summary */
function updateSummary() {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  $("totalSpent").innerText = `₹ ${total.toLocaleString()}`;
  $("sidebarBudgetVal").innerText = monthlyBudget.toLocaleString();

  // Update progress circle
  const percent = Math.min((total / monthlyBudget) * 100, 100);
  const circle = $("progressCircle");
  const radius = circle.r.baseVal.value;
  const circumference = 2 * Math.PI * radius;
  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  circle.style.strokeDashoffset = circumference - (percent / 100) * circumference;
  $("progressText").innerText = `${percent.toFixed(0)}%`;

  // Update Stats
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const avgDaily = total / daysInMonth;
  const largest = expenses.length > 0 ? Math.max(...expenses.map(e => e.amount)) : 0;
  const remaining = monthlyBudget - total;

  $("statsTotal").innerText = `₹${total.toLocaleString()}`;
  $("statsAvgDaily").innerText = `₹${avgDaily.toFixed(0)}`;
  $("statsLargest").innerText = `₹${largest}`;
  $("statsRemaining").innerText = `₹${remaining.toLocaleString()}`;
}

/* Charts */
function renderCharts() {
  const catMap = {};
  const dailyMap = {};

  expenses.forEach(e => {
    catMap[e.category] = (catMap[e.category] || 0) + e.amount;
    const d = e.date.split("T")[0];
    dailyMap[d] = (dailyMap[d] || 0) + e.amount;
  });

  pieChart?.destroy();
  lineChart?.destroy();

  pieChart = new Chart($("pieChart"), {
    type: "pie",
    data: {
      labels: Object.keys(catMap),
      datasets: [{
        data: Object.values(catMap),
        backgroundColor: Object.keys(catMap).map(
          () => `hsl(${Math.random() * 360},70%,60%)`
        )
      }]
    }
  });

  // Calculate cumulative data for line chart
  const sortedDates = Object.keys(dailyMap).sort();
  let cumulative = 0;
  const cumulativeData = sortedDates.map(d => cumulative += dailyMap[d]);

  lineChart = new Chart($("lineChart"), {
    type: "line",
    data: {
      labels: sortedDates,
      datasets: [{
        label: "Cumulative Expense",
        data: cumulativeData,
        borderWidth: 2,
        tension: 0.4
      }, {
        label: "Monthly Budget",
        data: sortedDates.map(() => monthlyBudget),
        borderWidth: 2,
        borderColor: 'red',
        tension: 0
      }]
    }
  });
}

/* Save */
function save() {
  localStorage.setItem("expenses", JSON.stringify(expenses));
  localStorage.setItem("monthlyBudget", monthlyBudget);
  renderAll();
}

function renderAll() {
  renderExpenses();
  updateSummary();
  renderCharts();
}

/* VOICE */
function setupVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert("Speech Recognition not supported");
    return;
  }

  recognition = new SR();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = false;

  recognition.onresult = e => {
    parseVoice(e.results[e.results.length - 1][0].transcript.toLowerCase());
    recognition.stop(); // Automatically stop after processing each result
  };

  recognition.onend = () => {
    isListening = false;
    $("voiceStatus").innerText = "Idle";
  };

  recognition.onerror = e => {
    console.error("Speech recognition error:", e.error);
    isListening = false;
    $("voiceStatus").innerText = "Error: " + e.error;
  };

  $("voiceBtn").onclick = () => {
    if (!isListening) {
      recognition.start();
      isListening = true;
      $("voiceStatus").innerText = "Listening...";
    }
  };
}

/* Voice Parser */
function parseVoice(text) {
  text = text.toLowerCase();
  const regex = /add\s*(?:₹)?\s*(\d+)\s*(?:rupees)?(?:\s*for)?\s*(.+?)(?=add|$)/g;
  let match;
  let added = false;
  let addedItems = [];

  while ((match = regex.exec(text)) !== null) {
    const amount = match[1];
    const category = match[2].trim();
    if (amount && category) {
      addExpense(amount, category, "Voice");
      added = true;
      addedItems.push(`₹${amount} for ${category}`);
    }
  }

  if (added) {
    $("voiceStatus").innerText = `Added: ${addedItems.join(", ")}`;
  } else {
    // Only update if not already set to Listening...
    if ($("voiceStatus").innerText !== "Listening...") {
      $("voiceStatus").innerText = "Not recognized. Say something like: 'Add 20 for maggie' or 'Add 100 for uber'";
    }
  }
}
