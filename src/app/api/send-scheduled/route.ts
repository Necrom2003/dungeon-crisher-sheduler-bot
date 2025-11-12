import { NextResponse } from 'next/server';
import { Bot } from 'grammy';

export async function GET() {
  const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!);
  // Здесь логика: загрузи задачи из БД, отправь overdue
  // Пример: scheduledTasks.forEach(task => sendScheduledMessage(task));
  await bot.api.sendMessage(406695382, 'Крон сработал!'); // Тест
  return NextResponse.json({ ok: true });
}