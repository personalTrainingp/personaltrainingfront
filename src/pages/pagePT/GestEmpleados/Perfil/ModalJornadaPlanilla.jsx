import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog'
import React, { useEffect, useState } from 'react'
import { Col, Row, Table } from 'react-bootstrap';
import { TabPanel, TabView } from 'primereact/tabview';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { usePlanillaStore } from './usePlanillaStore';
import { MESES } from '../../reportes/resumenEjecutivo/hooks/useResumenUtils';
dayjs.extend(utc);

// Columnas de tb_jornada_semanas: <DIA>_ENTRADA / <DIA>_SALIDA ("HH:mm"; "00:00" = no trabaja)
const dias = [
  {key: 'LUNES', label: 'LUNES'},
  {key: 'MARTES', label: 'MARTES'},
  {key: 'MIERCOLES', label: 'MIÉRCOLES'},
  {key: 'JUEVES', label: 'JUEVES'},
  {key: 'VIERNES', label: 'VIERNES'},
  {key: 'SABADO', label: 'SÁBADO'},
  {key: 'DOMINGO', label: 'DOMINGO'},
]
const HORA_DESCANSO = '00:00'
// Máximo de semanas alternadas (el backend acepta el mismo máximo)
const MAX_SEMANAS = 8
const semanaVacia = ()=>Object.fromEntries(dias.map(d=>[d.key, {trabaja: false, entrada: '', salida: ''}]))
const copiarSemana = (semana)=>Object.fromEntries(dias.map(d=>[d.key, {...semana[d.key]}]))
const semanaDesdeJornada = (jornada)=>Object.fromEntries(dias.map(d=>{
  const entrada = jornada[`${d.key}_ENTRADA`]
  const salida = jornada[`${d.key}_SALIDA`]
  const trabaja = !!entrada && entrada!==HORA_DESCANSO
  return [d.key, {trabaja, entrada: trabaja?entrada:'', salida: trabaja?salida:''}]
}))

const lunesDe = (fecha)=>fecha.subtract((fecha.day() + 6) % 7, 'day')
const fechaUTC = (fecha)=>dayjs.utc(dayjs(fecha).format('YYYY-MM-DD'))
const DIAS_CORTOS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']
const COLOR_TRABAJA = '#28a745'
const COLOR_NO_TRABAJA = '#dc3545'
const COLOR_FUERA_CONTRATO = '#e9ecef'

// Calendario de un mes, de lunes a domingo. Las semanas se cuentan como el reporte de asistencia:
// la semana 1 es la de fecha_desde y luego se repiten en ciclo (con 3 alternadas: 1, 2, 3, 1, 2, 3...).
// Los días antes de fecha_desde no son del contrato.
const semanasDelMes = (mes, inicio, totalSemanas)=>{
  const lunesInicio = lunesDe(inicio)
  const ultimoLunes = lunesDe(mes.endOf('month'))
  const filas = []
  for (let lunes = lunesDe(mes); !lunes.isAfter(ultimoLunes); lunes = lunes.add(1, 'week')) {
    const indice = lunes.diff(lunesInicio, 'week')
    filas.push({
      semana: indice >= 0 ? (indice % totalSemanas) + 1 : null,
      dias: dias.map((d, j)=>{
        const fecha = lunes.add(j, 'day')
        return {key: d.key, fecha, delMes: fecha.month() === mes.month(), delContrato: !fecha.isBefore(inicio)}
      }),
    })
  }
  return filas
}

const CalendarioTrabajo = ({fechaDesde, semanas})=>{
  const inicio = fechaDesde ? fechaUTC(dayjs.utc(fechaDesde).format('YYYY-MM-DD')) : null
  // empieza en el mes actual, o en el de inicio si el contrato aún no empieza
  const [mes, setmes] = useState(()=>{
    const mesActual = fechaUTC(dayjs()).startOf('month')
    return inicio && inicio.isAfter(mesActual) ? inicio.startOf('month') : mesActual
  })
  if(!inicio) return <p className='text-muted'>El contrato no tiene fecha de inicio.</p>
  const hoy = dayjs().format('YYYY-MM-DD')
  const celda = {flex: 1, minHeight: '70px', borderRadius: '6px', padding: '4px 6px'}
  return (
    <div>
      <div className='d-flex align-items-center justify-content-between mb-2'>
        <Button type='button' icon='pi pi-chevron-left' className='p-button-text' onClick={()=>setmes(m=>m.subtract(1, 'month'))}/>
        <h4 className='m-0'>{MESES[mes.month()].toUpperCase()} {mes.year()}</h4>
        <Button type='button' icon='pi pi-chevron-right' className='p-button-text' onClick={()=>setmes(m=>m.add(1, 'month'))}/>
      </div>
      <div className='d-flex gap-1 mb-1'>
        <div style={{width: '70px'}}></div>
        {DIAS_CORTOS.map(d=><div key={d} className='fw-bold text-center' style={{flex: 1}}>{d}</div>)}
      </div>
      {semanasDelMes(mes, inicio, semanas.length).map(fila=>(
        <div key={fila.dias[0].fecha.format('YYYY-MM-DD')} className='d-flex gap-1 mb-1'>
          <div className='fw-bold d-flex align-items-center' style={{width: '70px', fontSize: '12px'}}>
            {fila.semana && semanas.length > 1 ? `SEMANA ${fila.semana}` : ''}
          </div>
          {fila.dias.map(dia=>{
            const {trabaja, entrada, salida} = semanas[(fila.semana ?? 1) - 1][dia.key]
            const fondo = !dia.delContrato ? COLOR_FUERA_CONTRATO : trabaja ? COLOR_TRABAJA : COLOR_NO_TRABAJA
            const esHoy = dia.fecha.format('YYYY-MM-DD') === hoy
            return (
              <div
                key={dia.key}
                style={{
                  ...celda,
                  background: fondo,
                  color: dia.delContrato ? '#fff' : '#6c757d',
                  opacity: dia.delMes ? 1 : 0.35,
                  outline: esHoy ? '3px solid #212529' : 'none',
                }}
                >
                <div className='fw-bold'>{dia.fecha.date()}</div>
                {dia.delContrato && trabaja && <div style={{fontSize: '12px'}}>{entrada || '--:--'} - {salida || '--:--'}</div>}
              </div>
            )
          })}
        </div>
      ))}
      <div className='d-flex gap-3 mt-2'>
        <span><span className='d-inline-block me-1' style={{width: 14, height: 14, borderRadius: 3, background: COLOR_TRABAJA}}></span>TRABAJA</span>
        <span><span className='d-inline-block me-1' style={{width: 14, height: 14, borderRadius: 3, background: COLOR_NO_TRABAJA}}></span>NO TRABAJA</span>
      </div>
    </div>
  )
}

const TablaSemana = ({semana, onChangeDia})=>(
  <Table className="table-centered mb-3" responsive>
      <thead className="bg-primary">
          <tr>
              <th className='text-white p-1'>DIA</th>
              <th className='text-white p-1'>TRABAJA</th>
              <th className='text-white p-1'>ENTRADA</th>
              <th className='text-white p-1'>SALIDA</th>
          </tr>
      </thead>
      <tbody>
          {dias.map(d=>{
            const {trabaja, entrada, salida} = semana[d.key]
            return (
              <tr key={d.key}>
                <th>{d.label}</th>
                <td>
                  <input type='checkbox' className='form-check-input' checked={trabaja} onChange={(e)=>onChangeDia(d.key, 'trabaja', e.target.checked)}/>
                </td>
                <td>
                  <input type='time' className='form-control' value={entrada} disabled={!trabaja} onChange={(e)=>onChangeDia(d.key, 'entrada', e.target.value)}/>
                </td>
                <td>
                  <input type='time' className='form-control' value={salida} disabled={!trabaja} onChange={(e)=>onChangeDia(d.key, 'salida', e.target.value)}/>
                </td>
              </tr>
            )
          })}
      </tbody>
  </Table>
)

// Horario del contrato: una semana que se repite, o varias que se alternan en ciclo
export const ModalJornadaPlanilla = ({show, onHide, id_planilla}) => {
    const { obtenerJornadaxPlanilla, actualizarJornadaxPlanilla } = usePlanillaStore()
    // una tabla por semana alternada; por defecto 1
    const [semanas, setsemanas] = useState([semanaVacia()])
    // texto del input, para poder borrarlo mientras se escribe
    const [cantidadTexto, setcantidadTexto] = useState('1')
    const alternadas = semanas.length > 1
    const [fechaDesde, setfechaDesde] = useState(null)
    const [msgError, setmsgError] = useState('')
    const [isSaving, setisSaving] = useState(false)
    const [tabActivo, settabActivo] = useState(0)

    useEffect(() => {
      if(!show || !id_planilla) return;
      setsemanas([semanaVacia()])
      setcantidadTexto('1')
      setfechaDesde(null)
      settabActivo(0)
      obtenerJornadaxPlanilla(id_planilla).then(data=>{
        if(!data) return;
        setfechaDesde(data.fecha_desde)
        const guardadas = data.semanas || []
        setsemanas(guardadas.length ? guardadas.map(semanaDesdeJornada) : [semanaVacia()])
        setcantidadTexto(String(guardadas.length || 1))
      })
    }, [show, id_planilla])

    const onChangeDia = (indice)=>(key, campo, valor)=>{
      setsemanas(prev=>prev.map((s, i)=>i===indice ? {...s, [key]: {...s[key], [campo]: valor}} : s))
    }
    // Al subir la cantidad, cada semana nueva copia el horario de la anterior; al bajarla se quitan las últimas
    const onChangeCantidad = (texto)=>{
      setcantidadTexto(texto)
      const cantidad = Number(texto)
      if(!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_SEMANAS) return;
      setsemanas(prev=>{
        if(cantidad <= prev.length) return prev.slice(0, cantidad)
        const nuevas = [...prev]
        while (nuevas.length < cantidad) nuevas.push(copiarSemana(nuevas[nuevas.length - 1]))
        return nuevas
      })
    }
    const onClickModalClose = ()=>{
      onHide()
      setmsgError('')
    }
    const onClickGuardar = async()=>{
      const body = []
      for (const [i, semana] of semanas.entries()) {
        const horario = {}
        const nombreSemana = alternadas ? ` (semana ${i + 1})` : ''
        for (const d of dias) {
          const {trabaja, entrada, salida} = semana[d.key]
          if(trabaja && (!entrada || !salida)){
            return setmsgError(`Ingresa la hora de entrada y salida del ${d.label}${nombreSemana}`)
          }
          if(trabaja && entrada>=salida){
            return setmsgError(`La hora de entrada del ${d.label}${nombreSemana} debe ser menor a la de salida`)
          }
          horario[`${d.key}_ENTRADA`] = trabaja?entrada:HORA_DESCANSO
          horario[`${d.key}_SALIDA`] = trabaja?salida:HORA_DESCANSO
        }
        body.push(horario)
      }
      setisSaving(true)
      const ok = await actualizarJornadaxPlanilla(id_planilla, body)
      setisSaving(false)
      if(ok){
        onClickModalClose()
      }
    }

    return (
      <Dialog
          visible={show}
          onHide={onClickModalClose}
          position='top'
          style={{width: '75rem'}}
          header={`EDITAR JORNADA - PLANILLA ${id_planilla}`}
          >
            <TabView activeIndex={tabActivo} onTabChange={(e)=>settabActivo(e.index)}>
              <TabPanel header='EDITAR SEMANAS'>
                <div className='d-flex align-items-center gap-2 mb-3'>
                  <label className='fw-bold' htmlFor='semanasAlternadas'>SEMANAS ALTERNADAS</label>
                  <input
                    type='number'
                    className='form-control'
                    id='semanasAlternadas'
                    style={{width: '6rem'}}
                    min={1}
                    max={MAX_SEMANAS}
                    value={cantidadTexto}
                    onChange={(e)=>onChangeCantidad(e.target.value)}
                    onBlur={()=>setcantidadTexto(String(semanas.length))}
                  />
                </div>
                <Row>
                  {semanas.map((semana, i)=>(
                    <Col xl={6} key={i}>
                      {alternadas && <h5>SEMANA {i + 1}</h5>}
                      <TablaSemana semana={semana} onChangeDia={onChangeDia(i)}/>
                    </Col>
                  ))}
                </Row>
              </TabPanel>
              <TabPanel header='CALENDARIO DE TRABAJO'>
                <CalendarioTrabajo fechaDesde={fechaDesde} semanas={semanas}/>
              </TabPanel>
            </TabView>
            {msgError && <p className='text-danger fw-bold'>{msgError}</p>}
            <Button type='button' label='Guardar jornada' className='p-button-primary' loading={isSaving} onClick={onClickGuardar} />
            <Button type='button' label='Cancelar' className='p-button-text' onClick={onClickModalClose} />
      </Dialog>
    )
}
