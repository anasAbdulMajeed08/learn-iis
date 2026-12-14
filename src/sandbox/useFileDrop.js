import {useState} from 'react'
import {basename, findEntry, isFolder} from './disk.js'
import {fileURL} from './filePreview.js'

const type = 'application/x-stacklab-file'
const target = '[data-app="edge"], [data-id="edge"], [data-shortcut="edge"]'

export function useFileDrop({entries, launch, notify}) {
  const [path, setPath] = useState('')
  const [over, setOver] = useState(false)

  function clear() {
    setPath('')
    setOver(false)
  }

  function fileDrag(item) {
    if (isFolder(item)) return
    return {
      draggable:true,
      onDragStart(e) {
        e.dataTransfer.effectAllowed = 'copy'
        e.dataTransfer.setData(type, item.path)
        setPath(item.path)
      },
      onDragEnd:clear
    }
  }

  const handlers = {
    'data-file-drag':path ? (over ? 'over' : 'ready') : undefined,
    onDragOver(e) {
      const {types} = e.dataTransfer
      if (!types.includes(type) && !types.includes('Files')) return
      e.preventDefault()
      // Intercept native file drops so they cannot navigate away from the desktop.
      const overEdge = !!e.target.closest(target)
      const valid = overEdge && !!path && types.includes(type)
      e.dataTransfer.dropEffect = overEdge && (valid || types.includes('Files')) ? 'copy' : 'none'
      if (valid !== over) setOver(valid)
    },
    onDragLeave(e) {
      if (over && !e.relatedTarget?.closest?.(target)) setOver(false)
    },
    onDrop(e) {
      const data = e.dataTransfer
      if (!data.types.includes(type) && !data.types.includes('Files')) return
      e.preventDefault()
      clear()
      if (!e.target.closest(target)) return
      if (!path || data.getData(type) !== path) {
        notify('Drag a file from the simulated File Explorer to preview it in Edge.')
        return
      }
      const entry = findEntry(entries, path)
      if (!entry || isFolder(entry)) return notify('This file is no longer available.')
      launch('edge', fileURL(entry.path))
    }
  }
  return {handlers, fileDrag, dragName:basename(path)}
}
