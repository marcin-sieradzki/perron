---
'@mylder/perron': minor
---

`PerronProvider` takes `strings`, overrides of owned strings for the whole app, laid over the locale's dictionary, and `dictionaries`, more locales, each a full `OwnedStrings` under its language tag, which `locale` can then name, such as `<PerronProvider locale="de" dictionaries={{ de }}>`. A dictionary given under `en`, `da`, `sv` or `nb` replaces Perron's own. A component's `*Label` prop still wins on its instance. An added locale also sets how numbers are written, and a key its dictionary lacks shows the English. TypeScript accepts as `locale` only one of the four or a key of `dictionaries`, and asks an added dictionary for every owned string, so a release that adds one names the keys to translate.
