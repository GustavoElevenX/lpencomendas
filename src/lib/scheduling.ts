import type { PublicSettings } from './types';
export function eventInstant(date: string, time: string) {
  return new Date(`${date}T${time}:00-03:00`);
}
export function validateSchedule(
  schedule: {
    date: string;
    time: string;
    mode: 'pickup' | 'delivery';
    storeId: string;
    district: string;
  },
  settings: Pick<
    PublicSettings,
    | 'minLeadHours'
    | 'campaignEnd'
    | 'blockedDates'
    | 'holidays'
    | 'hours'
    | 'specialHours'
    | 'stores'
  >,
  now = new Date(),
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(schedule.date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.time)
  )
    throw new Error('Informe uma data e um horário válidos.');
  const event = eventInstant(schedule.date, schedule.time);
  const calendarDate = new Date(`${schedule.date}T12:00:00Z`);
  if (
    !Number.isFinite(event.getTime()) ||
    !Number.isFinite(calendarDate.getTime()) ||
    calendarDate.toISOString().slice(0, 10) !== schedule.date
  )
    throw new Error('Data inválida.');
  if (event.getTime() - now.getTime() < Math.max(48, settings.minLeadHours) * 3600000)
    throw new Error(
      'Precisamos de pelo menos 48 horas corridas de antecedência. Escolha outra data.',
    );
  if (settings.campaignEnd && event > new Date(settings.campaignEnd))
    throw new Error('A data está fora do período de encomendas.');
  if (
    settings.blockedDates.includes(schedule.date) ||
    (settings.holidays.includes(schedule.date) && !settings.specialHours[schedule.date])
  )
    throw new Error('Esta data não está disponível. Escolha outra.');
  if (
    schedule.mode === 'pickup' &&
    !settings.stores.some((s) => s.id === schedule.storeId && s.active && s.approved)
  )
    throw new Error('Selecione uma unidade validada pela equipe.');
  const day = String(new Date(`${schedule.date}T12:00:00-03:00`).getUTCDay());
  const intervals = settings.specialHours[schedule.date] ?? settings.hours[day];
  if (intervals && !intervals.some((h) => schedule.time >= h.start && schedule.time < h.end))
    throw new Error('Horário fora do atendimento configurado. Escolha outro horário.');
  return event.toISOString();
}
