const countries =
  "🇩🇪 Германия|🇫🇷 Франция|🇮🇹 Италия|🇵🇱 Польша|🇳🇱 Нидерланды|🇨🇿 Чехия|🇦🇹 Австрия|🇧🇪 Бельгия|🇧🇬 Болгария|🇭🇺 Венгрия|🇬🇷 Греция|🇩🇰 Дания|🇮🇪 Ирландия|🇪🇸 Испания|🇨🇾 Кипр|🇱🇻 Латвия|🇱🇹 Литва|🇱🇺 Люксембург|🇲🇹 Мальта|🇵🇹 Португалия|🇷🇴 Румыния|🇸🇰 Словакия|🇸🇮 Словения|🇫🇮 Финляндия|🇭🇷 Хорватия|🇸🇪 Швеция|🇪🇪 Эстония".split(
    "|",
  );
function example() {
  const companies = (names, offset) =>
    names
      .split("|")
      .map((name, i) => ({
        id: String(i),
        name,
        country: countries[(i + offset) % 10],
        contact: "sales@company" + (offset * 10 + i) + ".example",
      }));
  const makers = companies(
    "Voltwerk|Sensoria|Retech|Poltron|Axion Controls|Morava Tech",
    0,
  );
  const suppliers = companies(
    "EuroParts|Delta Supply|ProLine|Elko Trade|Vistra|Nord Systems|Elektromat|TechPoint|Baltic Supply|Westline",
    3,
  );
  const goods = [
    [
      "Блок питания 24 В",
      "VW-240-24",
      0,
      "Источники питания",
      "Трансформатор, выпрямитель, фильтр, корпус",
      "zap",
      48.5,
    ],
    [
      "Датчик давления",
      "SP-16B",
      1,
      "Датчики",
      "Мембрана, тензомост, усилитель",
      "gauge",
      72,
    ],
    [
      "Контроллер ПЛК",
      "RT-1200",
      2,
      "Автоматика",
      "Процессор, память, модуль ввода-вывода",
      "cpu",
      325,
    ],
    [
      "Реле интерфейсное",
      "PL-R24",
      3,
      "Коммутация",
      "Катушка, контакты, колодка",
      "circuit-board",
      8.9,
    ],
    [
      "Модуль ввода 16 DI",
      "AX-DI16",
      4,
      "Автоматика",
      "Оптопары, клеммы, контроллер",
      "boxes",
      114,
    ],
    [
      "Вентилятор 120 мм",
      "MT-F120",
      5,
      "Охлаждение",
      "Двигатель, крыльчатка, подшипник",
      "fan",
      17.6,
    ],
    [
      "Датчик температуры",
      "ST-100",
      1,
      "Датчики",
      "Терморезистор, гильза, кабель",
      "radio",
      31,
    ],
    [
      "Блок питания 12 В",
      "VW-120-12",
      0,
      "Источники питания",
      "Трансформатор, диоды, фильтр",
      "zap",
      29,
    ],
    [
      "Кабель экранированный",
      "PL-C5",
      3,
      "Кабели",
      "Медь, экран, изоляция ПВХ",
      "cable",
      6.3,
    ],
    [
      "Модуль связи",
      "RT-NET",
      2,
      "Автоматика",
      "Трансивер, разъёмы, плата",
      "radio",
      89,
    ],
    [
      "Преобразователь DC/DC",
      "VW-DC48",
      0,
      "Источники питания",
      "Дроссель, ключи, конденсаторы",
      "battery",
      38,
    ],
    [
      "Датчик уровня",
      "SL-250",
      1,
      "Датчики",
      "Поплавок, геркон, корпус",
      "gauge",
      65,
    ],
  ];
  const offers = [];
  const products = goods.map(
    ([name, sku, maker, category, parts, icon, base], i) => {
      for (let j = 0; j < 10 - (i % 5); j++)
        offers.push({
          id: String(offers.length),
          product: String(i),
          supplier: String((i + j) % 10),
          price: +(base * (1 + j * 0.035)).toFixed(2),
          days: 3 + ((i * 3 + j * 5 + 4) % 14),
          date: new Date().toISOString().slice(0, 10),
        });
      return {
        id: String(i),
        name,
        sku,
        maker: String(maker),
        category,
        parts,
        icon,
        sheet: "",
      };
    },
  );
  return { makers, suppliers, products, offers, quotes: [], demo: true };
}
