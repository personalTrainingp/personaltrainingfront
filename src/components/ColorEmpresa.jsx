import { TabPanel, TabView } from 'primereact/tabview'
import { Dropdown } from 'primereact/dropdown'
import React, { useState, useEffect } from 'react'
import logoChange from '@/assets/images/LOGO_EMPRESA/CHANGE.png'
import logoCircus from '@/assets/images/LOGO_EMPRESA/CIRCUS.png'
// usuarios que solo pueden ver la pestaña RAL (uid de auth_user)
const UIDS_SOLO_RAL = [
  '3a15e3db-428b-4e2c-ac52-e1907c691new', // id_user 27 - ARIANA ROY
]
export const ColorEmpresa = (props) => {
    
  const tabs = [
    { 
      key: 'childrenManicure', 
      label: 'MANICURE', 
      text: 'text-manicure link-manicure', 
      BackgroundHeretary: 'link-manicure',
    },
    { 
      key: 'childrenChange', 
      label: 'CHANGE', 
      icon: logoChange,
      height: '60px',
      text: 'link-change', 
      BackgroundHeretary: 'link-change'
    },
    { 
      key: 'childrenReducto', 
      label: 'REDUCTO', 
      text: 'text-ISESAC link-isesac', 
      BackgroundHeretary: 'link-isesac' 
    },
    { 
      key: 'childrenOtrosRal', 
      label: 'OTROS RAL', 
      text: 'link-change', 
      BackgroundHeretary: 'link-change' 
    },
    {
      key: 'childrenRal',
      label: 'RAL',
      text: 'link-ral',
      BackgroundHeretary: 'link-ral'
    },
    {
      key: 'childrenTodo',
      label: 'TODO',
      text: 'text-todo link-todo',
      BackgroundHeretary: 'link-todo'
    },
    {
      key: 'childrenOtros',
      label: 'OTROS', 
      text: 'link-change', 
      BackgroundHeretary: 'link-change' 
    },
    { 
      key: 'childrenCircus', 
      label: 'CIRCUS', 
      height: '110px',
      icon: logoCircus,
      text: 'text-circus link-circus', 
      BackgroundHeretary: 'link-circus' 
    },
  ]

  const soloRal = UIDS_SOLO_RAL.includes(localStorage.getItem('uid-user'))
  const tabsPermitidos = soloRal ? tabs.filter((t) => t.key === 'childrenRal') : tabs
  const visibles = tabsPermitidos.filter((t) => props[t.key])
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768
  )
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  const [index, setIndex] = useState(visibles.length > 1 ? 1 : 0)
  const safeIndex = Math.min(index, Math.max(visibles.length - 1, 0))

  if (isMobile) {
    const actual = visibles[safeIndex]
    return (
      <div>
        <Dropdown
          className="w-100 mb-2"
          value={safeIndex}
          optionLabel="label"
          optionValue="value"
          onChange={(e) => setIndex(Number(e.value))}
          options={visibles.map((t, i) => ({ label: t.label, value: i }))}
        />
        {actual ? (
          <div className={actual.BackgroundHeretary}>{props[actual.key]}</div>
        ) : null}
      </div>
    )
  }

  return (
    <TabView activeIndex={visibles.length > 1 ? 1 : 0}>
      {tabsPermitidos.map(({ key, label, icon, text, height, BackgroundHeretary }) =>
        props[key] ? (
          <TabPanel
            key={key}
            className={`${text}`}
            header={<div className={`${text} d-flex align-items-center`} style={{height: '90px', fontSize: '50px'}}>{icon?(<img src={icon} style={{height}}></img>):label} </div>}
          >
            <div className={BackgroundHeretary}>
              {props[key]}
              <a></a>
            </div>
          </TabPanel>
        ) : null
      )}
    </TabView>
  )
}
