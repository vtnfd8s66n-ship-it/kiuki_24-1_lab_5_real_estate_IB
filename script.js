const STORAGE_KEY = "estate-properties";

const form = document.getElementById("property-form");
const tableBody = document.getElementById("comparison-body");
const propertyCount = document.getElementById("property-count");
const statusElement = document.getElementById("status");
const submitButton = document.getElementById("submit-button");
const clearAllButton = document.getElementById("clear-all");
const loanFields = document.getElementById("loan-fields");

const fields = {
    name: document.getElementById("property-name"),
    city: document.getElementById("city"),
    address: document.getElementById("address"),
    url: document.getElementById("listing-url"),
    rooms: document.getElementById("rooms"),
    area: document.getElementById("area"),
    price: document.getElementById("price"),
    repair: document.getElementById("repair"),
    purchaseCost: document.getElementById("purchase-cost"),
    rent: document.getElementById("rent"),
    monthlyCost: document.getElementById("monthly-cost"),
    annualCost: document.getElementById("annual-cost"),
    months: document.getElementById("months"),
    funding: document.getElementById("funding"),
    downPayment: document.getElementById("down-payment"),
    annualRate: document.getElementById("annual-rate"),
    loanYears: document.getElementById("loan-years"),
    bankCost: document.getElementById("bank-cost")
};

let properties = [];
let editingIndex = -1;

function updateLoanFields() {
    const mortgage = fields.funding.value === "mortgage";

    loanFields.hidden = !mortgage;
    loanFields.disabled = !mortgage;
}

function loadProperties() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved !== null) {
            const data = JSON.parse(saved);

            if (Array.isArray(data)) {
                properties = data.map(property => ({
                    funding: "cash",
                    downPayment: 20,
                    annualRate: 7,
                    loanYears: 20,
                    bankCost: 0,
                    ...property
                }));
            }
        }
    } catch (error) {
        statusElement.textContent =
            "Не вдалося завантажити збережені дані.";
    }
}

function saveProperties() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(properties)
        );

        return true;
    } catch (error) {
        return false;
    }
}

function readForm() {
    const property = {};

    Object.keys(fields).forEach(key => {
        const field = fields[key];

        property[key] = field.type === "number"
            ? Number(field.value)
            : field.value.trim();
    });

    return property;
}

function isValidUrl(value) {
    if (value === "") {
        return true;
    }

    try {
        const url = new URL(value);

        return url.protocol === "https:" ||
            url.protocol === "http:";
    } catch (error) {
        return false;
    }
}

function calculateProperty(property) {
    const investment =
        property.price +
        property.repair +
        property.purchaseCost;

    const squareMeterPrice =
        property.price / property.area;

    const monthlyIncome =
        property.rent - property.monthlyCost;

    const grossAnnualIncome =
        property.rent * property.months;

    const netAnnualIncome =
        grossAnnualIncome -
        property.monthlyCost * 12 -
        property.annualCost;

    const averageMonthlyIncome =
        netAnnualIncome / 12;

    const annualYield =
        netAnnualIncome / investment * 100;

    const payback = netAnnualIncome > 0
        ? investment / netAnnualIncome
        : null;

    let downPaymentAmount = 0;
    let loanAmount = 0;
    let monthlyPayment = 0;
    let totalInterest = 0;
    let totalLoanPayments = 0;
    let firstYearPrincipal = 0;
    let ownInvestment = investment;

    if (property.funding === "mortgage") {
        downPaymentAmount =
            property.price * property.downPayment / 100;

        loanAmount =
            property.price - downPaymentAmount;

        const monthlyRate =
            property.annualRate / 100 / 12;

        const paymentMonths =
            property.loanYears * 12;

        if (monthlyRate === 0) {
            monthlyPayment = loanAmount / paymentMonths;
        } else {
            monthlyPayment =
                loanAmount * monthlyRate /
                (1 - Math.pow(1 + monthlyRate, -paymentMonths));
        }

        totalLoanPayments =
            monthlyPayment * paymentMonths;

        totalInterest =
            Math.max(0, totalLoanPayments - loanAmount);

        ownInvestment =
            downPaymentAmount +
            property.repair +
            property.purchaseCost +
            property.bankCost;

        let remainingDebt = loanAmount;

        for (let i = 0; i < 12; i++) {
            const interest = remainingDebt * monthlyRate;
            const principal = monthlyPayment - interest;

            remainingDebt =
                Math.max(0, remainingDebt - principal);
        }

        firstYearPrincipal = loanAmount - remainingDebt;
    }

    const annualCashFlow =
        netAnnualIncome - monthlyPayment * 12;

    const monthlyCashFlow =
        annualCashFlow / 12;

    const ownYield = ownInvestment > 0
        ? annualCashFlow / ownInvestment * 100
        : null;

    return {
        investment,
        squareMeterPrice,
        monthlyIncome,
        grossAnnualIncome,
        netAnnualIncome,
        averageMonthlyIncome,
        annualYield,
        payback,
        downPaymentAmount,
        loanAmount,
        monthlyPayment,
        totalInterest,
        totalLoanPayments,
        firstYearPrincipal,
        ownInvestment,
        annualCashFlow,
        monthlyCashFlow,
        ownYield
    };
}

function formatMoney(value) {
    return value.toLocaleString("uk-UA", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " грн";
}

function addCell(row, value) {
    const cell = row.insertCell();

    cell.textContent = value;

    return cell;
}

function renderProperties() {
    tableBody.textContent = "";
    propertyCount.textContent = properties.length;
    clearAllButton.disabled = properties.length === 0;

    if (properties.length === 0) {
        const row = tableBody.insertRow();
        const cell = addCell(row, "Об'єкти ще не додано.");

        cell.colSpan = 11;
        return;
    }

    properties.forEach((property, index) => {
        const result = calculateProperty(property);
        const row = tableBody.insertRow();

        const infoCell = row.insertCell();

        const name = document.createElement("strong");
        name.textContent = property.name;

        const location = document.createElement("p");
        location.textContent =
            property.city + " " + property.address;

        const details = document.createElement("p");
        details.textContent =
            property.rooms + " кімн., " +
            property.area + " м²";

        infoCell.appendChild(name);
        infoCell.appendChild(location);
        infoCell.appendChild(details);

        if (property.url && isValidUrl(property.url)) {
            const link = document.createElement("a");

            link.href = property.url;
            link.textContent = "Оголошення";
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            infoCell.appendChild(link);
        }

        addCell(row, formatMoney(result.investment));
        addCell(row, formatMoney(result.squareMeterPrice));

        addCell(row,
            "Оренда: " + formatMoney(property.rent) +
            "\nЧистий за місяць оренди: " +
            formatMoney(result.monthlyIncome)
        );

        addCell(row,
            "Валовий: " + formatMoney(result.grossAnnualIncome) +
            "\nЧистий: " + formatMoney(result.netAnnualIncome) +
            "\nСередній за місяць: " +
            formatMoney(result.averageMonthlyIncome)
        );

        addCell(row,
            result.annualYield.toFixed(2) + " %" +
            "\n" +
            (result.payback === null
                ? "Не окупається"
                : result.payback.toFixed(2) + " років")
        );

        if (property.funding === "mortgage") {
            addCell(row,
                "Іпотечний кредит" +
                "\nСтавка: " + property.annualRate + " %" +
                "\nСтрок: " + property.loanYears + " років" +
                "\nВнесок: " + formatMoney(result.downPaymentAmount) +
                "\nКредит: " + formatMoney(result.loanAmount) +
                "\nПлатіж за місяць: " + formatMoney(result.monthlyPayment) +
                "\nВідсотки за весь строк: " + formatMoney(result.totalInterest) +
                "\nЗагальні платежі банку: " + formatMoney(result.totalLoanPayments) +
                "\nПогашення боргу за перший рік: " +
                formatMoney(result.firstYearPrincipal)
            );
        } else {
            addCell(row, "Власні кошти");
        }

        addCell(row, formatMoney(result.ownInvestment));

        addCell(row,
            "Середній за місяць: " +
            formatMoney(result.monthlyCashFlow) +
            "\nЗа рік: " + formatMoney(result.annualCashFlow)
        );

        addCell(row,
            result.ownYield === null
                ? "Не визначається"
                : result.ownYield.toFixed(2) + " %"
        );

        const actions = row.insertCell();

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Редагувати";

        editButton.addEventListener("click", () => {
            editProperty(index);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Видалити";

        deleteButton.addEventListener("click", () => {
            deleteProperty(index);
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);
    });
}

function updateProperties(message) {
    const saved = saveProperties();

    renderProperties();
    form.reset();

    statusElement.textContent = saved
        ? message
        : message + " Не вдалося зберегти дані у браузері.";
}

function editProperty(index) {
    const property = properties[index];

    Object.keys(fields).forEach(key => {
        fields[key].value = property[key];
    });

    editingIndex = index;

    updateLoanFields();

    submitButton.textContent = "Зберегти зміни";
    statusElement.textContent = "Редагування об'єкта.";

    document.getElementById("calculator").scrollIntoView();
    fields.name.focus();
}

function deleteProperty(index) {
    properties.splice(index, 1);

    updateProperties("Об'єкт видалено.");
}

fields.funding.addEventListener("change", updateLoanFields);

form.addEventListener("submit", event => {
    event.preventDefault();

    const property = readForm();

    if (property.name === "" || property.city === "") {
        statusElement.textContent =
            "Введіть назву об'єкта та місто.";
        return;
    }

    if (!isValidUrl(property.url)) {
        statusElement.textContent =
            "Введіть коректне посилання HTTP або HTTPS.";
        return;
    }

    const result = calculateProperty(property);

    if (!Object.values(result).every(value =>
        value === null || Number.isFinite(value))) {
        statusElement.textContent = "Некоректні числові дані.";
        return;
    }

    if (editingIndex === -1) {
        properties.push(property);
        updateProperties("Об'єкт додано.");
    } else {
        properties[editingIndex] = property;
        updateProperties("Зміни збережено.");
    }
});

form.addEventListener("reset", () => {
    editingIndex = -1;

    fields.funding.value = "cash";
    updateLoanFields();

    submitButton.textContent = "Розрахувати та додати";
    statusElement.textContent = "Введіть дані про нерухомість.";
});

clearAllButton.addEventListener("click", () => {
    if (confirm("Видалити всі об'єкти нерухомості?")) {
        properties = [];

        updateProperties("Усі об'єкти видалено.");
    }
});

loadProperties();
updateLoanFields();
renderProperties();