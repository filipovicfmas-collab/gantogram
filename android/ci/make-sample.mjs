// Izmišljeni gantogram za automatski test (bez stvarnih podataka).
import ExcelJS from 'exceljs';

const out = process.argv[2] || 'sample.xlsx';
const t = new Date();
const d = n => new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate() + n));

const wb = new ExcelJS.Workbook();
const g = wb.addWorksheet('Gantogram');
g.addRow(['GANTOGRAM – PRIMJER']);
g.addRow([]);
g.addRow(['ID', 'Aktivnost', 'Veza s prijavom', 'Početak', 'Kraj']);

const ws = wb.addWorksheet('Aktivnosti – detalji');
ws.addRow(['ID', 'Aktivnost', 'Kategorija', 'Veza s prijavom', 'Početak', 'Kraj', 'Status']);
const rows = [
  ['P1', 'Sastanak sa mentorom (svake 2 sedmice)', 'Praćenje i sastanci', 'Plan', d(-200), d(400)],
  ['A1', 'Pročitati pravila studija i potvrditi spisak rokova', 'Administracija', 'DODATO', d(-2), d(3)],
  ['E1', 'Nastava: seminarski rad iz predmeta 1', 'Nastava i ispiti', '1.5', d(-10), d(20)],
  ['R1', 'Pisanje rada – SLANJE U ČASOPIS – ROK', 'Publikacije', 'DODATO', d(1), d(12)],
  ['T1', 'JAVNA ODBRANA (primjer ključne tačke)', 'Tema', 'KT1', d(4), d(4)],
  ['1.1', 'Literatura: pregled oblasti', 'Istraživanje', '1.1', d(0), d(40)],
  ['O', 'Odmor / praznici', 'Odmor / praznici', 'DODATO', d(15), d(25)],
];
for (const r of rows) ws.addRow([...r, 'Planirano']);
ws.getColumn(5).numFmt = 'dd.mm.yyyy';
ws.getColumn(6).numFmt = 'dd.mm.yyyy';
await wb.xlsx.writeFile(out);
console.log('primjer:', out);
