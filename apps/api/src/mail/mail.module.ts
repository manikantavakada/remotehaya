import { Global, Injectable, Logger, Module } from '@nestjs/common';
import type { EmailMessage, EmailSendResult, MailProvider } from '@remotehaya/email';
import nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MailService implements MailProvider {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(message: EmailMessage, meta?: { userId?: string; template?: string }): Promise<EmailSendResult> {
    const from = message.from ?? process.env.MAIL_FROM ?? 'RemoteHaya <no-reply@remotehaya.example.com>';
    const host = process.env.SMTP_HOST;

    if (!host) {
      this.logger.warn(`SMTP_HOST not set; skipping network send for template=${meta?.template ?? 'generic'}`);
      return { messageId: 'local-skipped', accepted: false };
    }

    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 1025),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? '' }
        : undefined,
    });

    const logRow = await this.prisma.emailLog.create({
      data: {
        userId: meta?.userId ?? null,
        template: meta?.template ?? 'generic',
        toEmail: message.to,
        status: 'QUEUED',
      },
    });

    try {
      const info = await transporter.sendMail({
        from,
        to: message.to,
        replyTo: message.replyTo,
        subject: message.subject,
        html: message.html,
        text: message.text,
        attachments: message.attachments,
      });

      await this.prisma.emailLog.update({
        where: { id: logRow.id },
        data: {
          status: 'SENT',
          providerId: info.messageId,
          sentAt: new Date(),
        },
      });

      return { messageId: info.messageId, accepted: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown SMTP error';
      await this.prisma.emailLog.update({
        where: { id: logRow.id },
        data: { status: 'FAILED', error: msg },
      });
      throw err;
    }
  }
}

@Global()
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
