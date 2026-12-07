import {
  ChatIcon,
  FlameIcon,
  PumpkinIcon,
  SparkleIcon,
} from "@/app/components/icons";

const features = [
  {
    icon: ChatIcon,
    title: "Личные диалоги",
    text: "Фото, видео, реакции и удаление сообщений — как в мессенджере.",
  },
  {
    icon: FlameIcon,
    title: "Шифрование сообщений",
    text: "Полная безопасность при общении.",
  },
  {
    icon: SparkleIcon,
    title: "Свой профиль",
    text: "Аватар, био и счётчики. Для авторов — подтверждённая галочка.",
  },
  {
    icon: PumpkinIcon,
    title: "Возможность кастомизации",
    text: "Полная смена цветов, прозрачности интерфейса под свой вкус.",
  },
];

/** Пояснительный блок справа от формы входа и регистрации. */
export function AuthAside() {
  return (
    <aside className="relative order-2 overflow-hidden rounded-[28px] border border-line/60 bg-panel/40 p-5 backdrop-blur-sm sm:p-7 lg:rounded-[32px] xl:p-9">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent/[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-violet/[0.06] blur-3xl"
      />

      <p className="relative flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
        <span className="animate-flicker">✦</span> Pulse
      </p>
      <h2 className="relative mt-3 font-display text-[30px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink sm:text-[34px] xl:text-[38px]">
        Социальная сеть с открытым исходным кодом.
      </h2>
      <p className="relative mt-3 max-w-[48ch] text-[13px] leading-6 text-muted">
        Pulse — это социальная сеть и мессенджер: публикуйте мысли в ленте,
        следите за друзьями и продолжайте разговор в личных сообщениях. Без
        лишнего шума.
      </p>

      <ul className="relative mt-6 grid gap-2.5 sm:grid-cols-2">
        {features.map(({ icon: Icon, title, text }) => (
          <li
            key={title}
            className="rounded-2xl border border-line/60 bg-white/[0.02] p-3.5"
          >
            <span className="flex items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-line/70 bg-white/[0.03] text-accent">
                <Icon size={15} />
              </span>
              <span className="text-[12.5px] font-semibold text-ink">
                {title}
              </span>
            </span>
            <p className="mt-2 text-[11.5px] leading-5 text-muted">{text}</p>
          </li>
        ))}
      </ul>

      <p className="relative mt-6 flex items-center gap-2 text-[11.5px] text-faint">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-moss"
        />
        Бесплатно и без рекламы.
      </p>
    </aside>
  );
}
