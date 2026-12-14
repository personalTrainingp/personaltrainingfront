import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import dayjs from 'dayjs';
import { obtenerAnioMesDiaActualPeru } from './fechaPeru';

const FORMATO_MONEDA = '#,##0.00;[Red]-#,##0.00';
const BORDE = { style: 'thin', color: { argb: 'FFBFBFBF' } };

// Exporta a Excel el flujo de caja de un año, con los mismos grupos/conceptos que se ven en la
// pestaña del año (ViewTablesFlujoCaja) y la misma regla de TOTAL ANUAL / PROMEDIO de
// DataTablePrincipal: solo cuentan los meses ya terminados (hora Perú).
// Los montos cambiados con "Editar montos" (montosEditados) también se aplican.
export const exportarFlujoCajaExcel = async ({
	gruposIngresos = [],
	gruposEgresos = [],
	gruposOtros = [],
	fechas = [],
	anio,
	id_empresa,
	nombreEmpresa = '',
	montosEditados = {},
	colorEmpresa = 'FF1F3864',
}) => {
	const { anioActual, mesActual } = obtenerAnioMesDiaActualPeru();
	const esMesContabilizado = (mes) => anio < anioActual || (anio === anioActual && mes < mesActual);

	const workbook = new ExcelJS.Workbook();
	const ws = workbook.addWorksheet(`FLUJO ${anio}`, {
		views: [{ state: 'frozen', xSplit: 1, ySplit: 0 }],
	});

	const totalColumnas = 1 + fechas.length * 2 + 4;
	ws.getColumn(1).width = 45;
	for (let c = 2; c <= totalColumnas; c++) ws.getColumn(c).width = 14;

	const estiloTitulo = (row, color = colorEmpresa) => {
		row.eachCell({ includeEmpty: true }, (cell) => {
			cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
			cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
			cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
			cell.border = { top: BORDE, left: BORDE, bottom: BORDE, right: BORDE };
		});
	};
	const estiloFila = (row, { bold = false, fill } = {}) => {
		row.eachCell({ includeEmpty: true }, (cell, col) => {
			cell.border = { top: BORDE, left: BORDE, bottom: BORDE, right: BORDE };
			if (bold) cell.font = { bold: true };
			if (fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
			if (col > 1 && typeof cell.value === 'number') cell.numFmt = FORMATO_MONEDA;
		});
	};
	const filaSeccion = (texto) => {
		const row = ws.addRow([texto]);
		ws.mergeCells(row.number, 1, row.number, totalColumnas);
		row.height = 28;
		row.getCell(1).font = { bold: true, size: 16 };
		row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
		ws.addRow([]);
	};

	// Título
	const titulo = ws.addRow([`FLUJO DE CAJA ${nombreEmpresa} ${anio}`]);
	ws.mergeCells(titulo.number, 1, titulo.number, totalColumnas);
	titulo.getCell(1).font = { bold: true, size: 18 };
	titulo.getCell(1).alignment = { horizontal: 'center' };
	const sub = ws.addRow([`Exportado el ${dayjs().format('DD/MM/YYYY HH:mm')}. TOTAL ANUAL y PROMEDIO consideran solo meses terminados.`]);
	ws.mergeCells(sub.number, 1, sub.number, totalColumnas);
	sub.getCell(1).font = { italic: true, size: 9 };
	ws.addRow([]);

	const claveMonto = (cat, nombreGrupo, idConcepto, mes) =>
		`${id_empresa}|${anio}|${cat || 'otros'}|${nombreGrupo}|${idConcepto}|${mes}`;

	// Totales por mes de cada sección, para el resumen final
	const totalesSeccion = {};

	const agregarGrupo = (grupo, index, cat) => {
		const nombreGrupo = `${grupo.param_label}`;
		const conceptos = (grupo.parametro_grupo_gasto ?? [])
			.map((c) => ({
				...c,
				itemsxDia: (c.itemsxDia ?? []).map((m) => {
					const editado = montosEditados[claveMonto(cat, nombreGrupo, c.id, m.mes)];
					return editado === undefined ? m : { ...m, monto: editado };
				}),
			}))
			.sort((a, b) => a.orden - b.orden)
			.filter((c) => c.monto_proyectado !== 0 || c.monto !== 0);

		const header = ws.addRow([
			`${index}. ${nombreGrupo}`,
			...fechas.flatMap((f) => [dayjs(`${f.anio}-${f.mes}-1`, 'YYYY-M-D').format('MMM').toUpperCase(), 'MOV.']),
			'TOTAL ANUAL',
			'MOV. ANUAL',
			'% PART. ANUAL',
			'PROMEDIO MENSUAL',
		]);
		estiloTitulo(header);
		header.getCell(1).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };

		const itemsContabilizados = conceptos.flatMap((c) => c.itemsxDia).filter((m) => esMesContabilizado(m.mes));
		const sumaMontoTotal = itemsContabilizados.reduce((t, m) => t + (m.monto ?? 0), 0);
		const sumaLenTotal = itemsContabilizados.reduce((t, m) => t + (m.len ?? 0), 0);
		const mesesContabilizadosTabla = new Set(itemsContabilizados.map((m) => m.mes)).size;

		conceptos.forEach((c, i) => {
			const porMes = (mes) => c.itemsxDia.find((m) => m.mes === mes);
			const contabilizados = c.itemsxDia.filter((m) => esMesContabilizado(m.mes));
			const totalAnual = contabilizados.reduce((t, m) => t + (m.monto ?? 0), 0);
			const totalLen = contabilizados.reduce((t, m) => t + (m.len ?? 0), 0);
			const mesesConMov = contabilizados.filter((m) => m.monto !== 0).length;
			const row = ws.addRow([
				`${i + 1}. ${c.nombre_gasto}`,
				...fechas.flatMap((f) => [porMes(f.mes)?.monto ?? 0, porMes(f.mes)?.len ?? 0]),
				totalAnual,
				totalLen,
				sumaMontoTotal ? totalAnual / sumaMontoTotal : 0,
				mesesConMov ? totalAnual / mesesConMov : 0,
			]);
			estiloFila(row);
			fechas.forEach((_, k) => (row.getCell(3 + k * 2).numFmt = '0'));
			row.getCell(totalColumnas - 2).numFmt = '0';
			row.getCell(totalColumnas - 1).numFmt = '0.00%';
		});

		const totalesMes = fechas.map((f) =>
			conceptos.flatMap((c) => c.itemsxDia).filter((m) => m.mes === f.mes).reduce((t, m) => t + (m.monto ?? 0), 0)
		);
		const lenMes = fechas.map((f) =>
			conceptos.flatMap((c) => c.itemsxDia).filter((m) => m.mes === f.mes).reduce((t, m) => t + (m.len ?? 0), 0)
		);
		const rowTotal = ws.addRow([
			'TOTAL',
			...fechas.flatMap((_, k) => [totalesMes[k], lenMes[k]]),
			sumaMontoTotal,
			sumaLenTotal,
			1,
			mesesContabilizadosTabla ? sumaMontoTotal / mesesContabilizadosTabla : 0,
		]);
		estiloFila(rowTotal, { bold: true, fill: 'FFE7E6E6' });
		fechas.forEach((_, k) => (rowTotal.getCell(3 + k * 2).numFmt = '0'));
		rowTotal.getCell(totalColumnas - 2).numFmt = '0';
		rowTotal.getCell(totalColumnas - 1).numFmt = '0.00%';
		ws.addRow([]);

		if (!totalesSeccion[cat]) totalesSeccion[cat] = fechas.map(() => 0);
		totalesMes.forEach((t, k) => (totalesSeccion[cat][k] += t));
	};

	filaSeccion('INGRESOS');
	gruposIngresos.forEach((g, i) => agregarGrupo(g, i + 1, 'ingresos'));

	filaSeccion('EGRESOS');
	gruposEgresos.forEach((g, i) => agregarGrupo(g, i + 1, 'egresos'));

	// Resumen: suma de los grupos exportados arriba
	filaSeccion('RESUMEN');
	const headerResumen = ws.addRow([
		'CONCEPTO',
		...fechas.map((f) => dayjs(`${f.anio}-${f.mes}-1`, 'YYYY-M-D').format('MMM').toUpperCase()),
		'TOTAL ANUAL',
	]);
	estiloTitulo(headerResumen);
	const ingresos = totalesSeccion.ingresos ?? fechas.map(() => 0);
	const egresos = totalesSeccion.egresos ?? fechas.map(() => 0);
	const utilidad = fechas.map((_, k) => ingresos[k] - egresos[k]);
	const totalContabilizado = (arr) => fechas.reduce((t, f, k) => t + (esMesContabilizado(f.mes) ? arr[k] : 0), 0);
	[
		['INGRESOS', ingresos],
		['EGRESOS', egresos],
		['UTILIDAD / PERDIDA', utilidad],
	].forEach(([label, arr], i) => {
		const row = ws.addRow([label, ...arr, totalContabilizado(arr)]);
		estiloFila(row, { bold: i === 2, fill: i === 2 ? 'FFE7E6E6' : undefined });
	});
	ws.addRow([]);

	if (gruposOtros.length) {
		filaSeccion('OTROS EGRESOS');
		gruposOtros.forEach((g, i) => agregarGrupo(g, i + 1, ''));
	}

	const buffer = await workbook.xlsx.writeBuffer();
	const blob = new Blob([buffer], {
		type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	});
	saveAs(blob, `FLUJO_CAJA_${nombreEmpresa}_${anio}.xlsx`.replace(/\s+/g, '_'));
};
