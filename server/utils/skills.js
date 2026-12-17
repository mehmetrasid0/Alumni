/**
 * Yetkinlik listesi: yalnızca kısa düz metinler. Dizi, JSON metni ya da virgüllü metin kabul eder.
 * İç içe dizi ve nesneler atılır, çünkü sayfaya yazılırken kaçış işleminden kurtulabilirler.
 */
const MAX_ITEMS = 40;
const MAX_LENGTH = 60;

function cleanSkills(value) {
  let list = value;
  if (typeof list === 'string') {
    try {
      const parsed = JSON.parse(list);
      list = Array.isArray(parsed) ? parsed : list.split(',');
    } catch {
      list = list.split(',');
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => typeof item === 'string' || typeof item === 'number')
    .map((item) => String(item).trim().slice(0, MAX_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

module.exports = { cleanSkills };
