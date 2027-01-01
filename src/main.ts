import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function start() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useStaticAssets('public');
  // No login, so only this computer can open the page.
  await app.listen(3000, '127.0.0.1');
  console.log('Open http://localhost:3000');
}

start();
