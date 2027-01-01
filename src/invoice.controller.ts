import {
  BadGatewayException, BadRequestException, Body, Controller, Get, Post, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { checkInvoice, cleanInvoice, type Invoice } from './checks';
import { isAlreadySaved, listInvoices, saveInvoice } from './db';
import { readInvoice, type PhotoType } from './reader';

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

@Controller()
export class InvoiceController {
  @Post('read')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_SIZE } }))
  async read(@UploadedFile() photo?: Express.Multer.File) {
    if (!photo || !['image/jpeg', 'image/png'].includes(photo.mimetype)) {
      throw new BadRequestException('Please choose a JPG or PNG photo.');
    }
    const invoice = await this.askClaude(photo);
    return { invoice, errors: this.getErrors(invoice) };
  }

  @Post('check')
  check(@Body() body: unknown) {
    const invoice = cleanInvoice(body);
    return { invoice, errors: this.getErrors(invoice) };
  }

  // Never trust the browser: run the checks again before saving.
  @Post('save')
  save(@Body() body: unknown) {
    const invoice = cleanInvoice(body);
    const errors = this.getErrors(invoice);
    if (errors.length === 0) saveInvoice(invoice);
    return { invoice, errors };
  }

  @Get('invoices')
  list() {
    return listInvoices();
  }

  private getErrors(invoice: Invoice): string[] {
    return checkInvoice(invoice, isAlreadySaved(invoice));
  }

  private async askClaude(photo: Express.Multer.File): Promise<Invoice> {
    try {
      return await readInvoice(photo.buffer, photo.mimetype as PhotoType);
    } catch (error) {
      console.error(error); // the details stay on the server
      throw new BadGatewayException('Claude could not read the photo. The reason is in the terminal.');
    }
  }
}
