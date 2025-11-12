import { Bot, webhookCallback } from 'grammy';
import cron from 'node-cron';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw new Error('TELEGRAM_BOT_TOKEN environment variable not found.');

const bot = new Bot(token);

// Хранение задач в памяти (массив { id: string, chatId: number, message: string, cron: string })
const scheduledTasks: { id: string; chatId: number; message: string; cron: string }[] = [];

// Функция для отправки по расписанию
const sendScheduledMessage = async (task: { chatId: number; message: string }) => {
  try {
    await bot.api.sendMessage(task.chatId, task.message);
    console.log(`Отправлено расписание: ${task.message} в чат ${task.chatId}`);
  } catch (error) {
    console.error('Ошибка отправки:', error);
  }
};

// Обработчик команды /schedule
bot.command('schedule', async (ctx) => {
  const args = ctx.message?.text?.split(' ').slice(1) || [];
  if (args.length < 2) {
    return ctx.reply('Использование: /schedule "Сообщение" "cron-выражение"\nПример: /schedule "Напоминание о данже!" "0 18 * * *"\nCron: https://crontab.guru/');
  }

  const message = args.slice(0, -1).join(' '); // Всё кроме последнего — сообщение
  const cronExpression = args[args.length - 1]; // Последний аргумент — cron

  try {
    // Тестируем cron-выражение
    cron.validate(cronExpression);
  } catch {
    return ctx.reply('Неверное cron-выражение! Проверь на https://crontab.guru/');
  }

  const taskId = Date.now().toString(); // Простой ID
  const newTask = { id: taskId, chatId: ctx.chat.id, message, cron: cronExpression };

  // Добавляем задачу
  scheduledTasks.push(newTask);

  // Запускаем cron-джоб для этой задачи
  cron.schedule(cronExpression, () => sendScheduledMessage({ chatId: newTask.chatId, message: newTask.message }), {
    scheduled: true,
    timezone: 'Europe/Moscow', // Укажи свой таймзон (для России)
  });

  await ctx.reply(`Задача "${message}" запланирована по расписанию: ${cronExpression}\nID: ${taskId}`);
});

// Обработчик /list для просмотра задач (опционально)
bot.command('list', async (ctx) => {
  const userTasks = scheduledTasks.filter(task => task.chatId === ctx.chat.id);
  if (userTasks.length === 0) {
    return ctx.reply('У тебя нет запланированных задач.');
  }

  const list = userTasks.map(task => `${task.id}: "${task.message}" (${task.cron})`).join('\n');
  await ctx.reply(`Твои задачи:\n${list}`);
});

// Обработчик /delete для удаления (опционально, но cron не остановится — для простоты)
bot.command('delete', async (ctx) => {
  const args = ctx.message?.text?.split(' ').slice(1) || [];
  if (args.length !== 1) {
    return ctx.reply('Использование: /delete <ID задачи>');
  }

  const taskId = args[0];
  const index = scheduledTasks.findIndex(task => task.id === taskId && task.chatId === ctx.chat.id);
  if (index === -1) {
    return ctx.reply('Задача не найдена.');
  }

  scheduledTasks.splice(index, 1);
  await ctx.reply(`Задача ${taskId} удалена.`);
});

// Существующий echo-обработчик (оставляем)
bot.on('message:text', async (ctx) => {
  if (ctx.message?.text?.startsWith('/')) return; // Игнорируем команды
  await ctx.reply(`Ты сказал: ${ctx.message.text}`);
});

// Экспорт webhook
export const POST = webhookCallback(bot, 'std/http');