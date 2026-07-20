import type { Locale } from "./config"

/** Learner-facing copy. Persisted learner and AI content is intentionally not included. */
const ru = {
  project: {
    back: "К направлениям", newGoal: "Новая цель", createTitle: "Расскажите, чему хотите научиться",
    createDescription: "Сохраните цель и исходные условия. Затем наставник задаст несколько вопросов, чтобы подготовить ваш учебный маршрут.",
    title: "Название направления", titlePlaceholder: "Например, Python для веб-разработки", goal: "Чему хотите научиться?",
    goalPlaceholder: "Опишите желаемый результат и зачем он вам нужен.", goalHint: "От 10 до 1000 символов. Сначала сохраним цель, затем уточним детали маршрута.",
    direction: "Направление", level: "Ваш текущий уровень", weeklyHours: "Времени в неделю", weeklyHoursHint: "В часах — это поможет подобрать комфортный темп.",
    saving: "Сохраняем…", saveAndContinue: "Сохранить и продолжить", saveChanges: "Сохранить изменения",
    edit: "Редактировать", editTitle: "Редактировать проект", editDescription: "Измените исходную цель и параметры обучения.",
    actions: "Действия с проектом", restore: "Восстановить", pause: "Поставить на паузу", archive: "Архивировать", delete: "Удалить", deleteTitle: "Удалить проект?", deleteDescription: "Проект будет скрыт из интерфейса. Данные останутся в базе.", cancel: "Отмена",
    directionUndecided: "Определим позже", directionWeb: "Веб-разработка", levelBeginner: "Начинаю с нуля", levelFoundations: "Знаю основы", levelSmallProjects: "Делал небольшие проекты",
    unavailable: "Не указано", updated: "Обновлено", progress: "Прогресс", continueLearning: "Продолжите обучение", directionPending: "Направление уточняется", levelPending: "Уровень уточняется",
  },
  setup: {
    title: "Настроим обучение под вашу цель", description: "Учебный помощник изучит цель и задаст несколько уточняющих вопросов.", start: "Начать настройку", studying: "Изучаем цель…", questionsReady: "Вопросы подготовлены.", answersSaved: "Ответы сохранены.", profileReady: "Профиль обучения готов.",
    clarifyGoal: "Нужно уточнить цель", questionsFailed: "Не удалось подготовить вопросы", clarifyDescription: "Сначала сделаем цель понятной и реалистичной, а затем продолжим настройку.", failedDescription: "Ваши данные сохранены. Можно повторить попытку позже.", recommendation: "Рекомендация", unavailable: "Проверка временно недоступна", suggestedGoal: "Предлагаемая формулировка", editGoal: "Изменить цель", retry: "Повторить попытку", retrying: "Повторяем…", noQuestions: "Вопросы недоступны", noQuestionsDescription: "Запустите подготовку вопросов ещё раз.",
    previous: "Назад", next: "Далее", save: "Сохранить", complete: "Завершить настройку", question: "Вопрос", of: "из", answer: "Ваш ответ", selectAnswer: "Выберите вариант", required: "Это поле обязательно", profile: "Ваш профиль обучения", generateRoute: "Подготовить маршрут",
  },
  roadmap: {
    setupFirst: "Сначала уточните цель обучения", setupFirstDescription: "Ответьте на несколько вопросов — затем наставник подготовит последовательный план.", continueSetup: "Продолжить настройку", empty: "Учебный маршрут ещё не создан", emptyDescription: "Наставник учтёт цель, уровень и доступное время. Темы будут появляться по мере обучения.", generate: "Подготовить учебный маршрут", generating: "Подготавливаем маршрут…", failed: "Не удалось подготовить учебный маршрут", confirm: "Подтвердить маршрут", actions: "Действия с маршрутом", viewDiagram: "Посмотреть схему", regenerate: "Подготовить новую версию", completedStages: "Пройдено этапов", current: "Сейчас", allCompleted: "Все этапы завершены", remaining: "Осталось около", stages: "Этапы обучения", stagesDescription: "Каждая следующая тема открывается после проверки практического задания.", diagram: "Схема учебного маршрута", regenerateTitle: "Подготовить новую версию маршрута?", regenerateDescription: "Текущая версия останется в истории. Новая будет составлена на основе вашей учебной цели.", acceptTitle: "Подтвердить учебный маршрут?", acceptDescription: "После подтверждения направление станет активным, а первая тема откроется для обучения.", returnToReview: "Вернуться к проверке", lockedDescription: "Сначала завершите обязательные предыдущие темы.", open: "Открыть", start: "Начать обучение", stage: "Этап", about: "Около", typeTheory: "Основы", typePractice: "Практика", typeProject: "Итоговая работа", typeCheckpoint: "Проверка знаний",
  },
  errors: {
    validation: "Проверьте заполненные поля проекта.", session: "Сессия истекла. Войдите снова.", projectUnavailable: "Проект не найден или недоступен.", invalidProject: "Некорректный идентификатор проекта.", saveFailed: "Не удалось сохранить изменения. Повторите попытку позже.", stateFailed: "Не удалось изменить состояние проекта.", projectCreated: "Проект создан.", projectUpdated: "Изменения сохранены.", projectPaused: "Проект поставлен на паузу.", projectArchived: "Проект перемещён в архив.", projectRestored: "Проект восстановлен как черновик.", projectDeleted: "Проект удалён.", profileValidation: "Проверьте данные профиля.", profileSaveFailed: "Не удалось сохранить профиль. Повторите попытку позже.", profileSaved: "Профиль сохранён.",
  },
  theme: { label: "Оформление", change: "Изменить тему", light: "Светлая", dark: "Тёмная", system: "Как в системе" },
} as const

type LearnerDictionary = { [Section in keyof typeof ru]: { [Key in keyof (typeof ru)[Section]]: string } }

const en: LearnerDictionary = {
  project: {
    back: "Back to directions", newGoal: "New goal", createTitle: "Tell us what you want to learn", createDescription: "Save your goal and starting point. Your mentor will then ask a few questions to prepare a learning route.",
    title: "Direction name", titlePlaceholder: "For example, Python for web development", goal: "What do you want to learn?", goalPlaceholder: "Describe the outcome you want and why it matters to you.", goalHint: "10 to 1000 characters. We will save your goal first, then clarify the route details.",
    direction: "Direction", level: "Your current level", weeklyHours: "Time per week", weeklyHoursHint: "In hours — this helps choose a comfortable pace.", saving: "Saving…", saveAndContinue: "Save and continue", saveChanges: "Save changes",
    edit: "Edit", editTitle: "Edit project", editDescription: "Update your original goal and learning preferences.", actions: "Project actions", restore: "Restore", pause: "Pause", archive: "Archive", delete: "Delete", deleteTitle: "Delete project?", deleteDescription: "The project will be hidden from the interface. Its data remains in the database.", cancel: "Cancel",
    directionUndecided: "Decide later", directionWeb: "Web development", levelBeginner: "Starting from scratch", levelFoundations: "Know the basics", levelSmallProjects: "Built small projects", unavailable: "Not specified", updated: "Updated", progress: "Progress", continueLearning: "Continue learning", directionPending: "Direction is being clarified", levelPending: "Level is being clarified",
  },
  setup: {
    title: "Let's tailor learning to your goal", description: "Your learning assistant will review the goal and ask a few clarifying questions.", start: "Start setup", studying: "Reviewing your goal…", questionsReady: "Questions are ready.", answersSaved: "Answers saved.", profileReady: "Learning profile is ready.", clarifyGoal: "Your goal needs clarification", questionsFailed: "We couldn't prepare questions", clarifyDescription: "Let's make the goal clear and realistic first, then continue setup.", failedDescription: "Your data is saved. You can try again later.", recommendation: "Recommendation", unavailable: "Checking is temporarily unavailable", suggestedGoal: "Suggested wording", editGoal: "Edit goal", retry: "Try again", retrying: "Trying again…", noQuestions: "Questions are unavailable", noQuestionsDescription: "Start question preparation again.", previous: "Back", next: "Next", save: "Save", complete: "Finish setup", question: "Question", of: "of", answer: "Your answer", selectAnswer: "Select an option", required: "This field is required", profile: "Your learning profile", generateRoute: "Prepare route",
  },
  roadmap: {
    setupFirst: "Clarify your learning goal first", setupFirstDescription: "Answer a few questions, then your mentor will prepare a sequential plan.", continueSetup: "Continue setup", empty: "Your learning route has not been created yet", emptyDescription: "Your mentor will account for your goal, level, and available time. Topics will appear as you learn.", generate: "Prepare learning route", generating: "Preparing route…", failed: "We couldn't prepare the learning route", confirm: "Confirm route", actions: "Route actions", viewDiagram: "View diagram", regenerate: "Prepare a new version", completedStages: "Stages completed", current: "Now", allCompleted: "All stages are complete", remaining: "About remaining", stages: "Learning stages", stagesDescription: "Each next topic unlocks after its practice task is validated.", diagram: "Learning route diagram", regenerateTitle: "Prepare a new route version?", regenerateDescription: "The current version will stay in history. The new version will be based on your learning goal.", acceptTitle: "Confirm the learning route?", acceptDescription: "After confirmation, the direction becomes active and the first topic unlocks.", returnToReview: "Return to review", lockedDescription: "Complete the required previous topics first.", open: "Open", start: "Start learning", stage: "Stage", about: "About", typeTheory: "Foundation", typePractice: "Practice", typeProject: "Final project", typeCheckpoint: "Knowledge check",
  },
  errors: {
    validation: "Check the project fields.", session: "Your session has expired. Sign in again.", projectUnavailable: "The project was not found or is unavailable.", invalidProject: "Invalid project identifier.", saveFailed: "We couldn't save your changes. Try again later.", stateFailed: "We couldn't change the project state.", projectCreated: "Project created.", projectUpdated: "Changes saved.", projectPaused: "Project paused.", projectArchived: "Project moved to archive.", projectRestored: "Project restored as a draft.", projectDeleted: "Project deleted.", profileValidation: "Check your profile details.", profileSaveFailed: "We couldn't save your profile. Try again later.", profileSaved: "Profile saved.",
  },
  theme: { label: "Appearance", change: "Change theme", light: "Light", dark: "Dark", system: "System" },
}

export const learnerMessages = { ru, en } as const satisfies Record<Locale, LearnerDictionary>
export function getLearnerMessages(locale: Locale) { return learnerMessages[locale] }
