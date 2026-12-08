// import { useInventarioStore } from '@/hooks/hookApi/useInventarioStore'
import { useTerminoStore } from '@/hooks/hookApi/useTerminoStore'
import { useForm } from '@/hooks/useForm'
import sinAvatar from '@/assets/images/sinPhoto.jpg';
import React, { useEffect, useState } from 'react'
import { Button, Col, Modal, ModalBody, Row } from 'react-bootstrap'
import Select, { components } from 'react-select'
import { NumberFormatMoney } from '@/components/CurrencyMask';
import { TabPanel, TabView } from 'primereact/tabview';
import { ImagenUploader } from '@/components/ImagenUploader';
import config from '@/config';
import { useKardexStore } from './hook/useKardexStore';
import { useInventarioStore } from './hook/useInventarioStore';
import { KardexxArticulo } from './KardexxArticulo';
import { MultiOpcionSelect } from './components/ComponentSelect';
import { compararArrays } from './helpers/compararArrays';
import { arrayEmpresaInventario } from './helpers/arrayEmpresaInventario';
import { InputSelect } from '@/components/InputText';
import { PTApi } from '@/common/api/';
const registerArticulo={
    producto: '',
    id_marca: '',
    id_lugar: 0,
    fecha_entrada: '',
    cantidad: 1,
    costo_unitario_soles: 0,
    costo_unitario_dolares: 0,
    mano_obra_dolares: 0,
    mano_obra_soles: 0,
    nivel: 0,
    costo_total_dolares: 0,
    costo_total_soles: 0,
    descripcion: '',
    id_categoria: 0,
    id_subcategoria: 0,
    modelo: '',
    id_empresa: 0,
    // CHECK ID por defecto: 1 (RAL)
    id_color_subrayado: 1,
    etiquetas_busquedas: []
}
const registerImgAvatar={
    imgAvatar_BASE64: ''
}
export const ModalInventario = ({onHide, show, data, isLoading, onShow, showToast, id_enterprice, id_zona}) => {
    // console.log(`${config.API_IMG.AVATAR_ARTICULO}${data.dataImg?.name_image}`);
    // const [imagen, setImagen] = useState(`${config.API_IMG.AVATAR_ARTICULO}${data?.dataImg?.name_image}`); // base64
	const [selectedFile, setSelectedFile] = useState(null);
    const [selectedAvatar, setselectedAvatar] = useState(null)
    const [showLoading, setshowLoading] = useState(false)
    const { obtenerArticulo, obtenerArticulos, actualizarArticulo, startRegisterArticulos, articulo } = useInventarioStore()
    const { DataGeneral:dataMarcas, obtenerParametroPorEntidadyGrupo:obtenerMarcas } = useTerminoStore()
            const { obtenerParametroPorEntidadyGrupo: obtenerCategoria, DataGeneral: dataCategoria } = useTerminoStore()
            const { obtenerParametroPorEntidadyGrupo: obtenerSubCategoria, DataGeneral: dataSubCategoria } = useTerminoStore()
    const { DataGeneral:dataEtiquetasBusqueda, obtenerParametroPorEntidadyGrupo:obtenerEtiquetasBusqueda } = useTerminoStore()
    
    // const { DataGeneral:dataLugares, obtenerParametroPorEntidadyGrupo:obtenerLugares } = useTerminoStore()
    const { obtenerZonas, dataZonas } =  useTerminoStore()
    const [idEempresa, setidEempresa] = useState(id_zona)
    const resetAvatar = ()=>{
        setSelectedFile(null)
        setselectedAvatar(null)
    }
    const { formState, 
            id_empresa,
            producto,
            id_marca,
            cantidad,
            costo_unitario_soles,
            costo_unitario_dolares,
            mano_obra_soles,
            mano_obra_dolares,
            fecha_entrada,
            descripcion,
            id_lugar,
            etiquetas_busquedas,
            modelo,
            id_categoria,
            id_subcategoria,
            onInputChange,
            onResetForm,
            onInputChangeReact,
            onInputChangeFunction,
            onInputChangeFields
        } = useForm(data?data:registerArticulo)
    const { formState: formStateAvatar, onFileChange: onRegisterFileChange, onResetForm:resetFile } = useForm(registerImgAvatar)
    // tipos de cambio para mostrar el TC de la fecha de entrada elegida
    const [dataTipoCambios, setdataTipoCambios] = useState([])
    useEffect(() => {
        if(!show) return;
        PTApi.get('/tipocambio/')
            .then(({data})=>setdataTipoCambios(data?.tipoCambios||[]))
            .catch(error=>console.log(error))
    }, [show])
    // misma regla que la tabla: TC de la fecha exacta, si no existe se usa 3.35
    const tcFechaEntrada = dataTipoCambios.find(
        (f) => new Date(f.fecha).toISOString().split('T')[0] === fecha_entrada
    )
    const tcActual = Number(tcFechaEntrada?.precio_venta) || 3.35
    // pares soles <-> dolares: al escribir uno se calcula el otro con el TC de la fecha de entrada
    const paresMoneda = {
        costo_unitario_soles: { par: 'costo_unitario_dolares', convertir: (v)=>v/tcActual },
        costo_unitario_dolares: { par: 'costo_unitario_soles', convertir: (v)=>v*tcActual },
        mano_obra_soles: { par: 'mano_obra_dolares', convertir: (v)=>v/tcActual },
        mano_obra_dolares: { par: 'mano_obra_soles', convertir: (v)=>v*tcActual },
    }
    const redondear = (v)=>Math.round(v*100)/100
    const onChangeMonto = ({target})=>{
        const { name, value } = target
        const { par, convertir } = paresMoneda[name]
        const num = Number(value)
        onInputChangeFields({
            [name]: value,
            [par]: value === '' || isNaN(num) ? '' : redondear(convertir(num)),
        })
    }
    // por defecto manda soles: si cambia el TC (fecha) o llegan los datos del articulo,
    // se recalculan los dolares desde los soles (leyendo el estado mas reciente del form)
    useEffect(() => {
        if(!show) return;
        onInputChangeFields((prev)=>({
            costo_unitario_dolares: redondear(Number(prev.costo_unitario_soles||0)/tcActual),
            mano_obra_dolares: redondear(Number(prev.mano_obra_soles||0)/tcActual),
        }))
    }, [tcActual, show, data])
    const [costo_total_s, setcosto_total_s] = useState(0)
    const [costo_total_d, setcosto_total_d] = useState(0)
        useEffect(() => {
            setcosto_total_s(Number(costo_unitario_soles*cantidad) + Number(mano_obra_soles))
        }, [costo_unitario_soles, cantidad, mano_obra_soles])
        useEffect(() => {
            setcosto_total_d(Number(costo_unitario_dolares*cantidad) + Number(mano_obra_dolares))
        }, [costo_unitario_dolares, cantidad, mano_obra_dolares])
        useEffect(() => {
            // setEtiquetasBusqueda(data?.dataEtiquetasxIdEntidadGrupo)
            if(show){
                obtenerZonas(id_zona)
                obtenerMarcas('articulo', 'marca')
                obtenerEtiquetasBusqueda('articulo', 'etiqueta_busqueda')
                obtenerCategoria('articulo', 'categoria')
                obtenerSubCategoria('articulo', 'subcategoria')
                if(!data){
                    onInputChangeFunction('id_empresa', id_enterprice)
                    // CHECK ID solo aplica al inventario 2599
                    if(id_enterprice!==2599) onInputChangeFunction('id_color_subrayado', null)
                }
            }
        }, [show])
        const submitGasto = async(e)=>{
            e.preventDefault()
            if(data){
                
                setshowLoading(true)
                await actualizarArticulo({costo_total_soles: costo_total_s, costo_total_dolares: costo_total_d,...formState}, etiquetas_busquedas, data.id, selectedAvatar, id_enterprice)
                setshowLoading(false)
                resetAvatar()
                onClickCancelModal()
                return;
            }
            setshowLoading(true)
            await startRegisterArticulos({costo_total_soles: costo_total_s, costo_total_dolares: costo_total_d,...formState}, etiquetas_busquedas, id_empresa||id_enterprice, selectedAvatar)
            resetAvatar()
            setshowLoading(false)
            // showToast(objetoToast);
            onClickCancelModal()
        }
        const ViewDataImg = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = () => {
                setSelectedFile(reader.result);
            };
            reader.readAsDataURL(file);
            setselectedAvatar(file)
        };
        const onClickCancelModal = ()=>{
            onResetForm()
            onHide()
        }
        console.log({dataEtiquetasBusqueda});
  return (
    <>
    {(showLoading)?(
        <Modal size='sm' show={showLoading}>
        <ModalBody>
        <div className='d-flex flex-column align-items-center justify-content-center text-center' style={{height: '15vh'}}>
				<span className="loader-box2"></span>
		</div>
        </ModalBody>
    </Modal> 
    ):(
        <>
            <Modal size='xl' onHide={onClickCancelModal} show={show}>
                <Modal.Header>
                    <Modal.Title>
                        {data?'ACTUALIZAR ARTICULO':'REGISTRAR ARTICULO'}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {(isLoading) ? (
                        <>
                        {isLoading && 'Cargando Datos'}
                        </>
                    ):(
                        <>
                                <form onSubmit={submitGasto}>
                                    <Row>
                                        <Col lg={4}>
                                        
                                        <div className="mb-4">
                                                <label htmlFor="imgAvatar_BASE64" className="form-label">
                                                    FOTO DEL ARTICULO
                                                </label>
                                                <ImagenUploader 
                                                name="imgAvatar_BASE64"
                                                value={`${config.API_IMG.AVATAR_ARTICULO}${data?.dataImg?.name_image}`}
                                                height='300px'
                                                onChange={(e)=>{
                                                    onRegisterFileChange(e)
                                                    ViewDataImg(e)
                                                }}
                                                />
                                            </div>
                                        </Col>
                                        <Col lg={8}>
                                            <Row>
                                                <Col lg={12}>
                                                    <div className="mb-4">
                                                        <label htmlFor="etiquetas_busquedas" className="form-label">
                                                            ETIQUETAS DE BUSQUEDA
                                                        </label>
                                                        
                                                        <MultiOpcionSelect
                                                            options={dataEtiquetasBusqueda}
                                                            onChange={(e)=>onInputChangeReact(e, 'etiquetas_busquedas')}
                                                            value={etiquetas_busquedas}
                                                            name="etiquetas_busquedas"
                                                        />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <InputSelect
                                                            label={'EMPRESA / PROYECTO'}
                                                            nameInput={'id_empresa'}
                                                            onChange={onInputChange}
                                                            options={arrayEmpresaInventario.filter(e=>e.value!==610 || e.value===Number(id_empresa))}
                                                            value={id_empresa}
                                                        />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="modelo" className="form-label">
                                                            MODELO
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="modelo"
                                                                id="modelo"
                                                                value={modelo}
                                                                onChange={onInputChange}
                                                                placeholder=""
                                                                required
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>    
                                                    <div className="mb-4">
                                                        <label htmlFor="producto" className="form-label">
                                                            ITEM
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="producto"
                                                                id="producto"
                                                                value={producto}
                                                                onChange={onInputChange}
                                                                placeholder=""
                                                                required
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="marca" className="form-label">
                                                            MARCA
                                                        </label>
                                                        <Select
                                                            onChange={(e) => onInputChangeReact(e, 'id_marca')}
                                                            name="id_marca"
                                                            placeholder={'Seleccionar la marca'}
                                                            className="react-select"
                                                            classNamePrefix="react-select"
                                                            options={dataMarcas}
                                                            value={dataMarcas.find(
                                                                (option) => option.value === id_marca
                                                            )||0}
                                                            required
                                                        />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="categoria" className="form-label">
                                                            CATEGORIA
                                                        </label>
                                                        <Select
                                                            onChange={(e) => onInputChangeReact(e, 'id_categoria')}
                                                            name="id_categoria"
                                                            placeholder={'Seleccionar la Categoria'}
                                                            className="react-select"
                                                            classNamePrefix="react-select"
                                                            options={dataCategoria}
                                                            value={dataCategoria.find(
                                                                (option) => option.value === id_categoria
                                                            )||0}
                                                        />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="categoria" className="form-label">
                                                            SUBCATEGORIA
                                                        </label>
                                                        <Select
                                                            onChange={(e) => onInputChangeReact(e, 'id_subcategoria')}
                                                            name="id_subcategoria"
                                                            placeholder={'Seleccionar la subcategoria'}
                                                            className="react-select"
                                                            classNamePrefix="react-select"
                                                            options={dataSubCategoria}
                                                            value={dataSubCategoria.find(
                                                                (option) => option.value === id_subcategoria
                                                            )||0}
                                                        />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="marca" className="form-label">
                                                            UBICACION
                                                        </label>
                                                        <Select
                                                            onChange={(e) => onInputChangeReact(e, 'id_lugar')}
                                                            name="id_lugar"
                                                            placeholder={'Seleccionar el lugar'}
                                                            className="react-select"
                                                            classNamePrefix="react-select"
                                                            options={dataZonas}
                                                            value={dataZonas.find(
                                                                (option) => option.value === id_lugar
                                                            )||0}
                                                        />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="fecha_entrada" className="form-label">
                                                            FECHA DE ENTRADA
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="fecha_entrada"
                                                                id="fecha_entrada"
                                                                value={fecha_entrada}
                                                                type='date'
                                                                onChange={onInputChange}
                                                                placeholder=""
                                                                required
                                                            />
                                                        {fecha_entrada && (
                                                            <div
                                                                className="mt-2 px-2 py-1 rounded fw-bold"
                                                                style={{backgroundColor: '#28a745', color: '#fff', display: 'inline-block'}}
                                                            >
                                                                TC: {tcFechaEntrada ? tcFechaEntrada.precio_venta : '3.35 (por defecto)'}
                                                            </div>
                                                        )}
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="cantidad" className="form-label">
                                                            CANTIDAD
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="cantidad"
                                                                id="cantidad"
                                                                value={cantidad}
                                                                onChange={onInputChange}
                                                                placeholder=""
                                                                required
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="costo_unitario_soles" className="form-label">
                                                            COSTO UNITARIO SOLES
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="costo_unitario_soles"
                                                                id="costo_unitario_soles"
                                                                value={costo_unitario_soles}
                                                                onChange={onChangeMonto}
                                                                placeholder=""
                                                                required
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="costo_unitario_dolares" className="form-label">
                                                            COSTO UNITARIO DOLARES
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="costo_unitario_dolares"
                                                                id="costo_unitario_dolares"
                                                                value={costo_unitario_dolares}
                                                                onChange={onChangeMonto}
                                                                required
                                                                placeholder=""
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="mano_obra_soles" className="form-label">
                                                            COSTO MANO OBRA SOLES
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="mano_obra_soles"
                                                                id="mano_obra_soles"
                                                                value={mano_obra_soles}
                                                                onChange={onChangeMonto}
                                                                required
                                                                placeholder=""
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={4}>
                                                    <div className="mb-4">
                                                        <label htmlFor="mano_obra_dolares" className="form-label">
                                                            COSTO MANO OBRA DOLARES
                                                        </label>
                                                        <input
                                                                className="form-control"
                                                                name="mano_obra_dolares"
                                                                id="mano_obra_dolares"
                                                                value={mano_obra_dolares}
                                                                onChange={onChangeMonto}
                                                                placeholder=""
                                                                required
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={12}>
                                                    <div className="mb-4">
                                                        <label htmlFor="descripcion" className="form-label">
                                                            DESCRIPCION
                                                        </label>
                                                        <textarea
                                                                className="form-control"
                                                                name="descripcion"
                                                                id="descripcion"
                                                                value={descripcion}
                                                                onChange={onInputChange}
                                                                placeholder=""
                                                                required
                                                            />
                                                    </div>
                                                </Col>
                                                <Col lg={12}>
                                                    <div>
                                                        COSTO TOTAL EN SOLES: <NumberFormatMoney amount={costo_total_s}/>
                                                    </div>
                                                    <div>
                                                        COSTO TOTAL EN DOLARES: <NumberFormatMoney amount={costo_total_d}/>
                                                    </div>
                                                </Col>
                                                <Col>
                                                    <Button className='mx-2' type='submit'>Guardar</Button>
                                                    <a className='mx-2' style={{cursor: 'pointer', color: 'red'}} onClick={onClickCancelModal}>Cancelar</a>
                                                </Col>
                                            </Row>
                                        </Col>
                                    </Row>
                                </form>
                        </>
                    )
                    }
                </Modal.Body>
            </Modal>
        </>
    ) 

    }
    </>
  )
}

