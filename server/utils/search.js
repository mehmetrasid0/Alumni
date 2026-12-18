/**
 * Case-insensitive search that does not depend on the database locale:
 * "ışık", "Işık" and "isik" all find "Işık".
 */
const FROM = 'ÇĞIİÖŞÜÂÎÛçğıöşüâîû';
const TO = 'cgiiosuaiucgiosuaiu';

const foldedColumn = (column) => `LOWER(TRANSLATE(${column}, '${FROM}', '${TO}'))`;

function likeTerm(value) {
  const folded = [...String(value).trim().normalize('NFC')].map((ch) => {
    const i = FROM.indexOf(ch);
    return i === -1 ? ch : TO[i];
  }).join('').toLowerCase();
  return `%${folded.replace(/[\\%_]/g, '\\$&')}%`;
}

module.exports = { foldedColumn, likeTerm };
