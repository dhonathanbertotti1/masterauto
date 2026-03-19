import { Client, LocalAuth, Message } from 'whatsapp-web.js';
import qrcode from 'qrcode';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { toWhatsAppId } from '../utils/phone.util';

export type WaStatus = 'INITIALIZING' | 'QR_READY' | 'CONNECTED' | 'DISCONNECTED' | 'AUTH_FAILURE';

class WhatsAppService {
  private client: Client | null = null;
  private _status: WaStatus = 'DISCONNECTED';
  private _qrCode: string | null = null; // base64 PNG
  private _qrString: string | null = null; // raw QR string
  private _isInitializing = false;

  // ──────────────────────────────────────────────
  // Getters
  // ──────────────────────────────────────────────
  get status(): WaStatus {
    return this._status;
  }

  get qrCode(): string | null {
    return this._qrCode;
  }

  get qrString(): string | null {
    return this._qrString;
  }

  get isConnected(): boolean {
    return this._status === 'CONNECTED';
  }

  // ──────────────────────────────────────────────
  // Initialize
  // ──────────────────────────────────────────────
  async initialize(): Promise<void> {
    if (this._isInitializing) {
      logger.warn('WhatsApp client is already initializing');
      return;
    }

    if (this.client) {
      logger.info('WhatsApp client already exists, destroying before re-init');
      await this.destroy();
    }

    this._isInitializing = true;
    this._status = 'INITIALIZING';
    this._qrCode = null;
    this._qrString = null;

    logger.info('Initializing WhatsApp client...');

    this.client = new Client({
      authStrategy: new LocalAuth({
        dataPath: env.WA_SESSION_PATH,
      }),
      puppeteer: {
        headless: env.WA_HEADLESS,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
        ],
      },
    });

    this.registerEvents();

    try {
      await this.client.initialize();
    } catch (err) {
      logger.error('Failed to initialize WhatsApp client', { err });
      this._status = 'DISCONNECTED';
      this._isInitializing = false;
    }
  }

  // ──────────────────────────────────────────────
  // Events
  // ──────────────────────────────────────────────
  private registerEvents(): void {
    if (!this.client) return;

    this.client.on('qr', async (qr: string) => {
      this._status = 'QR_READY';
      this._qrString = qr;
      this._isInitializing = false;

      // Convert to base64 PNG for API response
      try {
        this._qrCode = await qrcode.toDataURL(qr);
        logger.info('QR Code generated — scan with WhatsApp');
      } catch (err) {
        logger.error('Failed to generate QR Code image', { err });
      }
    });

    this.client.on('ready', () => {
      this._status = 'CONNECTED';
      this._qrCode = null;
      this._qrString = null;
      this._isInitializing = false;
      logger.info('✅ WhatsApp client is READY');
    });

    this.client.on('authenticated', () => {
      logger.info('WhatsApp client authenticated');
    });

    this.client.on('auth_failure', (msg: string) => {
      this._status = 'AUTH_FAILURE';
      this._isInitializing = false;
      logger.error('WhatsApp auth failure', { msg });
    });

    this.client.on('disconnected', async (reason: string) => {
      this._status = 'DISCONNECTED';
      this._isInitializing = false;
      logger.warn('WhatsApp client disconnected', { reason });
      // Auto-reconnect after 10 seconds
      setTimeout(() => {
        logger.info('Attempting WhatsApp reconnect...');
        this.initialize().catch((err) =>
          logger.error('Reconnect failed', { err }),
        );
      }, 10_000);
    });

    this.client.on('message', (msg: Message) => {
      logger.debug('Incoming WhatsApp message', {
        from: msg.from,
        body: msg.body.substring(0, 100),
      });
    });
  }

  // ──────────────────────────────────────────────
  // Send message
  // ──────────────────────────────────────────────
  async sendMessage(phone: string, message: string): Promise<string | null> {
    if (!this.client || !this.isConnected) {
      throw new Error('WhatsApp client is not connected');
    }

    const jid = toWhatsAppId(phone);

    // Check if number is registered on WhatsApp
    const isRegistered = await this.client.isRegisteredUser(jid);
    if (!isRegistered) {
      throw new Error(`Number ${phone} is not registered on WhatsApp`);
    }

    const msg = await this.client.sendMessage(jid, message);
    logger.info('Message sent', { phone, wamid: msg.id.id });
    return msg.id.id;
  }

  // ──────────────────────────────────────────────
  // Validate number
  // ──────────────────────────────────────────────
  async isValidWhatsAppNumber(phone: string): Promise<boolean> {
    if (!this.client || !this.isConnected) return false;
    const jid = toWhatsAppId(phone);
    return this.client.isRegisteredUser(jid);
  }

  // ──────────────────────────────────────────────
  // Logout / destroy
  // ──────────────────────────────────────────────
  async logout(): Promise<void> {
    if (!this.client) return;
    await this.client.logout();
    this._status = 'DISCONNECTED';
    logger.info('WhatsApp client logged out');
  }

  async destroy(): Promise<void> {
    if (!this.client) return;
    try {
      await this.client.destroy();
    } catch {
      // ignore errors on destroy
    }
    this.client = null;
    this._status = 'DISCONNECTED';
    this._qrCode = null;
    this._qrString = null;
    logger.info('WhatsApp client destroyed');
  }
}

// Singleton
export const whatsappService = new WhatsAppService();
