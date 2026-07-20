"use client"

import { Ellipsis, Pause, Pencil, RotateCcw, Trash2, Archive } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import type { LearningProject } from "@learn2future/database"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@learn2future/ui/components/ui/alert-dialog"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@learn2future/ui/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@learn2future/ui/components/ui/dropdown-menu"

import {
  archiveProjectAction,
  deleteProjectAction,
  pauseProjectAction,
  restoreProjectAction,
} from "../actions"
import { projectToFormValues } from "../project.types"
import { ProjectForm } from "./project-form"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

export function ProjectActions({ project, locale }: { project: LearningProject; locale: Locale }) {
  const copy = getLearnerMessages(locale).project
  const errors = getLearnerMessages(locale).errors
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  async function runAction(action: () => ReturnType<typeof pauseProjectAction>) {
    const result = await action()
    if (result.status === "error") toast.error(errors[result.code === "AUTH_SESSION_EXPIRED" ? "session" : result.code === "PROJECT_NOT_FOUND" ? "projectUnavailable" : result.code === "PROJECT_ID_INVALID" ? "invalidProject" : "stateFailed"])
    else toast.success(errors[result.code === "PROJECT_PAUSED" ? "projectPaused" : result.code === "PROJECT_ARCHIVED" ? "projectArchived" : result.code === "PROJECT_RESTORED" ? "projectRestored" : "projectDeleted"])
  }

  return (
    <div className="flex items-center gap-2">
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Pencil />
            {copy.edit}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{copy.editTitle}</DialogTitle>
            <DialogDescription>{copy.editDescription}</DialogDescription>
          </DialogHeader>
          <ProjectForm
            projectId={project.id}
            initialValues={projectToFormValues(project)}
            onSuccess={() => setEditOpen(false)}
            locale={locale}
          />
        </DialogContent>
      </Dialog>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label={copy.actions}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {project.status === "archived" ? (
            <DropdownMenuItem
              onSelect={() => void runAction(() => restoreProjectAction(project.id))}
            >
              <RotateCcw />
              {copy.restore}
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem
                disabled={project.status === "completed"}
                onSelect={() => void runAction(() => pauseProjectAction(project.id))}
              >
                <Pause />
                {copy.pause}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => void runAction(() => archiveProjectAction(project.id))}
              >
                <Archive />
                {copy.archive}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogTrigger asChild>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={(event) => event.preventDefault()}
              >
                <Trash2 />
                {copy.delete}
              </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{copy.deleteTitle}</AlertDialogTitle>
                <AlertDialogDescription>
                  {copy.deleteDescription}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => void runAction(() => deleteProjectAction(project.id))}
                >
                  {copy.delete}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
