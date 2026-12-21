export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: string;
  replyTo?: string;
  attachments?: Array<{
    filename: string;
    content: string | Buffer;
    contentType: string;
  }>;
}

export interface EmailSendResult {
  messageId: string;
  accepted: boolean;
}

/**
 * Provider-agnostic email delivery contract.
 * Swap between SMTP (Mailpit / self-hosted / free-tier relay) or API providers
 * without touching business logic.
 */
export interface MailProvider {
  send(message: EmailMessage): Promise<EmailSendResult>;
}
