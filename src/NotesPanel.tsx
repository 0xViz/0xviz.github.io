import {
  DownloadIcon,
  EllipsisIcon,
  EyeIcon,
  FileTextIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Markdown from 'react-markdown'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useWorkspaceScope } from '@/context/workspaceScopeContextValue'
import { downloadJson } from '@/lib/downloadJson'
import { parseNotesBackup, serializeNotesBackup } from '@/lib/notesBackup'
import { createNotesSession, type NotesSession } from '@/lib/notesSession'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import {
  deleteUnreadableNotes,
  getNoteTitle,
  getOpenFiles,
  loadNotesWorkspace,
  readUnreadableNotes,
  type NoteFile,
} from './notesStorage'

const markdownClassName =
  'flex flex-col gap-2 text-[13px] leading-relaxed [&_h1]:font-heading [&_h1]:text-base [&_h1]:font-semibold [&_h2]:font-heading [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:font-heading [&_h3]:font-medium [&_li]:ml-4 [&_ol]:list-decimal [&_p]:text-muted-foreground [&_strong]:text-foreground dark:[&_strong]:text-foreground/80 [&_table]:w-full [&_td]:px-2 [&_td]:py-1 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_thead]:border-b [&_tr]:border-b [&_ul]:list-disc'

export function NotesPanel({ panelId }: { panelId: string }) {
  // The workspace this panel renders — not whatever `0xdeck-workspace` currently says (another tab
  // may have activated a different workspace). Both the read and the write target it.
  const workspaceId = useWorkspaceScope()
  return <WorkspaceNotes key={workspaceId} workspaceId={workspaceId} panelId={panelId} />
}

function WorkspaceNotes({ workspaceId, panelId }: { workspaceId: string; panelId: string }) {
  const [session, setSession] = useState<NotesSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let opened: NotesSession | undefined

    void loadNotesWorkspace(workspaceId)
      .then((loaded) => {
        if (cancelled) return
        opened = createNotesSession(workspaceId, loaded)
        setSession(opened)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError instanceof Error ? loadError.message : 'Failed to load notes')
      })

    return () => {
      cancelled = true
      opened?.dispose()
    }
  }, [workspaceId])

  if (error) return <p className="text-xs text-destructive">{error}</p>
  if (!session) {
    return (
      <div className="flex h-full flex-col gap-2">
        <Skeleton className="min-h-24 flex-1" />
      </div>
    )
  }
  return <NotesEditor session={session} workspaceId={workspaceId} panelId={panelId} />
}

function NotesEditor({
  session,
  workspaceId,
  panelId,
}: {
  session: NotesSession
  workspaceId: string
  panelId: string
}) {
  // The editor mounts after the notes have loaded, so the panel header is already in the document.
  const [headerSlot] = useState(() => document.getElementById(panelHeaderSlotId(panelId)))
  const { workspace } = useSyncExternalStore(session.subscribe, session.getSnapshot)
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  /** The last deleted one last; Undo brings them back one by one. */
  const [deletedNotes, setDeletedNotes] = useState<{ file: NoteFile; content: string }[]>([])
  const [importMessage, setImportMessage] = useState<string | null>(null)
  const [unreadable, setUnreadable] = useState(() => readUnreadableNotes(workspaceId))
  const importInputRef = useRef<HTMLInputElement>(null)
  const tabListRef = useRef<HTMLDivElement>(null)

  // Typing a longer title widens the tab, so the title counts as well as the selection.
  const activeTitle = getNoteTitle(workspace.contents[workspace.activeId] ?? '', '')
  // Scrolls the strip only: `scrollIntoView` could also move the workspace.
  useEffect(() => {
    const list = tabListRef.current
    const tab = list?.querySelector('[role="tab"][data-state="active"]')
    if (!list || !tab) return
    const [strip, active] = [list.getBoundingClientRect(), tab.getBoundingClientRect()]
    if (active.right > strip.right) list.scrollLeft += active.right - strip.right
    else if (active.left < strip.left) list.scrollLeft += active.left - strip.left
  }, [workspace.activeId, activeTitle])

  const openFiles = getOpenFiles(workspace)
  const canCloseTabs = openFiles.length > 1

  const handleBackup = () =>
    downloadJson(serializeNotesBackup(workspace, new Date()), '0xviz-notes')

  const handleImport = async (file: File) => {
    const notes = parseNotesBackup(await file.text().catch(() => ''))
    if (!notes) {
      setImportMessage('This file is not a notes backup.')
      return
    }
    const count = session.importNotes(notes)
    setImportMessage(
      count === 0
        ? 'All notes of this backup are already here.'
        : `${count} ${count === 1 ? 'note' : 'notes'} added.`,
    )
  }

  const activeContent = workspace.contents[workspace.activeId] ?? ''
  const activeName =
    workspace.files.find((file) => file.id === workspace.activeId)?.name ?? 'Untitled'
  const lastDeleted = deletedNotes.at(-1)

  const handleDelete = (file: NoteFile) => {
    const content = workspace.contents[file.id] ?? ''
    setDeletedNotes((notes) => [...notes, { file, content }])
    session.deleteNote(file.id)
  }

  const handleUndoDelete = () => {
    if (!lastDeleted) return
    session.restoreNote(lastDeleted)
    setDeletedNotes((notes) => notes.slice(0, -1))
  }

  return (
    <Tabs
      value={workspace.activeId}
      onValueChange={session.activate}
      className="flex h-full min-h-0 flex-col gap-2"
    >
      {headerSlot &&
        createPortal(
          <>
            {/* The margin keeps a strip that drags the panel, however many tabs are open. */}
            <div className="panel-controls relative z-[51] mr-6 flex min-w-0 cursor-default items-center gap-0.5">
              <TabsList
                ref={tabListRef}
                variant="line"
                aria-label="Notes"
                className="h-6 min-w-0 justify-start gap-0 overflow-x-auto p-0 [scrollbar-width:none]"
              >
                {openFiles.map((file) => {
                  const title = getNoteTitle(workspace.contents[file.id] ?? '', file.name)
                  return (
                    <TabsTrigger
                      key={file.id}
                      value={file.id}
                      className="group/note h-6 flex-none cursor-pointer gap-0.5 pr-1 after:hidden"
                    >
                      <span className="max-w-28 truncate">{title}</span>
                      {canCloseTabs && (
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label={`Close ${title}`}
                          // The mark stays 16px; `after` makes the area that takes the click 24px.
                          className="pointer-events-none relative inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground opacity-0 group-hover/note:pointer-events-auto group-hover/note:opacity-100 group-data-active/note:pointer-events-auto group-data-active/note:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 after:absolute after:-inset-1 [&_svg]:size-3"
                          onClick={(event) => {
                            event.stopPropagation()
                            session.closeTab(file.id)
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              event.stopPropagation()
                              session.closeTab(file.id)
                            }
                          }}
                        >
                          <XIcon />
                        </span>
                      )}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="shrink-0 cursor-pointer text-muted-foreground"
                aria-label="New note"
                title="New note"
                onClick={session.createNote}
              >
                <PlusIcon />
              </Button>
            </div>
            <div className="panel-controls relative z-[51] ml-auto flex shrink-0 items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="cursor-pointer text-muted-foreground"
                aria-label={view === 'edit' ? 'Preview' : 'Edit'}
                title={view === 'edit' ? 'Preview' : 'Edit'}
                onClick={() => setView(view === 'edit' ? 'preview' : 'edit')}
              >
                {view === 'edit' ? <EyeIcon /> : <PencilIcon />}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="cursor-pointer text-muted-foreground"
                    aria-label="Notes menu"
                    title="Notes menu"
                  >
                    <EllipsisIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-auto max-w-64 min-w-0">
                  <DropdownMenuGroup>
                    {workspace.files.map((file) => {
                      const title = getNoteTitle(workspace.contents[file.id] ?? '', file.name)
                      return (
                        <div key={file.id} className="flex items-center gap-0.5">
                          <DropdownMenuItem
                            className="min-w-0 flex-1"
                            onSelect={() => session.openTab(file.id)}
                          >
                            <FileTextIcon data-icon="inline-start" />
                            <span className="truncate">{title}</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            className="shrink-0"
                            aria-label={`Delete ${title}`}
                            title="Delete note"
                            onSelect={(event) => {
                              // The menu stays open, so several notes can go one after another.
                              event.preventDefault()
                              handleDelete(file)
                            }}
                          >
                            <TrashIcon />
                          </DropdownMenuItem>
                        </div>
                      )
                    })}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={handleBackup}>
                      <DownloadIcon data-icon="inline-start" />
                      Download this workspace&apos;s notes
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => importInputRef.current?.click()}>
                      <UploadIcon data-icon="inline-start" />
                      Add notes from a backup…
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </>,
          headerSlot,
        )}
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Notes backup file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void handleImport(file)
        }}
      />

      {unreadable.length > 0 && (
        <div role="status" className="flex shrink-0 items-center gap-2 text-xs">
          <span className="min-w-0 flex-1">
            Earlier notes could not be read. A copy of the data was kept.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => downloadJson(unreadable.join('\n'), '0xviz-notes-unreadable')}
          >
            Download copy
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              deleteUnreadableNotes(workspaceId)
              setUnreadable([])
            }}
          >
            Delete copy
          </Button>
        </div>
      )}
      {lastDeleted && (
        <div role="status" className="flex shrink-0 items-center gap-2 text-xs">
          <span className="min-w-0 flex-1 truncate">
            “{getNoteTitle(lastDeleted.content, lastDeleted.file.name)}” deleted.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={handleUndoDelete}>
            Undo
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss message"
            onClick={() => setDeletedNotes([])}
          >
            <XIcon />
          </Button>
        </div>
      )}
      {importMessage && (
        <div role="status" className="flex shrink-0 items-center gap-2 text-xs">
          <span className="min-w-0 flex-1">{importMessage}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss message"
            onClick={() => setImportMessage(null)}
          >
            <XIcon />
          </Button>
        </div>
      )}

      {view === 'edit' ? (
        <Textarea
          aria-label={`Note text: ${getNoteTitle(activeContent, activeName)}`}
          value={activeContent}
          onChange={(event) => session.updateContent(workspace.activeId, event.target.value)}
          className="min-h-24 flex-1 rounded-none border-0 bg-transparent px-1.5 py-1 text-[13px] leading-relaxed focus-visible:ring-0 md:text-[13px]/relaxed dark:bg-transparent"
          placeholder="# Title&#10;&#10;Write markdown…"
          spellCheck={false}
        />
      ) : (
        <div className="min-h-24 flex-1 overflow-auto px-1.5 py-1">
          <div className={markdownClassName}>
            <Markdown>{activeContent}</Markdown>
          </div>
        </div>
      )}
    </Tabs>
  )
}
