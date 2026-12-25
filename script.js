const STORAGE_KEY = "estate-properties";

const form = document.getElementById("property-form");
const tableBody = document.getElementById("comparison-body");
const propertyCount = document.getElementById("property-count");
const statusElement = document.getElementById("status");
const submitButton = document.getElementById("submit-button");
const clearAllButton = document.getElementById("clear-all");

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
    months: document.getElementById("months")
};

let properties = [];
let editingIndex = -1;

function loadProperties() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved !== null) {
            const data = JSON.parse(saved);

            if (Array.isArray(data)) {
                properties = data;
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

    return {
        investment,
        squareMeterPrice,
        monthlyIncome,
        grossAnnualIncome,
        netAnnualIncome,
        averageMonthlyIncome,
        annualYield,
        payback
    };
}

function formatMoney(value) {
    return value.toLocaleString("uk-UA", {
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
        addCell(row, formatMoney(property.rent));
        addCell(row, formatMoney(result.monthlyIncome));
        addCell(row, formatMoney(result.grossAnnualIncome));
        addCell(row, formatMoney(result.netAnnualIncome));
        addCell(row, formatMoney(result.averageMonthlyIncome));
        addCell(row, result.annualYield.toFixed(2) + " %");

        addCell(row, result.payback === null
            ? "Не окупається"
            : result.payback.toFixed(2) + " років");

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

    submitButton.textContent = "Зберегти зміни";
    statusElement.textContent = "Редагування об'єкта.";

    document.getElementById("calculator").scrollIntoView();
    fields.name.focus();
}

function deleteProperty(index) {
    properties.splice(index, 1);

    updateProperties("Об'єкт видалено.");
}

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
renderProperties();