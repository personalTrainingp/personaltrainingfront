import React, { useEffect, useState } from 'react'
import { generarMesYanio } from './helpers/generarMesYanio'
import { useFlujoCaja } from './hook/useFlujoCajaStore'
import { DataTablePrincipal } from './DataTables/DataTablePrincipal'
import { ModalTableItems } from './view/ModalTableItems'
import { ViewResumenTotal } from './ViewResumenTotal'
import { useDispatch, useSelector } from 'react-redux'
import { onToggleModoEditarMontos } from '@/store/dataImaginaria/imaginariaSlice'
import { exportarFlujoCajaExcel } from './helpers/exportarFlujoCajaExcel'

const NOMBRE_EMPRESA_EXCEL = { 598: 'CHANGE', 599: 'REDUCTO', 601: 'CIRCUS', 800: 'RAL' }
const COLOR_EMPRESA_EXCEL = { 598: 'FFC00000', 599: 'FF2E7D32', 601: 'FF5B2C83', 800: 'FF1F3864' }

// Grupos "BOLSA" en la BD. Por defecto los ids que usa CHANGE (153 gasto, 121
// ingreso); las demás empresas pasan los suyos por prop si en su plan de
// cuentas esos grupos tienen otro id (ver también ViewResumenTotal.jsx, que
// usa las mismas props para excluir BOLSA de "RESULTADO ANUAL").
export const ViewTablesFlujoCaja = ({arrayFecha=[], link, anio, id_empresa, classNameEmpresa, bgPastel, textEmpresa, idGrupoGastoBolsa = 153, idGrupoIngresoBolsa = 121, nombreEmpresa = 'CHANGE'}) => {
    const { obtenerEgresosxFecha, dataGastosxFecha, obtenerIngresosxFecha, dataIngresosxFecha } = useFlujoCaja()
    const [data, setdata] = useState({isOpen: false, items: [], itemsAcumulados: {}, anio: 2024, mes: 9, header: '', isShowConceptos: false})
    const [dataIngresos, setdataIngresos] = useState({isOpen: false, items: [], header: '', isShowConceptos: false})
    // "Editar montos": cambia montos solo en la vista (localStorage de esta PC, no la BD)
    const dispatch = useDispatch()
    const { modoEditarMontos, montosEditados } = useSelector((state)=>state.IMAGINARIA_FLUJO_CAJA)
    const [exportando, setexportando] = useState(false)
    useEffect(() => {
    const obtenerDatos = async () => {
        await Promise.all([
            obtenerIngresosxFecha(id_empresa, arrayFecha),
            obtenerEgresosxFecha(id_empresa, arrayFecha)
        ])
    }
        obtenerDatos()
    }, [])
    
    const onOpenModalTableItems = (data, itemsAcumulados, mes, anio, isShowConceptos=false)=>{
        setdata({isOpen: true, items: data, itemsAcumulados, mes, anio, header: '', isShowConceptos})
    }
    const onCloseModalTableItems = ()=>{
        setdata({isOpen: false, items: [], itemsAcumulados: {}, anio: 2024, mes: 9, header: '', isShowConceptos: false})
    }
    const onOpenModalTableItemsIngresos = (data)=>{
        setdataIngresos({isOpen: true, items: data, header: ''})
    }
    // Mismos grupos que se muestran en las tablas de abajo
    const gruposIngresos = [...(dataIngresosxFecha.flujoxGrupo ?? [])]
        .sort((a, b)=>a.orden-b.orden)
        .filter(f=>f.gastos?.length!==0)
        .filter((f)=>f.id!==idGrupoIngresoBolsa && f.id!==46)
    const gruposEgresos = [...(dataGastosxFecha.flujoxGrupo ?? [])]
        .sort((a, b)=>a.orden-b.orden)
        .filter(f=>f.gastos?.length!==0)
        .filter((f)=>f.grupo!=='PRESTAMOS A TERCEROS'&& f.id!==97 && f.id!==110&& f.id!==idGrupoGastoBolsa&& f.id!==103 && f.id!==150)
    const gruposOtros = [...(dataGastosxFecha.flujoxGrupo ?? [])]
        .sort((a, b)=>a.orden-b.orden)
        .filter(f=>f.gastos?.length!==0)
        .filter((f)=>f.id==97 || f.id==110 || f.id==103)
    const onExportarExcel = async ()=>{
        setexportando(true)
        try {
            await exportarFlujoCajaExcel({
                gruposIngresos,
                gruposEgresos,
                gruposOtros,
                fechas: generarMesYanio(new Date(arrayFecha[0]), new Date(arrayFecha[1])),
                anio,
                id_empresa,
                nombreEmpresa: NOMBRE_EMPRESA_EXCEL[id_empresa] ?? nombreEmpresa,
                colorEmpresa: COLOR_EMPRESA_EXCEL[id_empresa],
                montosEditados,
            })
        } catch (error) {
            console.error('Error al exportar flujo de caja a Excel', error)
        } finally {
            setexportando(false)
        }
    }
  return (
    <div>
        <div className='d-flex align-items-center gap-3 m-2'>
            <button
                type='button'
                className='btn btn-success'
                onClick={onExportarExcel}
                disabled={exportando || (gruposIngresos.length===0 && gruposEgresos.length===0)}
            >
                <i className='pi pi-file-excel me-2'></i>
                {exportando ? 'Exportando...' : `Exportar Excel ${anio}`}
            </button>
            <button
                type='button'
                className={`btn ${modoEditarMontos ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={()=>dispatch(onToggleModoEditarMontos())}
                title='Los montos cambiados se guardan solo en esta PC, no en la base de datos'
            >
                <i className='pi pi-pencil me-2'></i>
                {modoEditarMontos ? 'Terminar de editar montos' : 'Editar montos'}
            </button>
            {
                modoEditarMontos && (
                    <span className='fs-4'>Ya se puede editar los montos con un doble click</span>
                )
            }
        </div>
        <div style={{fontSize: '70px'}} className='text-black text-center'>INGRESOS</div>
        <div className="tab-scroll-container">
            {
                dataIngresosxFecha.flujoxGrupo
                .sort((a, b)=>a.orden-b.orden)
                ?.filter(f=>f.gastos?.length!==0)
                .filter((f)=>f.id!==idGrupoIngresoBolsa && f.id!==46)
                ?.map((data, i, arr)=>{
                    return (
                        <DataTablePrincipal 
                            index={i+1}
                            id_empresa={id_empresa}
                            onOpenModalTableItems={onOpenModalTableItems}
                            key={`${data.grupo}`} 
                            bgPastel={bgPastel} 
                            bgTotal={classNameEmpresa} 
                            itemsxDias={data?.itemsxDia}  
                            nombreGrupo={`${data.param_label}`} 
                            conceptos={data.parametro_grupo_gasto} 
                            sumaTotal={data.itemsxDia.reduce((total, item)=>total+item.monto, 0)}
                            data={arr} 
                            anio={anio}
                            cat={'ingresos'}
                            fechas={generarMesYanio( new Date(arrayFecha[0]), new Date(arrayFecha[1]) )}/>
                    )
                })
            }
        </div> 
            <div style={{fontSize: '70px'}} className='text-black text-center'>EGRESOS</div>
        <div className='tab-scroll-container'>
            {
                dataGastosxFecha.flujoxGrupo
                .sort((a, b)=>a.orden-b.orden)
                .filter(f=>f.gastos?.length!==0)
                .filter((f)=>f.grupo!=='PRESTAMOS A TERCEROS'&& f.id!==97 && f.id!==110&& f.id!==idGrupoGastoBolsa&& f.id!==103 && f.id!==150)
                ?.map((data,i, arr)=>{
                    return (
                        <DataTablePrincipal 
                            index={i+1}
                            id_empresa={id_empresa}
                            onOpenModalTableItems={onOpenModalTableItems}
                            key={` ${data.grupo}`}
                            bgPastel={bgPastel}
                            bgTotal={classNameEmpresa}
                            itemsxDias={data?.itemsxDia}
                            nombreGrupo={`${data.param_label}`}
                            conceptos={data.parametro_grupo_gasto}
                            sumaTotal={data.itemsxDia.reduce((total, item)=>total+item.monto, 0)}
                            data={arr}
                            anio={anio}
                            cat={'egresos'}
                            fechas={generarMesYanio(new Date(arrayFecha[0]), new Date(arrayFecha[1]))}
                            />
                    )
                })
            }
        </div>
        <div className='tab-scroll-container'>
            <ViewResumenTotal
                onOpenModalTableItems={onOpenModalTableItems}
                bgPastel={bgPastel}
                bgTotal={classNameEmpresa}
                id_enterprice={id_empresa}
                idGrupoGastoBolsa={idGrupoGastoBolsa}
                idGrupoIngresoBolsa={idGrupoIngresoBolsa}
                nombreEmpresa={nombreEmpresa}
                anio={[arrayFecha[0], arrayFecha[1]]}
                fechas={generarMesYanio(new Date(arrayFecha[0]), new Date(arrayFecha[1]))} />
        </div>
            <div style={{fontSize: '10px'}} className='text-black text-center'>EGRESOS</div>
        <div className='tab-scroll-container'>
            {
                dataGastosxFecha.flujoxGrupo
                .sort((a, b)=>a.orden-b.orden)
                .filter(f=>f.gastos?.length!==0)
                .filter((f)=>f.id==97 || f.id==110 || f.id==103)
                ?.map((data,i, arr)=>{
                    return (
                        <DataTablePrincipal 
                            index={i+1}
                            id_empresa={id_empresa}
                            onOpenModalTableItems={onOpenModalTableItems}
                            key={`${data.grupo}`}
                            bgPastel={bgPastel}
                            bgTotal={classNameEmpresa}
                            itemsxDias={data?.itemsxDia}
                            data={arr}
                            nombreGrupo={`${data.param_label}`}
                            conceptos={data.parametro_grupo_gasto}
                            anio={anio}
                            fechas={generarMesYanio(new Date(arrayFecha[0]), new Date(arrayFecha[1]))}
                            />
                    )
                })
            }
        </div>
        <ModalTableItems 
                link={link}
                bgHeader={classNameEmpresa}
                textEmpresa={textEmpresa}
                isShowConceptos = {data.isShowConceptos}
                itemsAcumulados={data.itemsAcumulados}
                mes={data.mes}
                anio={data.anio}
            show={data.isOpen} onHide={onCloseModalTableItems} items={data.items} id_empresa={id_empresa}/>
    </div>
  )
}
