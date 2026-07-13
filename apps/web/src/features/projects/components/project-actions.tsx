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

export function ProjectActions({ project }: { project: LearningProject }) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  async function runAction(action: () => ReturnType<typeof pauseProjectAction>) {
    const result = await action()
    if (result.status === "error") toast.error(result.message)
    else toast.success(result.message)
  }

  return (
    <div className="flex items-center gap-2">
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Pencil />
            Редактировать
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактировать проект</DialogTitle>
            <DialogDescription>Измените исходную цель и параметры обучения.</DialogDescription>
          </DialogHeader>
          <ProjectForm
            projectId={project.id}
            initialValues={projectToFormValues(project)}
            onSuccess={() => setEditOpen(false)}
          />
        </DialogContent>
      </Dialog>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Действия с проектом">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {project.status === "archived" ? (
            <DropdownMenuItem
              onSelect={() => void runAction(() => restoreProjectAction(project.id))}
            >
              <RotateCcw />
              Восстановить
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem
                disabled={project.status === "completed"}
                onSelect={() => void runAction(() => pauseProjectAction(project.id))}
              >
                <Pause />
                Поставить на паузу
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => void runAction(() => archiveProjectAction(project.id))}
              >
                <Archive />
                Архивировать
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
                Удалить
              </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Удалить проект?</AlertDialogTitle>
                <AlertDialogDescription>
                  Проект будет скрыт из интерфейса. Это soft delete без удаления данных из базы.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Отмена</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => void runAction(() => deleteProjectAction(project.id))}
                >
                  Удалить
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
