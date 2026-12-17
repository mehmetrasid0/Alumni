/** "ışık", "Işık" ve "isik" aynı sonucu bulsun. Sunucudaki karşılığı: utils/search.js */
window.foldText = function foldText(value) {
  return String(value == null ? '' : value)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[ıİ]/g, 'i').toLowerCase().trim();
};
