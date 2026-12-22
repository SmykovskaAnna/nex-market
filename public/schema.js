const fields = {
  makers: {
    name: "Компания",
    country: "Страна",
    contact: "Контакт, email или телефон",
  },
  products: {
    name: "Название",
    sku: "Артикул",
    maker: "Производитель",
    category: "Категория",
    parts: "Компоненты",
    sheet: "Datasheet · ссылка https://",
  },
  offers: {
    product: "Товар",
    supplier: "Поставщик",
    price: "Цена за единицу, €",
    days: "Срок поставки, дней",
    date: "Дата обновления",
  },
  quotes: {
    company: "Ваша компания и контакты",
    client: "Клиент",
    product: "Товар",
    qty: "Количество",
    price: "Цена продажи за единицу, €",
    days: "Срок поставки, дней",
    until: "Действует до",
    status: "Статус",
    notes: "Дополнительные условия",
  },
};
fields.suppliers = fields.makers;
const refs = { maker: "makers", supplier: "suppliers", product: "products" };
const statuses = ["Черновик", "Отправлено", "Согласовано", "Отклонено"];
const numbers = ["qty", "days", "price"];
const optional = ["notes", "parts", "sheet", "contact"];
function valid(data) {
  if (typeof data.demo !== "boolean") return false;
  for (const [t, schema] of Object.entries(fields)) {
    if (
      !Array.isArray(data[t]) ||
      new Set(data[t].map((x) => x.id)).size !== data[t].length
    )
      return false;
    for (const item of data[t]) {
      if (typeof item.id !== "string" || !/^[a-zA-Z0-9-]+$/.test(item.id))
        return false;
      for (const k of Object.keys(schema)) {
        let v = item[k];
        if (numbers.includes(k)) {
          if (
            !Number.isFinite(v) ||
            v < 0 ||
            (k !== "price" && !Number.isInteger(v)) ||
            (k === "qty" && !v)
          )
            return false;
        } else if (
          typeof v !== "string" ||
          (!optional.includes(k) && !v.trim())
        )
          return false;
        if (refs[k] && !data[refs[k]].some((c) => c.id === v)) return false;
        if (k === "sheet" && v && !/^https?:\/\//i.test(v)) return false;
      }
    }
  }
  return true;
}

if (typeof module !== "undefined") module.exports = valid;
