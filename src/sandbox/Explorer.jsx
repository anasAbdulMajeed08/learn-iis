import React, {useEffect, useMemo, useRef, useState} from 'react'
import {useGuideChecks,typingChecks} from './useGuideChecks.js'
import {
  ArrowDownAZ, ArrowLeft, ArrowRight, ArrowUp, ArrowUpZA, CaseSensitive,
  ClipboardPaste, Copy, Ellipsis, FileCode2, FilePlus2, FileText, Folder,
  FolderOpen, FolderPlus, Globe2, HardDrive, Monitor, PencilLine, RotateCcw,
  Save, SaveAll, Scissors, Search, Trash2, WrapText, X
} from 'lucide-react'
import {
  basename, checkName, desktopPath, drive, findEntry, isFolder, listDir, mkdir,
  normalizePath, parentPath, recycle, restore, sitesPath, starterPage, transfer,
  validDisk, webroot, writeFile
} from './disk.js'
import {fileURL, publishedURL} from './filePreview.js'
import {RecycleBinIcon, RecycleBinShortcut} from './Icons'
import './files.css'

const bin = 'recycle'
const shortcuts = [
  [drive, 'Local Disk (C:)', HardDrive],
  [desktopPath, 'Desktop', Monitor],
  [drive + 'Users\\Admin\\Documents', 'Documents', FileText],
  [sitesPath, 'Sites', Folder],
  [webroot, 'wwwroot', Globe2]
]
const encoder = new TextEncoder()
const size = text => {
  const bytes = encoder.encode(text).length
  return bytes < 1024 ? bytes + ' B' : Math.ceil(bytes / 1024) + ' KB'
}

function fileType(item) {
  if (isFolder(item)) return 'File folder'
  const ext = basename(item.path).split('.')
  if (ext.length < 2) return 'File'
  const type = ext.pop().toUpperCase()
  return type === 'TXT' ? 'Text document' : type + ' file'
}

function DiskButton({icon: Icon, label, compact, ...props}) {
  return <button type="button" title={label} aria-label={label} {...props}>
    <Icon size={17} aria-hidden="true" />{!compact && <span>{label}</span>}
  </button>
}

function DiskDialog({title, error, close, children}) {
  const panel = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    const field = panel.current.querySelector('input') || panel.current.querySelector('select') || panel.current.querySelector('button')
    field?.focus()
    field?.select?.()
    return () => { if (previous?.isConnected && document.activeElement === document.body) previous.focus() }
  }, [title])
  function keydown(e) {
    e.stopPropagation()
    if (e.key === 'Escape') close()
    if (e.key !== 'Tab') return
    const fields = [...panel.current.querySelectorAll('input, select, button:not(:disabled)')]
    if (e.shiftKey && e.target === fields[0]) {
      e.preventDefault()
      fields.at(-1).focus()
    } else if (!e.shiftKey && e.target === fields.at(-1)) {
      e.preventDefault()
      fields[0].focus()
    }
  }
  return <div className="vf-shade" onKeyDown={keydown}>
    <div className="vf-panel" role="dialog" aria-label={title} ref={panel}>
      <div className="vf-title"><strong>{title}</strong><DiskButton icon={X} label="Close dialog" compact onClick={close}/></div>
      {error && <div role="alert" className="vf-error">{error}</div>}
      {children}
    </div>
  </div>
}

function EntryName({api, cwd, kind, initialName}) {
  const [value, setValue] = useState(initialName)
  const folder = kind === 'New folder'
  const guide = api.guide
  const check = guide?.id === 'folder' && folder && cwd.toLowerCase() === sitesPath.toLowerCase()
  useGuideChecks(api, 'explorer', check && typingChecks(value,guide.name,'Click Create to add the folder'))
  return <input name="name" value={value} onChange={e => setValue(e.target.value)}
    required maxLength={255} placeholder={folder ? 'MySite' : 'index.html'}/>
}

function DialogActions({label, close, danger}) {
  return <div className="vf-buttons">
    <button type="submit" className={danger ? 'vf-danger' : 'vf-blue'}>{label}</button>
    <button type="button" onClick={close}>Cancel</button>
  </div>
}

function commitDisk(api, patch) {
  if (!validDisk(patch.entries || api.entries, patch.trash || api.trash))
    throw new Error('The virtual drive is full. Empty the Recycle Bin or remove some files.')
  api.commit(patch)
}

function EntryIcon({item}) {
  if (isFolder(item)) return <Folder size={21} className="vf-yellow"/>
  return /\.(html?|css|xml|config|json|js)$/i.test(item.path)
    ? <FileCode2 size={20} className="vf-web"/>
    : <FileText size={20}/>
}

const initialLocation = value => value === bin ? bin : drive
export function Explorer({api, intent}) {
  const {entries, trash, launch, notify} = api
  const [history, setHistory] = useState([initialLocation(intent.value)])
  const [index, setIndex] = useState(0)
  const [address, setAddress] = useState(drive)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [clipboard, setClipboard] = useState(null)
  const [prompt, setPrompt] = useState(null)
  const [error, setError] = useState('')
  const [reverse, setReverse] = useState(false)
  const lastIntent = useRef(null)
  const search = useRef(null)
  const location = history[index]
  const inBin = location === bin
  const current = !inBin && findEntry(entries, location)
  const cwd = isFolder(current) ? current.path : drive
  const rows = useMemo(() => {
    const list = inBin ? trash.map((batch, id) => ({...batch.entries.find(entry => entry.path === batch.path), id}))
      : listDir(entries, cwd)
        .sort((a,b) => Number(isFolder(b)) - Number(isFolder(a)) || (reverse ? -1 : 1) * basename(a.path).localeCompare(basename(b.path), undefined, {numeric: true}))
        .map(item => ({...item, id: item.path}))
    return list.map(item => ({...item, size: isFolder(item) ? '' : size(item.text)}))
  }, [inBin, trash, entries, cwd, reverse])
  const matches = rows.filter(item => basename(item.path).toLowerCase().includes(query.toLowerCase()))
  const active = matches.find(item => item.id === selected)
  const close = () => { setError(''); setPrompt(null) }
  const preview = file => { close(); launch('edge', fileURL(file.path)) }
  const ask = (kind, item = active) => { setError(''); setPrompt({kind, item}) }

  function navigate(path, position) {
    const entry = path === bin ? null : findEntry(entries, path)
    if (path !== bin && !entry) return notify('This path does not exist on the virtual drive.')
    if (entry && !isFolder(entry)) {
      setAddress(cwd)
      launch('editor', entry.path)
      return
    }
    const next = entry?.path || bin
    if (position !== undefined) setIndex(position)
    else if (location !== next) {
      const trail = [...history.slice(0, index + 1), next].slice(-40)
      setHistory(trail)
      setIndex(trail.length - 1)
    }
    setSelected(null)
    setAddress(next === bin ? 'Recycle Bin' : next)
    setQuery('')
    close()
  }

  useEffect(() => {
    if (lastIntent.current === intent.seq) return
    lastIntent.current = intent.seq
    if (intent.value) navigate(intent.value)
  }, [intent.seq])

  useEffect(() => {
    // Another app might remove, rename or restore the current directory.
    if (!inBin && !isFolder(current)) navigate(drive)
    if (!inBin && isFolder(current) && current.path !== location) navigate(current.path)
    if (selected !== null && !active) setSelected(null)
    if (inBin) { setSelected(null); close() }
  }, [entries, trash])

  function moveHistory(step) {
    for (let i = index + step; i >= 0 && i < history.length; i += step) {
      if (history[i] === bin || isFolder(findEntry(entries, history[i]))) return i
    }
    return -1
  }
  const back = moveHistory(-1)
  const forward = moveHistory(1)
  function openAddress(e) {
    e.preventDefault()
    try {
      navigate(address.trim().toLowerCase() === 'recycle bin' ? bin : normalizePath(address.trim(), cwd))
    } catch (err) { notify(err.message) }
  }
  function copyItem(copy, item = active) {
    setClipboard({path: item.path, copy})
    close()
  }
  function paste() {
    try {
      const file = findEntry(entries, clipboard.path)
      if (!file) {
        setClipboard(null)
        throw new Error('The original item has moved or was deleted.')
      }
      let target = normalizePath(basename(file.path), cwd)
      if (clipboard.copy && findEntry(entries, target)) {
        const name = basename(file.path)
        const dot = isFolder(file) ? -1 : name.lastIndexOf('.')
        const stem = dot > 0 ? name.slice(0,dot) : name
        const ext = dot > 0 ? name.slice(dot) : ''
        let n = 1
        do {
          target = normalizePath(stem + ' - Copy' + (n > 1 ? ' (' + n + ')' : '') + ext, cwd)
          n++
        } while (findEntry(entries, target))
      }
      commitDisk(api, {entries: transfer(entries, file.path, target, clipboard.copy)})
      if (!clipboard.copy) setClipboard(null)
      setSelected(target)
      setQuery('')
      close()
    } catch (err) { notify(err.message) }
  }
  function submit(e) {
    e.preventDefault()
    const {kind, item} = prompt
    const data = new FormData(e.currentTarget)
    try {
      if (kind === 'Empty Recycle Bin') commitDisk(api, {trash: []})
      else if (kind === 'Delete permanently') commitDisk(api, {trash: trash.filter((_,i) => i !== item.id)})
      else if (kind === 'Delete') commitDisk(api, recycle(entries, trash, item.path))
      else {
        const target = normalizePath(checkName(data.get('name')), cwd)
        if (kind === 'Rename') commitDisk(api, {entries: transfer(entries, item.path, target)})
        else if (kind === 'New folder') commitDisk(api, {entries: mkdir(entries, target)})
        else {
          if (findEntry(entries, target)) throw new Error('That name is already in use.')
          commitDisk(api, {entries: writeFile(entries, target, data.has('starter') ? starterPage : '')})
          launch('editor', target)
        }
        setQuery('')
        setSelected(target)
      }
      close()
    } catch (err) { setError(err.message) }
  }
  function recover(item) {
    try {
      commitDisk(api, restore(entries, trash, item.id))
      close()
      notify('Restored ' + item.path)
    } catch (err) { notify(err.message) }
  }
  function open(item) {
    if (inBin) return ask('Item details', item)
    close()
    navigate(item.path)
  }
  function keys(e) {
    if (prompt || e.target.tagName === 'INPUT') return
    const control = e.ctrlKey || e.metaKey
    const key = e.key.toLowerCase()
    if (control && key === 'f') search.current.focus()
    else if (e.altKey && key === 'arrowup' && !inBin) navigate(parentPath(cwd))
    else if (active && key === 'delete') ask(inBin ? 'Delete permanently' : 'Delete')
    else if (key === 'escape') { setQuery(''); setSelected(null) }
    else if (inBin) return
    else if (control && e.shiftKey && key === 'n') ask('New folder', null)
    else if (active && key === 'f2') ask('Rename')
    else if (control && key === 'v' && clipboard) paste()
    else if (control && active && (key === 'c' || key === 'x')) copyItem(key === 'c')
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const item = prompt?.item
  const url = !inBin && publishedURL(api, item)
  const kind = prompt?.kind
  const creating = kind === 'New folder' || kind === 'New file'
  const {guide} = api
  const atRoot = guide && cwd.toLowerCase()===guide.root.toLowerCase()
  const folderTarget=guide?.id==='folder'&&findEntry(entries,isFolder(findEntry(entries,sitesPath))?guide.root:sitesPath)
  const renameTarget=folderTarget&&!isFolder(folderTarget)?folderTarget:
    guide?.id==='file'&&isFolder(guide.page)?guide.page:null
  const selecting = guide?.id === 'preview' && active && !inBin && atRoot
  const previewReady = selecting && active.path.toLowerCase() === guide.file.toLowerCase()
  useGuideChecks(api, 'explorer', selecting && {
    fields:[previewReady], tip:'Choose Preview in Edge', issue:previewReady ? '' : 'Select index.html'
  })
  const initialName = kind === 'Rename' ? basename(item.path) :
    kind === 'New file' && !findEntry(entries, cwd + '\\index.html') ? 'index.html' : ''

  return <div className="vf-app" onKeyDown={keys} tabIndex={-1}>
    <div className="vf-address">
      <DiskButton compact icon={ArrowLeft} label="Back" disabled={back < 0} onClick={() => navigate(history[back], back)}/>
      <DiskButton compact icon={ArrowRight} label="Forward" disabled={forward < 0} onClick={() => navigate(history[forward], forward)}/>
      <DiskButton compact icon={ArrowUp} label="Up" disabled={!inBin && cwd === drive} onClick={() => navigate(parentPath(cwd))}/>
      <form onSubmit={openAddress}>
        {inBin ? <RecycleBinIcon count={trash.length} size={20}/> : <FolderOpen size={17} className="vf-yellow"/>}
        <input aria-label="Folder address" value={address} onChange={e => setAddress(e.target.value)}
          onFocus={e => e.target.select()} onKeyDown={e => { if (e.key === 'Escape') setAddress(inBin ? 'Recycle Bin' : cwd) }}/>
        <button aria-label="Go to address" title="Go to address"><ArrowRight size={15}/></button>
      </form>
      <label><Search size={15}/><input type="search" ref={search} aria-label="Search this folder" placeholder="Search" value={query} onChange={e => {setQuery(e.target.value);setSelected(null)}}/></label>
    </div>
    <div className="vf-tools">
      {inBin ? <>
        <DiskButton icon={RotateCcw} label="Restore" disabled={!active} onClick={() => recover(active)}/>
        <DiskButton icon={Trash2} label="Empty Recycle Bin" disabled={!trash.length} onClick={() => ask('Empty Recycle Bin', null)}/>
      </> : <>
        <DiskButton data-next={guide?.id==='folder' && !renameTarget && cwd===sitesPath && !prompt} icon={FolderPlus} label="New folder" onClick={() => ask('New folder', null)}/>
        <DiskButton data-next={guide?.id==='file' && atRoot && !guide.page && !prompt} icon={FilePlus2} label="New file" onClick={() => ask('New file', null)}/>
        <i/>
        <DiskButton compact icon={Scissors} label="Cut" disabled={!active} onClick={() => copyItem(false)}/>
        <DiskButton compact icon={Copy} label="Copy" disabled={!active} onClick={() => copyItem(true)}/>
        <DiskButton compact icon={ClipboardPaste} label="Paste" disabled={!clipboard} onClick={paste}/>
        <DiskButton data-next={!!renameTarget&&active===renameTarget&&!prompt} compact icon={PencilLine} label="Rename" disabled={!active} onClick={() => ask('Rename')}/>
        <DiskButton compact icon={Trash2} label="Delete" disabled={!active} onClick={() => ask('Delete')}/>
        <DiskButton icon={FolderOpen} label="Open" disabled={!active} onClick={() => open(active)}/>
      </>}
    </div>
    <div className="vf-files">
      <div className="vf-shortcuts">
        {shortcuts.filter(([path]) => isFolder(findEntry(entries,path))).map(([path,label,Icon]) =>
          <DiskButton key={path} icon={Icon} label={label} data-next={guide?.id==='folder' && path===sitesPath && location!==path} aria-current={location === path || undefined} onClick={() => navigate(path)}/>)}
        <RecycleBinShortcut count={trash.length} size={20} aria-current={inBin || undefined} onClick={() => navigate(bin)}/>
      </div>
      <div className="vf-list" key={location} onContextMenu={e => {
        if (inBin) return
        e.preventDefault()
        e.stopPropagation()
        setSelected(null)
        ask('Folder actions', null)
      }}>
        <div className="vf-labels">
          {inBin ? 'Name' :
            <DiskButton label="Name" icon={reverse ? ArrowUpZA : ArrowDownAZ} aria-pressed={reverse} onClick={() => setReverse(!reverse)}/>}
          <span>{inBin ? 'Original location' : 'Type'}</span><span>Size</span>
        </div>
        {matches.map(item => <div className="vf-row" key={item.id} data-active={selected === item.id}
          onContextMenu={e => {e.preventDefault();e.stopPropagation();setSelected(item.id);ask('Item details',item)}}>
          <button type="button" className="vf-entry" {...(!inBin && api.fileDrag(item))}
            data-next={!inBin && !prompt && guide && (renameTarget?item===renameTarget&&active!==item:guide.id==='file' && item.path.toLowerCase()===(atRoot?guide.file:guide.root).toLowerCase() ||
              guide.id==='preview' && item.path.toLowerCase()===guide.file.toLowerCase() && active!==item)} title={item.path} aria-label={basename(item.path)} aria-pressed={selected === item.id}
            onClick={e => {setSelected(item.id);if (e.detail === 0) open(item)}} onDoubleClick={() => open(item)}>
            <span><EntryIcon item={item}/><bdi>{basename(item.path)}</bdi></span>
            <span>{inBin ? parentPath(item.path) : fileType(item)}</span><span>{item.size}</span>
          </button>
          <DiskButton compact icon={Ellipsis} label={'Actions for ' + basename(item.path)} onClick={() => {setSelected(item.id);ask('Item details',item)}}/>
        </div>)}
        {!matches.length && <div className="vf-empty">
          {inBin ? <RecycleBinIcon count={trash.length} size={36}/> : <FolderOpen size={35} className="vf-yellow"/>}
          <span>{query ? 'No matching items.' : inBin ? 'The Recycle Bin is empty.' : 'This folder is empty.'}</span>
          {query ? <button onClick={() => setQuery('')}>Clear search</button> : !inBin && <button onClick={() => ask('New file',null)}>Create a file</button>}
        </div>}
      </div>
    </div>
    <div className="vf-status">
      <span>{matches.length} item{matches.length === 1 ? '' : 's'}</span>
      <span>{active ? basename(active.path) : inBin ? 'Select an item to restore' : 'Double-click or select and Open'}</span>
      {clipboard && <span>{clipboard.copy ? 'Copied' : 'Cut'} · {basename(clipboard.path)}</span>}
      {!prompt && !inBin && active && !isFolder(active) &&
        <DiskButton icon={Globe2} label="Preview in Edge" data-next={guide?.id==='preview' && active.path.toLowerCase()===guide.file.toLowerCase()} onClick={() => preview(active)}/>}
    </div>
    {prompt && <DiskDialog title={kind} error={error} close={close}>
      {kind === 'Folder actions' ? <>
        <p>{cwd}</p>
        <div className="vf-detail">
          <DiskButton icon={FolderPlus} label="New folder" onClick={() => ask('New folder', null)}/>
          <DiskButton icon={FilePlus2} label="New file" onClick={() => ask('New file', null)}/>
          {clipboard && <DiskButton icon={ClipboardPaste} label="Paste" onClick={paste}/>}
        </div>
      </> : kind === 'Item details' ? <>
        <div className="vf-meta"><EntryIcon item={item}/><strong>{basename(item.path)}</strong></div>
        <p>{item.path}</p><p>{fileType(item)}{isFolder(item) ? '' : ' · ' + size(item.text)}</p>
        <div className="vf-detail">
          {inBin ? <>
            <DiskButton icon={RotateCcw} label="Restore" onClick={() => recover(item)}/>
            <DiskButton icon={Trash2} label="Delete permanently" onClick={() => ask('Delete permanently', item)}/>
          </> : <>
            <DiskButton icon={FolderOpen} label={isFolder(item) ? 'Open' : 'Edit in Notepad'} onClick={() => open(item)}/>
            {!isFolder(item) && <DiskButton icon={Globe2} label="Preview in Edge" onClick={() => preview(item)}/>}
            {url && <DiskButton icon={Globe2} label="Open via IIS" title={url} onClick={() => {close();launch('edge',url)}}/>}
            <DiskButton icon={PencilLine} label="Rename" onClick={() => ask('Rename',item)}/>
            <DiskButton icon={Scissors} label="Cut" onClick={() => copyItem(false,item)}/>
            <DiskButton icon={Copy} label="Copy" onClick={() => copyItem(true,item)}/>
            <DiskButton icon={Trash2} label="Delete" onClick={() => ask('Delete',item)}/>
          </>}
        </div>
      </> : <form onSubmit={submit}>
        {creating || kind === 'Rename' ? <>
          <p>{cwd}</p>
          <label>{kind === 'New folder' ? 'Folder name' : kind === 'New file' ? 'File name' : 'New name'}
            <EntryName key={kind} api={api} cwd={cwd} kind={kind} initialName={initialName}/>
          </label>
          {kind === 'New file' && <label className="vf-check"><input name="starter" type="checkbox"/>Start with an HTML page</label>}
          <DialogActions close={close} label={creating ? 'Create' : 'Rename'}/>
        </> : <>
          <p>{kind === 'Delete' ? 'Move this item and its contents to the Recycle Bin?' :
            kind === 'Empty Recycle Bin' ? 'Permanently delete everything in the Recycle Bin?' : 'Permanently delete this item and its contents?'}</p>
          {item && <p><strong>{item.path}</strong></p>}
          <DialogActions close={close} label={kind === 'Empty Recycle Bin' ? 'Empty' : 'Delete'} danger/>
        </>}
      </form>}
    </DiskDialog>}
  </div>
}

export function Editor({api, intent}) {
  const {entries, notify, launch, setDirty} = api
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [prompt, setPrompt] = useState(null)
  const [error, setError] = useState('')
  const [wrap, setWrap] = useState(true)
  const [zoom, setZoom] = useState(14)
  const lastIntent = useRef(null)
  const area = useRef(null)
  const dirty = text !== (file?.text || '')
  const filename = file?.path || 'Untitled'
  const checkingPage=api.guide?.id==='file' && filename.toLowerCase()===api.guide.file.toLowerCase()
  const hasContent = checkingPage && dirty && !!text.trim()
  useGuideChecks(api, 'editor', checkingPage && dirty && {
    fields:[hasContent], tip:'Page ready · Save in Notepad', issue:hasContent ? '' : 'Add content to your page'
  })
  const current = file && findEntry(entries, file.path)
  const conflict = file && current?.text !== file.text
  const url = publishedURL(api, current)
  const files = entries.filter(item => !isFolder(item))
  const folders = entries.filter(isFolder)
  const close = () => {setPrompt(null); setError(''); area.current?.focus()}

  function replace(next) {
    setFile(next)
    setText(next?.text || '')
    setDirty(false)
    close()
    area.current?.setSelectionRange(0,0)
  }

  function open(path, discard = false) {
    if (path === file?.path && dirty) { close(); return }
    if (dirty && !discard) {
      setPrompt({kind: 'Unsaved changes', path})
      return
    }
    if (path === 'new') replace(null)
    else {
      const next = findEntry(entries, path)
      if (!next || isFolder(next)) {
        close()
        notify('The file could not be found.')
      } else replace(next)
    }
  }

  useEffect(() => {
    if (lastIntent.current === intent.seq) return
    lastIntent.current = intent.seq
    if (intent.value) open(intent.value)
  }, [intent.seq])

  function edit(value) {
    setText(value)
    setDirty(value !== (file?.text || ''))
  }
  function insertStarter() {
    edit(starterPage)
    close()
    area.current?.setSelectionRange(0,0)
  }
  function show(kind) {setError('');setPrompt({kind})}
  function saveAs() {show('Save as')}
  function save(target = filename, confirmed = false) {
    setError('')
    if (target === 'Untitled') return saveAs()
    try {
      const entry = findEntry(entries, target)
      if (isFolder(entry)) throw new Error('A folder already has that name.')
      if (!confirmed && (entry ? entry.path !== file?.path || conflict : target === filename && conflict)) {
        setPrompt({kind: 'Confirm save', target})
        return
      }
      const next = writeFile(entries, target, text)
      commitDisk(api, {entries: next})
      replace(findEntry(next, target))
      notify('Saved ' + target)
    } catch (err) {
      if (prompt) setError(err.message)
      else notify(err.message)
    }
  }
  function submit(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    try {
      if (prompt.kind === 'Open file') open(data.get('path'))
      if (prompt.kind === 'Save as') save(normalizePath(data.get('path'), data.get('folder')))
      if (prompt.kind === 'Unsaved changes') open(prompt.path,true)
      if (prompt.kind === 'Confirm save') save(prompt.target,true)
      if (prompt.kind === 'Replace text') insertStarter()
    } catch (err) { setError(err.message) }
  }
  function keys(e) {
    if (prompt || !(e.ctrlKey || e.metaKey)) return
    const key = e.key.toLowerCase()
    if (!['s', 'o'].includes(key)) return
    e.preventDefault()
    e.stopPropagation()
    if (key === 's') e.shiftKey ? saveAs() : save()
    if (key === 'o') show('Open file')
  }
  const defaultFolder = file ? parentPath(file.path) : sitesPath
  const folder = isFolder(findEntry(entries, defaultFolder)) ? defaultFolder : drive
  return <div className="vf-app vf-editor" onKeyDown={keys}>
    <div className="vf-tools">
      <DiskButton icon={FilePlus2} label="New" onClick={() => open('new')}/>
      <DiskButton icon={FolderOpen} label="Open" disabled={!files.length} onClick={() => show('Open file')}/>
      <DiskButton data-next={api.guide?.id==='file' && dirty && filename.toLowerCase()===api.guide.file.toLowerCase()} icon={Save} label="Save" onClick={() => save()}/>
      <DiskButton icon={SaveAll} label="Save as" onClick={saveAs}/>
      <i/>
      <DiskButton icon={FileCode2} label="HTML starter" onClick={() => text ? show('Replace text') : insertStarter()}/>
      <DiskButton compact icon={WrapText} label="Word wrap" aria-pressed={wrap} onClick={() => setWrap(!wrap)}/>
    </div>
    <div className="vf-file">
      <FileText size={16}/>
      <span title={filename}>{dirty ? '● ' : ''}{filename}</span>
      {file && <button onClick={() => launch('explorer',parentPath(file.path))}>Show folder</button>}
      {url && <button title={dirty ? 'Save to preview your changes' : url} disabled={dirty} onClick={() => launch('edge',url)}>Open in Edge</button>}
    </div>
    {conflict && <div className="vf-error" role="status">The file changed or moved. Save as a copy to keep this version.</div>}
    <textarea ref={area} aria-label="Notepad text" value={text} wrap={wrap ? 'soft' : 'off'}
      placeholder="Type here or choose HTML starter…" autoCorrect="off" autoCapitalize="off" spellCheck="false"
      onChange={e => edit(e.target.value)} style={{fontSize: zoom}} />
    <div className="vf-status">
      <span>{dirty ? 'Unsaved' : file ? 'Saved' : 'New document'}</span>
      <span>{text.length.toLocaleString()} characters</span>
      <label><CaseSensitive size={17}/><select aria-label="Font size" value={zoom} onChange={e => setZoom(+e.target.value)}>
        {[12,14,16,18,20,24].map(px => <option key={px} value={px}>{px}</option>)}
      </select></label>
    </div>
    {prompt && <DiskDialog title={prompt.kind} error={error} close={close}>
      <form onSubmit={submit}>
        {prompt.kind === 'Open file' && <>
          <label>File<select name="path" required defaultValue={file?.path}>
            {files.map(item => <option key={item.path}>{item.path}</option>)}
          </select></label>
          <DialogActions label="Open" close={close}/>
        </>}
        {prompt.kind === 'Save as' && <>
          <label>Folder<select name="folder" defaultValue={folder}>
            {folders.map(item => <option key={item.path}>{item.path}</option>)}
          </select></label>
          <label>File name or full path<input name="path" required defaultValue={file ? basename(file.path) : 'index.html'}/></label>
          <DialogActions label="Save" close={close}/>
        </>}
        {prompt.kind === 'Confirm save' && <>
          <p>{findEntry(entries, prompt.target) ? 'Replace the current file with this version?' : 'The original file was removed. Create it again?'}</p>
          <p><strong>{prompt.target}</strong></p>
          <DialogActions label="Save" close={close}/>
        </>}
        {prompt.kind === 'Unsaved changes' && <>
          <p>Discard your changes to {filename}? Choose Cancel to keep editing and save first.</p>
          <DialogActions label="Discard" danger close={close}/>
        </>}
        {prompt.kind === 'Replace text' && <>
          <p>Replace the text with an HTML starter page? Your saved file stays unchanged until you save.</p>
          <DialogActions label="Replace" close={close}/>
        </>}
      </form>
    </DiskDialog>}
  </div>
}
