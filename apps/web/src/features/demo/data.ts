import type { Locale } from "@/features/presentation/locale"

export type DemoFixture = {
  navigationLabel: string
  navigation: readonly {
    id: "overview" | "path" | "lesson" | "practice" | "evaluation"
    label: string
  }[]
  banner: { label: string; text: string; action: string }
  project: {
    eyebrow: string
    title: string
    goalLabel: string
    goal: string
    progress: string
    learnerLabel: string
    learner: readonly { label: string; value: string }[]
  }
  roadmap: {
    title: string
    description: string
    nodes: readonly {
      number: string
      title: string
      description: string
      state: "done" | "active" | "unlocked" | "locked"
    }[]
  }
  lesson: {
    eyebrow: string
    title: string
    introduction: string
    objectivesTitle: string
    objectives: readonly string[]
    sections: readonly { title: string; content: string }[]
    exampleTitle: string
    exampleDescription: string
    code: string
    checkTitle: string
    check: string
  }
  practice: {
    eyebrow: string
    title: string
    instruction: string
    requirementsTitle: string
    requirements: readonly string[]
    answerTitle: string
    answer: string
    submitted: string
    rubricTitle: string
    rubric: readonly { label: string; score: string; detail: string }[]
  }
  evaluation: {
    eyebrow: string
    title: string
    score: string
    passed: string
    feedbackTitle: string
    feedback: readonly string[]
    unlockTitle: string
    unlock: string
  }
  account: { title: string; description: string; action: string; cancel: string }
  footer: string
}

export const demoFixtures: Record<Locale, DemoFixture> = {
  en: {
    navigationLabel: "Demo navigation",
    navigation: [
      { id: "overview", label: "Overview" },
      { id: "path", label: "Learning path" },
      { id: "lesson", label: "Lesson" },
      { id: "practice", label: "Practice" },
      { id: "evaluation", label: "Evaluation" },
    ],
    banner: {
      label: "Prepared demo project",
      text: "Read a complete Waypoint learning loop. Nothing here is saved or sent to AI.",
      action: "Create an account to start your own path",
    },
    project: {
      eyebrow: "Python foundations · prepared project",
      title: "Build confidence with Python functions",
      goalLabel: "Learning goal",
      goal: "Write small, reusable Python functions that accept inputs, return useful values, and handle a simple edge case.",
      progress: "2 of 8 topics completed",
      learnerLabel: "Learner profile",
      learner: [
        { label: "Starting point", value: "New to Python; comfortable with variables and lists" },
        { label: "Time available", value: "4 sessions per week · 30 minutes" },
        { label: "Preferred practice", value: "Short coding tasks with clear feedback" },
      ],
    },
    roadmap: {
      title: "Your learning path",
      description: "One topic opens after the required practice has been validated.",
      nodes: [
        {
          number: "01",
          title: "Python values and variables",
          description: "Store and inspect simple data.",
          state: "done",
        },
        {
          number: "02",
          title: "Functions with inputs and returns",
          description: "Turn repeated steps into a clear function.",
          state: "active",
        },
        {
          number: "03",
          title: "Decisions with if statements",
          description: "Choose a result for an edge case.",
          state: "unlocked",
        },
        {
          number: "04",
          title: "Working with lists",
          description: "Collect and transform related values.",
          state: "locked",
        },
        {
          number: "05",
          title: "Loops for repeated work",
          description: "Process a list one item at a time.",
          state: "locked",
        },
        {
          number: "06",
          title: "Dictionaries for named data",
          description: "Model a small record.",
          state: "locked",
        },
        {
          number: "07",
          title: "Reading and writing files",
          description: "Persist a simple result.",
          state: "locked",
        },
        {
          number: "08",
          title: "A small command-line tool",
          description: "Combine the pieces in one useful script.",
          state: "locked",
        },
      ],
    },
    lesson: {
      eyebrow: "Current lesson · topic 02",
      title: "Functions with inputs and returns",
      introduction:
        "A function gives a repeated step a name. Inputs make it flexible; a return value makes its result available to the next line of your program.",
      objectivesTitle: "By the end of this lesson, you can",
      objectives: [
        "define a function with a descriptive name",
        "accept a value through a parameter",
        "return a result instead of only printing it",
      ],
      sections: [
        {
          title: "Inputs are parameters",
          content:
            "Parameters are names inside the function definition. When you call the function, you provide the real value as an argument. This lets one function work with many values.",
        },
        {
          title: "Returns keep the result usable",
          content:
            "print() shows something to a person, while return sends a value back to the code that called the function. A returned value can be stored, compared, or passed into another function.",
        },
      ],
      exampleTitle: "A small reusable formatter",
      exampleDescription:
        "This function accepts a name and returns a greeting. The caller decides what to do with the returned text.",
      code: 'def greeting(name: str) -> str:\n    return f"Hello, {name}!"\n\nmessage = greeting("Maya")\nprint(message)',
      checkTitle: "Quick check",
      check:
        "Why is return more useful than print() when another part of your program needs the value?",
    },
    practice: {
      eyebrow: "Submitted practice · attempt 1",
      title: "Write a safe total function",
      instruction:
        "Create a function named total_price that accepts price and quantity. Return price × quantity for a positive quantity. If quantity is zero or less, return 0.",
      requirementsTitle: "What the solution needs",
      requirements: [
        "Use the exact function name total_price.",
        "Accept price and quantity as parameters.",
        "Use return for both outcomes.",
        "Handle zero and negative quantities.",
      ],
      answerTitle: "Submitted answer",
      answer:
        "def total_price(price: float, quantity: int) -> float:\n    if quantity <= 0:\n        return 0\n    return price * quantity",
      submitted: "Submitted · evaluated in this prepared example",
      rubricTitle: "Rubric",
      rubric: [
        {
          label: "Function structure",
          score: "25 / 25",
          detail: "Clear name and both required parameters.",
        },
        {
          label: "Correct calculation",
          score: "30 / 30",
          detail: "Returns price × quantity for a positive quantity.",
        },
        { label: "Edge case", score: "25 / 25", detail: "Zero and negative quantities return 0." },
        {
          label: "Readable solution",
          score: "12 / 20",
          detail: "Readable and direct; a short docstring would improve it.",
        },
      ],
    },
    evaluation: {
      eyebrow: "Evaluation complete",
      title: "Practice passed",
      score: "92 / 100",
      passed: "Passed · required practice validated",
      feedbackTitle: "Feedback",
      feedback: [
        "Your parameters make the function reusable instead of hard-coding a value.",
        "The guard clause handles the requested edge case before the calculation runs.",
        "Next time, add a brief docstring to explain the unit of price.",
      ],
      unlockTitle: "Next topic unlocked",
      unlock:
        "Topic 03 · Decisions with if statements is now available because this practice passed validation.",
    },
    account: {
      title: "Start your own Waypoint",
      description:
        "This prepared project is read-only. Create an account to set a goal and work through a path built for you.",
      action: "Create account",
      cancel: "Keep exploring the demo",
    },
    footer: "Prepared for Build Week · no account, database reads, or AI requests in this demo.",
  },
  ru: {
    navigationLabel: "Навигация по демо",
    navigation: [
      { id: "overview", label: "Обзор" },
      { id: "path", label: "Маршрут" },
      { id: "lesson", label: "Урок" },
      { id: "practice", label: "Практика" },
      { id: "evaluation", label: "Проверка" },
    ],
    banner: {
      label: "Подготовленный демо-проект",
      text: "Посмотрите полный учебный цикл Waypoint. Здесь ничего не сохраняется и не отправляется в AI.",
      action: "Создать аккаунт и начать свой маршрут",
    },
    project: {
      eyebrow: "Основы Python · подготовленный проект",
      title: "Уверенно работать с функциями Python",
      goalLabel: "Учебная цель",
      goal: "Писать небольшие переиспользуемые функции Python: принимать входные данные, возвращать полезный результат и обрабатывать простой крайний случай.",
      progress: "2 из 8 тем завершены",
      learnerLabel: "Профиль ученика",
      learner: [
        {
          label: "Стартовая точка",
          value: "Начинает Python; уверенно работает с переменными и списками",
        },
        { label: "Время на обучение", value: "4 занятия в неделю · по 30 минут" },
        { label: "Предпочтение", value: "Короткие задачи с понятной обратной связью" },
      ],
    },
    roadmap: {
      title: "Учебный маршрут",
      description: "Следующая тема открывается после проверки обязательной практики.",
      nodes: [
        {
          number: "01",
          title: "Значения и переменные Python",
          description: "Сохраняем и рассматриваем простые данные.",
          state: "done",
        },
        {
          number: "02",
          title: "Функции с параметрами и return",
          description: "Превращаем повторяющийся шаг в понятную функцию.",
          state: "active",
        },
        {
          number: "03",
          title: "Условия if",
          description: "Выбираем результат для крайнего случая.",
          state: "unlocked",
        },
        {
          number: "04",
          title: "Работа со списками",
          description: "Собираем и преобразуем связанные значения.",
          state: "locked",
        },
        {
          number: "05",
          title: "Циклы для повторяющихся действий",
          description: "Обрабатываем список по одному элементу.",
          state: "locked",
        },
        {
          number: "06",
          title: "Словари для именованных данных",
          description: "Описываем небольшую запись.",
          state: "locked",
        },
        {
          number: "07",
          title: "Чтение и запись файлов",
          description: "Сохраняем простой результат.",
          state: "locked",
        },
        {
          number: "08",
          title: "Небольшой инструмент командной строки",
          description: "Соединяем элементы в полезном скрипте.",
          state: "locked",
        },
      ],
    },
    lesson: {
      eyebrow: "Текущий урок · тема 02",
      title: "Функции с параметрами и return",
      introduction:
        "Функция даёт имя повторяющемуся действию. Параметры делают её гибкой, а return передаёт результат следующей строке программы.",
      objectivesTitle: "После урока вы сможете",
      objectives: [
        "объявлять функцию с понятным именем",
        "принимать значение через параметр",
        "возвращать результат, а не только выводить его",
      ],
      sections: [
        {
          title: "Входные данные — параметры",
          content:
            "Параметры — это имена в объявлении функции. При вызове функции вы передаёте в них фактические значения. Поэтому одна функция работает с разными данными.",
        },
        {
          title: "Return сохраняет результат доступным",
          content:
            "print() показывает значение человеку, а return передаёт его коду, который вызвал функцию. Возвращённое значение можно сохранить, сравнить или передать другой функции.",
        },
      ],
      exampleTitle: "Небольшой переиспользуемый форматтер",
      exampleDescription:
        "Функция получает имя и возвращает приветствие. Вызывающий код сам решает, что делать с полученной строкой.",
      code: 'def greeting(name: str) -> str:\n    return f"Привет, {name}!"\n\nmessage = greeting("Майя")\nprint(message)',
      checkTitle: "Проверьте себя",
      check: "Почему return полезнее print(), если значение нужно другой части программы?",
    },
    practice: {
      eyebrow: "Отправленная практика · попытка 1",
      title: "Напишите безопасную функцию суммы",
      instruction:
        "Создайте функцию total_price с параметрами price и quantity. При положительном quantity она возвращает price × quantity. Если quantity равен нулю или меньше нуля, функция возвращает 0.",
      requirementsTitle: "Что требуется от решения",
      requirements: [
        "Используйте точное имя total_price.",
        "Примите price и quantity как параметры.",
        "Используйте return в обоих исходах.",
        "Обработайте нулевое и отрицательное quantity.",
      ],
      answerTitle: "Отправленный ответ",
      answer:
        "def total_price(price: float, quantity: int) -> float:\n    if quantity <= 0:\n        return 0\n    return price * quantity",
      submitted: "Отправлено · проверено в подготовленном примере",
      rubricTitle: "Критерии проверки",
      rubric: [
        {
          label: "Структура функции",
          score: "25 / 25",
          detail: "Понятное имя и оба обязательных параметра.",
        },
        {
          label: "Верное вычисление",
          score: "30 / 30",
          detail: "Для положительного quantity возвращается price × quantity.",
        },
        {
          label: "Крайний случай",
          score: "25 / 25",
          detail: "При нулевом и отрицательном quantity возвращается 0.",
        },
        {
          label: "Читаемость решения",
          score: "12 / 20",
          detail: "Решение понятное и прямое; его улучшит короткий docstring.",
        },
      ],
    },
    evaluation: {
      eyebrow: "Проверка завершена",
      title: "Практика пройдена",
      score: "92 / 100",
      passed: "Пройдено · обязательная практика подтверждена",
      feedbackTitle: "Обратная связь",
      feedback: [
        "Параметры делают функцию переиспользуемой: в ней нет жёстко заданного значения.",
        "Защитная проверка обрабатывает требуемый крайний случай до вычисления.",
        "В следующий раз добавьте короткий docstring с единицами измерения price.",
      ],
      unlockTitle: "Следующая тема открыта",
      unlock: "Тема 03 · Условия if теперь доступна, потому что практика прошла проверку.",
    },
    account: {
      title: "Начните свой путь в Waypoint",
      description:
        "Этот подготовленный проект доступен только для просмотра. Создайте аккаунт, чтобы поставить цель и двигаться по своему маршруту.",
      action: "Создать аккаунт",
      cancel: "Продолжить смотреть демо",
    },
    footer:
      "Подготовлено для Build Week · в демо нет аккаунта, чтения базы данных или AI-запросов.",
  },
}
