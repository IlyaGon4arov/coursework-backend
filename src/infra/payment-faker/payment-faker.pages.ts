import type { PaymentSession } from "./payment-faker.service.js";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const layout = (title: string, form: string) => `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Тестова оплата</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 400px; margin: 64px auto; padding: 0 16px; }
    input, button { width: 100%; box-sizing: border-box; padding: 12px; margin-top: 12px; font-size: 16px; }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <form method="post">${form}</form>
</body>
</html>`;

export function paymentPage({ amount, currency, description }: PaymentSession) {
  const price = new Intl.NumberFormat("uk-UA", { style: "currency", currency }).format(
    amount / 100,
  );
  return layout(
    `До сплати: ${price}`,
    `<p>${escapeHtml(description)}</p>
    <button name="result" value="success">Сплатити</button>
    <button name="result" value="fail">Імітувати відмову банку</button>`,
  );
}

export function cardPage() {
  return layout(
    "Картка для виплат",
    `<input name="cardNumber" value="4242424242424242" pattern="[0-9]{16}" required>
    <p>Виплати на картку, що закінчується на 0000, завершуються помилкою.</p>
    <button>Зберегти</button>`,
  );
}
