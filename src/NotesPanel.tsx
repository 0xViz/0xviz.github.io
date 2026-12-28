import {
  DownloadIcon,
  EllipsisIcon,
  FileTextIcon,
  FolderOpenIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Markdown from 'react-markdown'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useWorkspaceScope } from '@/context/workspaceScopeContextValue'
import { parseNotesBackup, serializeNotesBackup } from '@/lib/notesBackup'
import { createNotesSession, type NotesSession } from '@/lib/notesSession'
import {
  canDeleteNote,
  deleteUnreadableNotes,
  getNoteTitle,
  getOpenFiles,
  loadNotesWorkspace,
  readUnreadableNotes,
} from './notesStorage'

const markdownClassName =
  'flex flex-col gap-2 text-xs leading-relaxed [&_h1]:text-sm [&_h1]:font-semibold [&_h2]:text-xs [&_h2]:font-semibold [&_h3]:font-medium [&_li]:ml-4 [&_ol]:list-decimal [&_p]:text-muted-foreground [&_strong]:text-foreground dark:[&_strong]:text-foreground/80 [&_table]:w-full [&_td]:px-2 [&_td]:py-1 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_thead]:border-b [&_tr]:border-b [&_ul]:list-disc'

function downloadJson(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function NotesPanel() {
  // The workspace this panel renders — not whatever `0xdeck-workspace` currently says (another tab
  // may have activated a different workspace). Both the read and the write target it.
  const workspaceId = useWorkspaceScope()
  return <WorkspaceNotes key={workspaceId} workspaceId={workspaceId} />
}

function WorkspaceNotes({ workspaceId }: { workspaceId: string }) {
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
        <Skeleton className="h-7 w-full" />
        <Skeleton className="min-h-24 flex-1" />
      </div>
    )
  }
  return <NotesEditor session={session} workspaceId={workspaceId} />
}

function NotesEditor({ session, workspaceId }: { session: NotesSession; workspaceId: string }) {
  const { workspace, saveFailed } = useSyncExternalStore(session.subscribe, session.getSnapshot)
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [importMessage, setImportMessage] = useState<string | null>(null)
  const [unreadable, setUnreadable] = useState(() => readUnreadableNotes(workspaceId))
  const importInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!saveFailed) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveFailed])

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
  const activeFile = workspace.files.find((file) => file.id === workspace.activeId)
  const canDeleteActive = activeFile ? canDeleteNote(activeFile) : false

  const deletingFile = workspace.files.find((file) => file.id === deletingId)

  return (
    <Tabs
      value={workspace.activeId}
      onValueChange={session.activate}
      className="flex h-full min-h-0 flex-col gap-2"
    >
      <div className="flex shrink-0 items-center gap-2">
        <TabsList variant="line" className="h-auto min-w-0 flex-1 justify-start overflow-x-auto">
          {openFiles.map((file) => {
            const title = getNoteTitle(workspace.contents[file.id] ?? '', file.name)
            return (
              <TabsTrigger
                key={file.id}
                value={file.id}
                className="group shrink-0 gap-1 pr-1 text-xs dark:after:bg-foreground/60 dark:data-active:text-foreground/80"
              >
                <span className="max-w-28 truncate">{title}</span>
                {canCloseTabs && (
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Close ${title}`}
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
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
        <Button type="button" variant="outline" size="xs" onClick={session.createNote}>
          <PlusIcon data-icon="inline-start" />
          New
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="icon-xs" aria-label="Open note">
              <FolderOpenIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto max-w-64 min-w-0">
            <DropdownMenuGroup>
              {workspace.files.map((file) => (
                <DropdownMenuItem key={file.id} onSelect={() => session.openTab(file.id)}>
                  <FileTextIcon data-icon="inline-start" />
                  <span className="truncate">
                    {getNoteTitle(workspace.contents[file.id] ?? '', file.name)}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          type="button"
          variant={view === 'edit' ? 'secondary' : 'ghost'}
          size="xs"
          className="dark:text-foreground/80"
          onClick={() => setView('edit')}
        >
          Edit
        </Button>
        <Button
          type="button"
          variant={view === 'preview' ? 'secondary' : 'ghost'}
          size="xs"
          className="dark:text-foreground/80"
          onClick={() => setView('preview')}
        >
          Preview
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="xs"
          disabled={!canDeleteActive}
          onClick={() => setDeletingId(workspace.activeId)}
          aria-label="Delete note"
        >
          <TrashIcon data-icon="inline-start" />
          Delete
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="icon-xs" aria-label="Notes backup">
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-0">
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
      </div>

      {saveFailed && (
        <div role="alert" className="flex shrink-0 items-center gap-2 text-xs text-destructive">
          <span className="min-w-0 flex-1">
            Not saved: browser storage is full or blocked. Download your notes before you close this
            panel or tab.
          </span>
          <Button type="button" variant="outline" size="xs" onClick={handleBackup}>
            Download
          </Button>
        </div>
      )}
      {unreadable.length > 0 && (
        <div role="status" className="flex shrink-0 items-center gap-2 text-xs">
          <span className="min-w-0 flex-1">
            Earlier notes could not be read. A copy of the data was kept.
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => downloadJson(unreadable.join('\n'), '0xviz-notes-unreadable')}
          >
            Download copy
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              deleteUnreadableNotes(workspaceId)
              setUnreadable([])
            }}
          >
            Delete copy
          </Button>
        </div>
      )}
      {importMessage && (
        <div role="status" className="flex shrink-0 items-center gap-2 text-xs">
          <span className="min-w-0 flex-1">{importMessage}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Dismiss message"
            onClick={() => setImportMessage(null)}
          >
            <XIcon />
          </Button>
        </div>
      )}

      {view === 'edit' ? (
        <Textarea
          value={activeContent}
          onChange={(event) => session.updateContent(workspace.activeId, event.target.value)}
          className="min-h-24 flex-1 font-mono text-xs"
          placeholder="# Title&#10;&#10;Write markdown…"
          spellCheck={false}
        />
      ) : (
        <div className="min-h-24 flex-1 overflow-auto">
          <div className={markdownClassName}>
            <Markdown>{activeContent}</Markdown>
          </div>
        </div>
      )}

      <Dialog open={deletingFile !== undefined} onOpenChange={() => setDeletingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete note?</DialogTitle>
            <DialogDescription>
              {deletingFile &&
                `“${getNoteTitle(workspace.contents[deletingFile.id] ?? '', deletingFile.name)}” will be deleted. This cannot be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setDeletingId(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                if (deletingFile) session.deleteNote(deletingFile.id)
                setDeletingId(null)
              }}
            >
              Delete note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Tabs>
  )
}
