import { Bot, webhookCallback } from 'grammy';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw new Error('TELEGRAM_BOT_TOKEN environment variable not found.');

const bot = new Bot(token);

// Обработчик текстовых сообщений (echo-бот)
bot.on('message:text', async (ctx) => {
  await ctx.reply(`Ты сказал: ${ctx.message.text}`);
});

// Экспорт POST-обработчика для webhook
export const POST = webhookCallback(bot, 'std/http');